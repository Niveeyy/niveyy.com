// Checks the videos of the home page against a made-up YouTube on this computer.
// First: npx wrangler dev, with DEV_PASSWORD, YOUTUBE=http://127.0.0.1:8799 and YOUTUBE_IMAGES=http://127.0.0.1:8799 in .dev.vars
import assert from "node:assert/strict"; import { createServer } from "node:http"; import { readFileSync } from "node:fs"; import vm from "node:vm";
const base = process.argv[2] || "http://localhost:8787", password = process.env.DEV_PASSWORD || "testpasswort-1234";
assert.match(new URL(base).hostname, /^(localhost|127\.0\.0\.1)$/);
const entry = (id, title, at, views, link = "watch?v=") => `<entry><yt:videoId>${id}</yt:videoId><title>${title}</title><link rel="alternate" href="https://www.youtube.com/${link}${id}"/><published>${at}</published><media:group><media:title>${title}</media:title><media:description>First &amp; short. Second sentence.\n\nhttps://example.com</media:description><media:statistics views="${views}"/></media:group></entry>`;
const xml = `<feed><title>Videos</title>${entry("PREMIERE_00", "Not out yet", "2027-02-03T10:00:00+00:00", 0)}${entry("NEWVIDEO_00", "New &quot;one&quot; &lt;b&gt;", "2027-02-01T23:30:00+00:00", 5)}${entry("SHORTS_0000", "A Short", "2027-02-02T10:00:00+00:00", 9, "shorts/")}${entry("Ng9Y9BGD0MI", "Rainbow Road", "2026-12-28T20:00:52+00:00", 0)}${entry("NPoad_bF26w", "Album", "2026-12-26T11:00:21+00:00", 380)}</feed>`;
const fake = createServer((q, a) => {
  if (q.url.startsWith("/feeds/")) return a.end(xml);
  if (q.url.startsWith("/oembed")) { if (!q.url.includes("BYLINK")) { a.statusCode = 404; return a.end("no"); } return a.end('{"title":"Found by link"}'); }
  if (q.url.endsWith("NEWVIDEO_00/hqdefault.jpg")) return a.end("picture");
  a.statusCode = 404; a.end();
}).listen(8799, "127.0.0.1");
let jar = "";
const call = async (path, body) => { const a = await fetch(base + path, { method: body ? "POST" : "GET", headers: { ...(body && { "content-type": "application/json", origin: base }), cookie: jar }, body: body && JSON.stringify(body) }); return { status: a.status, cookie: a.headers.get("set-cookie"), ...(await a.json().catch(() => ({}))) }; };
try {
  // What YouTube says: no Short, German date, first sentences
  let data = await call("/api/videos"); assert.deepEqual(data.videos.map((v) => v.id), ["PREMIERE_00", "NEWVIDEO_00", "Ng9Y9BGD0MI", "NPoad_bF26w"]);
  assert.deepEqual(data.videos[1], { id: "NEWVIDEO_00", title: 'New "one" <b>', date: "2027-02-02", text: "First & short. Second sentence.", views: 5 }); assert.deepEqual(data.picks, [null, null, null, null]);
  // Thumbnails only for videos of the site, the smaller one if there is no large one
  assert.equal(await (await fetch(base + "/api/thumb/NEWVIDEO_00")).text(), "picture"); assert.equal((await fetch(base + "/api/thumb/OTHER_00000")).status, 404); assert.equal((await fetch(base + "/api/thumb/x")).status, 404);
  // Choosing: only after signing in
  assert.equal((await call("/api/video", { slot: 0, id: "NPoad_bF26w" })).status, 401);
  jar = (await call("/api/login", { password })).cookie.split(";")[0];
  for (const wrong of [{ slot: 4, id: "NPoad_bF26w" }, { slot: 0, id: "x" }, { slot: 0 }]) assert.equal((await call("/api/video", wrong)).status, 400);
  assert.equal((await call("/api/video", { slot: 0, id: "MISSING_000" })).status, 404);
  assert.equal((await call("/api/video", { slot: 0, id: "BYLINK_0000" })).status, 200); assert.equal((await call("/api/video", { slot: 1, id: "NPoad_bF26w" })).status, 200);
  data = await call("/api/videos"); assert.deepEqual(data.picks, [{ id: "BYLINK_0000", title: "Found by link" }, { id: "NPoad_bF26w", title: "Album" }, null, null]);
  for (const slot of [0, 1]) assert.equal((await call("/api/video", { slot, id: "" })).status, 200);
  data = await call("/api/videos"); assert.deepEqual(data.picks, [null, null, null, null]);

  // What the home page makes of it, before and after the premiere
  const page = (now, picks, videos = data.videos, more) => {
    class Then extends Date { constructor(...a) { super(...(a.length ? a : [now])); } }
    return JSON.parse(vm.runInNewContext(`var EDITS = ${JSON.stringify(more ? { moreVideos: more } : {})};\n${["links.js", "history-data.js", "videos.js", "content.js"].map((f) => readFileSync(new URL("../" + f, import.meta.url), "utf8")).join("\n")}\nmergeVideos(${JSON.stringify({ videos, picks })}); JSON.stringify([...homeVideos().filter(Boolean).map(videoId), HISTORY.youtube.filter((v) => videoId(v) === "Ng9Y9BGD0MI").length])`, { Date: Then, structuredClone, console, document: { querySelectorAll: () => [] } }));
  };
  const today = data.videos.slice(2), premiere = "Ng9Y9BGD0MI", album = "NPoad_bF26w", space = "5GgypE7euVA", before = "2026-12-31T22:59:59Z", after = "2026-12-31T23:00:01Z";
  assert.deepEqual(page(before, [], today), [album, premiere, 0]); assert.deepEqual(page(after, [], today), [premiere, album, 1]); assert.deepEqual(page(after, [], []), [premiere, album, 1]);
  assert.deepEqual(page("2027-02-04", []), ["NEWVIDEO_00", premiere, 1]);
  assert.deepEqual(page(before, [{ id: space, title: "x" }], today), [space, premiere, 0]); assert.deepEqual(page(after, [{ id: space, title: "x" }], today), [space, premiere, 1]);
  assert.deepEqual(page(after, [null, { id: premiere, title: "x" }], today), [album, premiere, 1]); assert.deepEqual(page(before, [{ id: premiere, title: "x" }], today), [premiere, album, 0]);
  assert.deepEqual(page(after, [{ id: "BYLINK_0000", title: "Found" }], today), ["BYLINK_0000", premiere, 1]);
  // The third and the fourth: only when switched on, never one that is there already
  assert.deepEqual(page(before, [], today, { third: true }), [album, premiere, space, 0]); assert.deepEqual(page(before, [], today, { third: true, fourth: true }), [album, premiere, space, 0]);
  assert.deepEqual(page(before, [null, null, { id: album, title: "x" }], today, { third: true }), [space, premiere, album, 0]); assert.deepEqual(page(before, [null, null, { id: album, title: "x" }], today), [album, premiere, 0]);
  assert.deepEqual(page(before, [null, null, null, { id: "BYLINK_0000", title: "Found" }], today, { fourth: true }), [album, premiere, "BYLINK_0000", 0]);
  console.log("All fine");
} finally { fake.close(); }
