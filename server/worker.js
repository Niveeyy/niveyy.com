// Takes reports and feedback from the forms on the site, keeps them, and shows them on dev.html after signing in.
// Also reads the newest long videos of the channel, and keeps which ones the home page shows.
// Everything else on the site is a plain file and never gets here.
// Needs one secret, set at Cloudflare and never in a file: DEV_PASSWORD (at least 12 characters).
import { DurableObject } from "cloudflare:workers";

export const COLUMNS = ["vitrea", "vaultify", "youtube"];
export const STATES = ["new", "doing", "done"];
export const LIMITS = { bytes: 20000, textMin: 10, textMax: 4000, perPerson: 8, perColumn: 100, logins: 10, days: 30 };

// The long videos of the channel: its number with UULF instead of UC in front. Shorts are not in that list
const FEED = "/feeds/videos.xml?playlist_id=UULFNxQHzylh-SHFPKtuNP0xFg", FRESH = 15 * 6e4, RETRY = 5 * 6e4;
const VIDEO = /^[\w-]{11}$/;

const COOKIE = "__Host-dev";
const reply = (status, data, headers) => new Response(JSON.stringify({ ok: status < 400, ...data }), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
const fail = (status, error) => reply(status, { error });

export default {
  async fetch(request, env, ctx) {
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

    if (path === "/api/videos" && !post) return reply(200, await box.videos());
    if (path.startsWith("/api/thumb/") && !post) return thumb(path.slice(11), url, box, env, ctx);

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
    if (path === "/api/video" && post) {
      if (![0, 1].includes(body.slot) || typeof body.id !== "string" || (body.id && !VIDEO.test(body.id))) return fail(400, "invalid");
      const error = await box.pick(body.slot, body.id, typeof body.title === "string" ? body.title.trim().slice(0, 200) : "");
      return error ? fail(error === "no-video" ? 404 : 502, error) : reply(200);
    }
    return fail(404, "unknown");
  },
};

// Other addresses are only for tests, see tools/test-videos.mjs
const youtube = (env, path) => fetch((env.YOUTUBE || "https://www.youtube.com") + path, { signal: AbortSignal.timeout(6000) });

/** Reads the list of videos. */
function readFeed(xml) {
  const plain = (t) => t.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&").trim();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => {
    const get = (p) => plain(e.match(p)?.[1] ?? ""), at = new Date(get(/<published>(.*?)<\/published>/));
    // The first sentences of the description, as long as they fit
    let text = ""; for (const s of get(/<media:description>([\s\S]*?)<\/media:description>/).split("\n")[0].split(/(?<=[.!?]) /)) { if ((text + " " + s).length > 170) break; text = (text + " " + s).trim(); }
    return { id: get(/<yt:videoId>(.*?)<\/yt:videoId>/), title: get(/<title>(.*?)<\/title>/), date: isNaN(at) ? "" : at.toLocaleDateString("sv-SE", { timeZone: "Europe/Berlin" }), text: /https?:|#\w/.test(text) ? "" : text, views: +(e.match(/<media:statistics views="(\d+)"/)?.[1] ?? 0), short: /href="[^"]*\/shorts\//.test(e) };
  }).filter((v) => VIDEO.test(v.id) && v.title && !v.short).map(({ short, ...v }) => v);
}

/** Thumbnails come from here, so that visitors load nothing from YouTube. Only for videos the site shows. */
async function thumb(id, url, box, env, ctx) {
  if (!VIDEO.test(id)) return fail(404, "unknown");
  const key = new Request(url.origin + "/api/thumb/" + id), kept = await caches.default.match(key); if (kept) return kept;
  if (!(await box.shows(id))) return fail(404, "unknown");
  for (const size of ["maxresdefault", "hqdefault"]) {
    let a; try { a = await fetch(`${env.YOUTUBE_IMAGES || "https://i.ytimg.com"}/vi/${id}/${size}.jpg`, { signal: AbortSignal.timeout(6000) }); } catch { break; }
    if (!a.ok) { await a.body?.cancel(); continue; }
    const answer = new Response(a.body, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400", "x-content-type-options": "nosniff" } });
    ctx.waitUntil(caches.default.put(key, answer.clone())); return answer;
  }
  return fail(502, "youtube");
}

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
      CREATE TABLE IF NOT EXISTS day (day INTEGER, salt TEXT);
      CREATE TABLE IF NOT EXISTS feed (one INTEGER PRIMARY KEY, at INTEGER, list TEXT);
      CREATE TABLE IF NOT EXISTS picks (slot INTEGER PRIMARY KEY, id TEXT, title TEXT);`);
    this.tried = 0; this.failed = false; this.reading = null;
  }

  #feed() { const row = this.sql.exec("SELECT * FROM feed").toArray()[0]; return { at: row?.at ?? 0, videos: row ? JSON.parse(row.list) : [] }; }
  #picks() { const rows = this.sql.exec("SELECT * FROM picks").toArray(); return [0, 1].map((n) => { const p = rows.find((r) => r.slot === n); return p ? { id: p.id, title: p.title } : null; }); }
  /** YouTube sometimes fails for a while. The last list then stays. */
  async #read() {
    this.tried = Date.now();
    try {
      const a = await youtube(this.env, FEED); if (!a.ok) throw new Error(a.status);
      const list = readFeed(await a.text()); if (!list.length) throw new Error("empty");
      this.sql.exec("INSERT OR REPLACE INTO feed VALUES (1, ?, ?)", Date.now(), JSON.stringify(list)); this.failed = false;
    } catch (e) { this.failed = true; console.warn("YouTube list:", String(e)); }
  }
  async videos() {
    const old = this.#feed();
    if (Date.now() - old.at > FRESH && Date.now() - this.tried > RETRY) this.reading ??= this.#read().finally(() => { this.reading = null; });
    // Only wait when the list is missing or older than an hour, otherwise the next visitor gets the new one
    if (this.reading && Date.now() - old.at > 36e5) await this.reading;
    return { ...this.#feed(), failed: this.failed, picks: this.#picks() };
  }
  shows(id) { return this.#feed().videos.some((v) => v.id === id) || this.#picks().some((p) => p?.id === id); }
  /** An empty id: automatic again. A video that is not in the list has to exist. */
  async pick(slot, id, title) {
    if (!id) { this.sql.exec("DELETE FROM picks WHERE slot = ?", slot); return ""; }
    title = this.#feed().videos.find((v) => v.id === id)?.title || title;
    if (!title) {
      try {
        const a = await youtube(this.env, "/oembed?format=json&url=" + encodeURIComponent("https://www.youtube.com/watch?v=" + id));
        if ([400, 401, 403, 404].includes(a.status)) return "no-video";
        if (!a.ok) return "youtube";
        title = String((await a.json()).title || "").slice(0, 200); if (!title) return "no-video";
      } catch { return "youtube"; }
    }
    this.sql.exec("INSERT OR REPLACE INTO picks VALUES (?, ?, ?)", slot, id, title); return "";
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
