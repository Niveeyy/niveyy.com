// Checks what can be changed on the developer screen, against a made-up Spotify and YouTube on this computer.
// First: npx wrangler dev, with DEV_PASSWORD, and YOUTUBE, YOUTUBE_IMAGES and SPOTIFY all http://127.0.0.1:8799 in .dev.vars
import assert from "node:assert/strict"; import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const base = process.argv[2] || "http://localhost:8787", password = process.env.DEV_PASSWORD || "testpasswort-1234";
assert.match(new URL(base).hostname, /^(localhost|127\.0\.0\.1)$/);
const SONG = "0123456789abcdefghijAB", track = "https://open.spotify.com/track/" + SONG;
const fake = createServer((q, a) => {
  if (q.url.startsWith("/oembed") && q.url.includes(SONG)) return a.end(JSON.stringify({ title: "Found", thumbnail_url: "http://127.0.0.1:8799/cover.jpg" }));
  if (q.url === "/cover.jpg" || q.url.endsWith("NEXTVIDEO_0/hqdefault.jpg")) return a.end("picture");
  a.statusCode = 404; a.end();
}).listen(8799, "127.0.0.1");
let jar = "";
const call = async (path, body) => { const a = await fetch(base + path, { method: body ? "POST" : "GET", headers: { ...(body && { "content-type": "application/json", origin: base }), cookie: jar }, body: body && JSON.stringify(body) }); return { status: a.status, cookie: a.headers.get("set-cookie"), ...(await a.json().catch(() => ({}))) }; };
const save = async (key, value, status = 200) => assert.equal((await call("/api/edit", { key, value })).status, status, key + " " + JSON.stringify(value)?.slice(0, 80));
const script = async () => (await fetch(base + "/api/edits.js")).text();
/** What the pages make of the changes, at a certain time. */
const page = async (now, what) => {
  class Then extends Date { constructor(...a) { super(...(a.length ? a : [now])); } }
  const files = ["links.js", "history-data.js", "videos.js", "songs.js", "content.js"].map((f) => readFileSync(new URL("../" + f, import.meta.url), "utf8"));
  return JSON.parse(vm.runInNewContext(`${await script()}\n${files.join("\n")}\nJSON.stringify(${what})`, { Date: Then, structuredClone, console, document: { querySelectorAll: () => [] } }));
};
const before = "2026-12-31T22:59:59Z", after = "2026-12-31T23:00:01Z", all = ["about", "footer", "links", "nextVideo", "nextVitrea", "nextVaultify", "trailer", "vitrea.texts", "vaultify.texts", "ipad.texts", "songs", "history.youtube", "history.vitrea", "history.vaultify", "history.ipad"];
try {
  // Only after signing in
  for (const [p, b] of [["/api/edits"], ["/api/edit", { key: "about", value: { line: "x" } }], ["/api/song", { id: SONG }], ["/api/picture", { data: "" }]]) assert.equal((await call(p, b)).status, 401, p);
  jar = (await call("/api/login", { password })).cookie.split(";")[0];
  for (const key of all) await save(key, null);
  assert.equal(await script(), "var EDITS = {};\n");

  // What is refused
  await save("other", {}, 400); await save("about", { line: "x".repeat(161) }, 400); await save("about", "x", 400); await save("about", undefined, 400);
  for (const url of ["javascript:alert(1)", "http://example.com", "https://a.b/\"><script>", "data:text/html,x"]) await save("links", [{ name: "X", url }], 400);
  await save("nextVideo", { date: "2027-13-01" }, 400); await save("nextVideo", { url: "https://www.youtube.com/shorts/NEXTVIDEO_0" }, 400);
  await save("songs", { remix: { cover: "https://example.com/x.jpg" } }, 400); await save("history.ipad", { added: Array(101).fill({}) }, 400);
  assert.equal((await call("/api/edits")).edits.about, undefined);

  // Links, line, contact. Unknown fields are left out
  await save("about", { line: " I make\u202e apps ", other: 1 }); await save("links", [{ name: "TikTok", url: "https://www.tiktok.com/@n", info: "@n" }]); await save("footer", { contact: "mailto:a@example.com" });
  assert.deepEqual(await page(before, "[ABOUT.line, LINKS, FOOTER.contact, FOOTER.privacy]"), ["I make apps", [{ name: "TikTok", url: "https://www.tiktok.com/@n", info: "@n" }], "mailto:a@example.com", ""]);

  // Announced versions
  await save("nextVitrea", { title: "1.7", text: "More", features: [{ title: "A", text: "B" }] }); await save("nextVaultify", { off: true, title: "x" });
  assert.deepEqual(await page(before, "[NEXT_VITREA, !!vitreaSoon(), NEXT_VAULTIFY]"), [{ url: "vitrea.html#next", title: "1.7", text: "More", features: [["A", "B"]] }, true, null]);
  await save("nextVitrea", { title: "1.5" }); await save("nextVaultify", { title: "1.2", after: "1.1" }); assert.deepEqual(await page(before, "[!!vitreaSoon(), !!vaultifySoon()]"), [false, true]);

  // The next video: the one from the file still moves up at its time
  const list = "[NEXT_VIDEO?.title ?? null, NEXT_VIDEO?.image ?? null, HISTORY.youtube[0].title, HISTORY.youtube.filter((v) => v.url?.includes('Ng9Y9BGD0MI')).length]", rainbow = "People Cried Over This Track in Mario Kart World!", album = "Mario Kart World is a $80 Album";
  assert.deepEqual(await page(before, list), [rainbow, "images/next-video.jpg", album, 0]); assert.deepEqual(await page(after, list), [null, null, rainbow, 1]);
  await save("nextVideo", { off: true, title: "x", url: "https://www.youtube.com/watch?v=Ng9Y9BGD0MI" }); assert.deepEqual(await page(before, list), [null, null, album, 0]); assert.deepEqual(await page(after, list), [null, null, rainbow, 1]);
  await save("nextVideo", { title: "Later", date: "2027-02-01", start: "2027-02-01T17:00:00.000Z", url: "https://www.youtube.com/watch?v=NEXTVIDEO_0" });
  assert.deepEqual(await page(after, list), ["Later", "/api/thumb/NEXTVIDEO_0", rainbow, 1]); assert.deepEqual(await page("2027-02-01T17:00:01Z", list), [null, null, "Later", 1]);
  assert.equal(await (await fetch(base + "/api/thumb/NEXTVIDEO_0")).text(), "picture"); assert.equal((await fetch(base + "/api/thumb/OTHER_00000")).status, 404);

  // Songs, covers and the picture of the remix
  assert.equal((await call("/api/song", { id: SONG })).title, "Found"); assert.equal((await call("/api/song", { id: "x".repeat(22) })).status, 404); assert.equal((await fetch(base + "/api/cover/" + SONG)).status, 404);
  assert.equal((await call("/api/picture", { data: btoa("<svg/>") })).status, 400);
  const { url } = await call("/api/picture", { data: Buffer.from([255, 216, 255, 1, 2]).toString("base64") }), mine = (title) => ({ title, artist: "A", length: "1:00", spotify: track });
  await save("songs", { list: [mine("1"), mine("2"), mine("3"), { ...mine("4"), spotify: "https://open.spotify.com/track/4fzsfWzRhPawzqhX8Qt9F3" }], remix: { title: "R", artist: "N", link: "https://soundcloud.com/x", cover: url } });
  assert.deepEqual(await page(before, "[TOP_SONGS.map((s) => s.cover), REMIX]"), [[...Array(3).fill("/api/cover/" + SONG), "images/song-stronger.jpg"], { title: "R", artist: "N", link: "https://soundcloud.com/x", cover: url }]);
  assert.equal(await (await fetch(base + "/api/cover/" + SONG)).text(), "picture"); const kept = await fetch(base + url); assert.equal(kept.headers.get("content-type"), "image/jpeg"); assert.equal((await kept.arrayBuffer()).byteLength, 5);

  // The history: changed, hidden and own entries
  await save("history.vitrea", { changed: [{ key: "v1.5.0", text: "Short" }, { key: "v1.0.0", hidden: true }], added: [] }); await save("history.youtube", { changed: [], added: [{ key: "own-1", title: "S", date: "2026-12-27", url: "https://www.youtube.com/shorts/NEXTVIDEO_0" }] });
  assert.deepEqual(await page(before, "[HISTORY.vitrea.find((v) => v.tag === 'v1.5.0').text, HISTORY.vitrea.length - visible('vitrea').length, HISTORY.youtube[0].title, HISTORY.youtube.at(-1).title, HISTORY.ipad[0].title]"), ["Short", 1, "S", "Channel opened", "Version 1"]);
  console.log("All fine");
} finally { for (const key of all) await call("/api/edit", { key, value: null }); fake.close(); }
