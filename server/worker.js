// Takes reports and feedback from the forms on the site, keeps them, and shows them on dev.html after signing in.
// Everything else on the site is a plain file and never gets here.
// Needs one secret, set at Cloudflare and never in a file: DEV_PASSWORD (at least 12 characters).
import { DurableObject } from "cloudflare:workers";

export const COLUMNS = ["vitrea", "vaultify", "youtube"];
export const STATES = ["new", "doing", "done"];
export const LIMITS = { bytes: 20000, textMin: 10, textMax: 4000, perPerson: 8, perColumn: 100, logins: 10, days: 30 };

const COOKIE = "__Host-dev";
const reply = (status, data, headers) => new Response(JSON.stringify({ ok: status < 400, ...data }), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const fail = (status, error) => reply(status, { error });

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname, post = request.method === "POST";
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);
    const box = env.REPORTS.get(env.REPORTS.idFromName("all")), from = network(request.headers.get("cf-connecting-ip") ?? "");

    if (post) {
      // Only from this site. The apps stay offline and just open the form in the browser
      if (request.headers.get("origin") !== url.origin) return fail(403, "origin");
      if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) return fail(415, "invalid");
    } else if (request.method !== "GET") return fail(405, "method");

    let body = null;
    if (post) {
      const raw = await read(request, LIMITS.bytes); if (raw === null) return fail(413, "too-big");
      try { body = JSON.parse(raw); } catch {}
      if (!body || typeof body !== "object") return fail(400, "invalid");
    }

    if (path === "/api/report" && post) {
      const report = check(body); if (!report) return fail(400, "invalid");
      const result = await box.add(report, from);
      return result === "ok" ? reply(200) : fail(429, result);
    }

    // From here on only for the owner
    if (!env.DEV_PASSWORD) return fail(503, "not-set-up");
    if (env.DEV_PASSWORD.length < 12) return fail(503, "too-short");
    if (path === "/api/login" && post) {
      if (!(await box.mayTry(from))) return fail(429, "too-many");
      if (typeof body.password !== "string" || !(await same(body.password, env.DEV_PASSWORD))) return fail(401, "wrong");
      await box.signedIn(from);
      const until = Date.now() + LIMITS.days * 864e5;
      return reply(200, {}, { "set-cookie": cookie(`${until}.${await sign(until, env.DEV_PASSWORD)}`, LIMITS.days * 86400) });
    }
    if (path === "/api/logout" && post) return reply(200, {}, { "set-cookie": cookie("", 0) });
    if (!(await owner(request, env.DEV_PASSWORD))) return fail(401, "sign-in");
    if (path === "/api/reports" && !post) return reply(200, { reports: await box.list() });
    if (path === "/api/state" && post) return typeof body.id === "string" && STATES.includes(body.state) && (await box.move(body.id, body.state)) ? reply(200) : fail(404, "unknown");
    if (path === "/api/delete" && post) return typeof body.id === "string" && (await box.remove(body.id)) ? reply(200) : fail(404, "unknown");
    return fail(404, "unknown");
  },
};

/** Reads at most this many bytes, whatever content-length claims. */
async function read(request, max) {
  if (!request.body) return "";
  const parts = []; let n = 0; const r = request.body.getReader();
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { await r.cancel(); return null; } parts.push(value); }
  const all = new Uint8Array(n); let i = 0; for (const p of parts) { all.set(p, i); i += p.length; }
  return new TextDecoder().decode(all);
}

/** Keeps only known fields in their allowed form. */
export function check(x) {
  if (!COLUMNS.includes(x.app) || typeof x.text !== "string" || typeof x.id !== "string" || !/^[0-9a-f]{32}$/.test(x.id)) return null;
  // Take out control characters and invisible changes of direction
  const clean = (t) => t.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").trim();
  const text = clean(x.text);
  if (text.length < LIMITS.textMin || text.length > LIMITS.textMax) return null;
  let good = true;
  const line = (v, max) => { if (v === undefined || v === null || v === "") return ""; if (typeof v !== "string" || v.length > max) { good = false; return ""; } return clean(v).replace(/\s+/g, " "); };
  const report = { id: x.id, app: x.app, text, about: line(x.about, 150), version: line(x.version, 30), system: line(x.system, 60), language: line(x.language, 10), contact: line(x.contact, 120) };
  return good ? report : null;
}

/** With IPv6 a household owns a whole /64, so only the first half counts. */
export function network(ip) {
  if (!ip.includes(":")) return ip;
  const [front, back] = ip.split("::"), a = front ? front.split(":") : [];
  if (back !== undefined) { const b = back ? back.split(":") : []; while (a.length + b.length < 8) a.push("0"); a.push(...b); }
  return a.slice(0, 4).map((t) => (parseInt(t, 16) || 0).toString(16)).join(":");
}

const bytes = (t) => new TextEncoder().encode(t);
const hex = (b) => [...new Uint8Array(b)].map((n) => n.toString(16).padStart(2, "0")).join("");
const hash = async (t) => crypto.subtle.digest("SHA-256", bytes(t));
const same = async (a, b) => crypto.subtle.timingSafeEqual(await hash(a), await hash(b));
const sign = async (until, password) => hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", bytes("dev-session:" + password), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), bytes(String(until))));
const cookie = (value, age) => `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;

/** A new password signs everybody out. */
async function owner(request, password) {
  const m = (request.headers.get("cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=(\\d{1,16})\\.([0-9a-f]{64})(?:;|$)`));
  return !!m && +m[1] > Date.now() && same(m[2], await sign(m[1], password));
}

/** One place for all reports. Of an internet address only a hash stays, with a random value that changes every day. */
export class Reports extends DurableObject {
  constructor(state, env) {
    super(state, env); this.sql = state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS reports (id TEXT PRIMARY KEY, app TEXT, at INTEGER, state TEXT DEFAULT 'new', text TEXT, about TEXT, version TEXT, system TEXT, language TEXT, contact TEXT);
      CREATE TABLE IF NOT EXISTS used (key TEXT PRIMARY KEY, n INTEGER);
      CREATE TABLE IF NOT EXISTS day (day INTEGER, salt TEXT);`);
  }

  async #key(kind, from) {
    const today = Math.floor(Date.now() / 864e5); let row = this.sql.exec("SELECT * FROM day").toArray()[0];
    if (row?.day !== today) {
      this.sql.exec("DELETE FROM day"); this.sql.exec("DELETE FROM used");
      row = { day: today, salt: crypto.randomUUID() }; this.sql.exec("INSERT INTO day VALUES (?, ?)", row.day, row.salt);
    }
    return `${kind}:${hex(await hash(row.salt + from)).slice(0, 24)}`;
  }
  #used(key) { return this.sql.exec("SELECT n FROM used WHERE key = ?", key).toArray()[0]?.n ?? 0; }
  #count(key) { this.sql.exec("INSERT INTO used VALUES (?, 1) ON CONFLICT (key) DO UPDATE SET n = n + 1", key); }

  async add(r, from) {
    const person = await this.#key("report", from), column = "column:" + r.app;
    // From here on without a pause, so that reports at the same moment don't overtake each other
    if (this.sql.exec("SELECT 1 FROM reports WHERE id = ?", r.id).toArray().length) return "ok"; // already here, only the answer got lost
    if (this.#used(person) >= LIMITS.perPerson) return "too-many";
    if (this.#used(column) >= LIMITS.perColumn) return "full";
    this.#count(person); this.#count(column);
    this.sql.exec("INSERT INTO reports (id, app, at, text, about, version, system, language, contact) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", r.id, r.app, Date.now(), r.text, r.about, r.version, r.system, r.language, r.contact);
    return "ok";
  }
  async mayTry(from) { const key = await this.#key("login", from); if (this.#used(key) >= LIMITS.logins) return false; this.#count(key); return true; }
  async signedIn(from) { this.sql.exec("DELETE FROM used WHERE key = ?", await this.#key("login", from)); }
  // Everything open, and the newest of what is done
  list() { return this.sql.exec("SELECT * FROM reports WHERE state != 'done' UNION ALL SELECT * FROM (SELECT * FROM reports WHERE state = 'done' ORDER BY at DESC LIMIT 300) ORDER BY at DESC").toArray(); }
  move(id, state) { return this.sql.exec("UPDATE reports SET state = ? WHERE id = ?", state, id).rowsWritten > 0; }
  remove(id) { return this.sql.exec("DELETE FROM reports WHERE id = ?", id).rowsWritten > 0; }
}
