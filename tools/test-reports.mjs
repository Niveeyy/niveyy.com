// Checks the reports against a local "npx wrangler dev". Never run it against the real site: it writes and deletes.
import assert from "node:assert/strict";
const base = process.argv[2] || "http://localhost:8787", password = process.env.DEV_PASSWORD || "testpasswort-1234";
assert.match(new URL(base).hostname, /^(localhost|127\.0\.0\.1)$/);
const id = () => crypto.randomUUID().replaceAll("-", "");
let jar = "";
const call = async (path, body, headers = {}) => { const a = await fetch(base + path, { method: body ? "POST" : "GET", headers: { ...(body && { "content-type": "application/json", origin: base }), ...(jar && { cookie: jar }), ...headers }, body: body && JSON.stringify(body) }); return { status: a.status, cookie: a.headers.get("set-cookie"), ...(await a.json().catch(() => ({}))) }; };
const good = (more) => ({ id: id(), app: "vitrea", text: "The window stays black.", version: "1.5", system: "Windows", ...more });

// Files stay files, the code itself is not served
for (const [p, s] of [["/index.html", 200], ["/dev.html", 200], ["/server/worker.js", 404], ["/wrangler.jsonc", 404], ["/README.md", 404], ["/nothing", 404]]) assert.equal((await fetch(base + p)).status, s, p);
// Nothing without signing in
for (const [p, b] of [["/api/reports"], ["/api/state", { id: "x", state: "done" }], ["/api/delete", { id: "x" }]]) assert.equal((await call(p, b)).status, 401, p);
jar = `__Host-dev=${Date.now() + 1e9}.${"0".repeat(64)}`; assert.equal((await call("/api/reports")).status, 401); jar = "";
// What is refused
for (const wrong of [{ app: "other" }, { text: "short" }, { text: "x".repeat(4001) }, { id: "1" }, { version: "1".repeat(31) }, { contact: 5 }, { kind: "other" }]) assert.equal((await call("/api/report", good(wrong))).status, 400, JSON.stringify(wrong).slice(0, 60));
assert.equal((await call("/api/report", good({ text: "x".repeat(30000) }))).status, 413);
assert.equal((await call("/api/report", good(), { origin: "https://example.com" })).status, 403);
assert.equal((await fetch(base + "/api/report", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(good()) })).status, 403);
// The fixed addresses for the apps
for (const [p, to] of [["vitrea?version=1.5&system=Windows", /^\/vitrea\.html\?version=1\.5&system=Windows#report$/], ["vaultify", /^\/vaultify\.html#report$/], ["vaultify-ipad", /^\/vaultify\.html\?system=iPad#report$/], ["youtube", /^\/index\.html#feedback$/]]) {
  const a = await fetch(`${base}/feedback/${p}`, { redirect: "manual" }); assert.equal(a.status, 302, p); assert.match(a.headers.get("location"), to);
}
// Sending: the same number twice is one report
const html = good({ text: "<img src=x onerror=alert(1)> does not open", contact: "someone" }), video = good({ app: "youtube", about: "The channel" }), app = good({ app: "vaultify", language: "de", kind: "feature" });
for (const r of [html, html, video, app]) assert.equal((await call("/api/report", r)).status, 200);
// Signing in
assert.equal((await call("/api/login", { password: "wrong" })).status, 401);
const login = await call("/api/login", { password }); assert.equal(login.status, 200); assert.match(login.cookie, /HttpOnly; Secure; SameSite=Strict/); jar = login.cookie.split(";")[0];
let list = (await call("/api/reports")).reports; const mine = (r) => list.filter((x) => x.id === r.id);
assert.equal(mine(html).length, 1); assert.equal(mine(html)[0].text, html.text); assert.equal(mine(video)[0].app, "youtube"); assert.equal(mine(app)[0].language, "de");
assert.equal(mine(html)[0].kind, "issue"); assert.equal(mine(app)[0].kind, "feature"); assert.equal(mine(video)[0].kind, "");
assert.equal((await call("/api/state", { id: html.id, state: "done" })).status, 200); assert.equal((await call("/api/state", { id: html.id, state: "odd" })).status, 404);
for (const r of [html, video, app]) assert.equal((await call("/api/delete", { id: r.id })).status, 200);
list = (await call("/api/reports")).reports; assert.equal(mine(html).length, 0);
// Limits: 3 of 8 are used, 5 more fit
const extra = []; let status; for (let i = 0; i < 6; i++) { const r = good(); status = (await call("/api/report", r)).status; if (status === 200) extra.push(r); }
assert.equal(extra.length, 5); assert.equal(status, 429); for (const r of extra) await call("/api/delete", { id: r.id });
jar = ""; for (let i = 0; i < 10; i++) status = (await call("/api/login", { password: "wrong" })).status; assert.equal(status, 401);
assert.equal((await call("/api/login", { password })).status, 429);
console.log("All fine");
