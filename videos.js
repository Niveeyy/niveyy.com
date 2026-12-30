// The videos on the home page: the newest long ones by themselves, or what is chosen on the developer screen. Two, or up to four.
// The list comes from server/worker.js, which reads the channel at YouTube. If that fails, history-data.js is enough.
const videoId = (v) => v?.url?.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1] || ""; // empty for a Short
let PICKS = [null, null, null, null];

/** Adds new videos to HISTORY.youtube. What is written in history-data.js wins over YouTube. */
function mergeVideos({ videos = [], picks = [] }) {
  const known = new Set([...HISTORY.youtube, NEXT_VIDEO].map(videoId));
  // Without a single view it is a premiere that has not started yet
  const fresh = videos.filter((v) => !known.has(v.id) && v.views > 0).map(asVideo);
  if (fresh.length) HISTORY.youtube = [...fresh, ...HISTORY.youtube].sort((a, b) => b.date.localeCompare(a.date));
  touch("youtube");
  PICKS = [0, 1, 2, 3].map((n) => picks[n] || null);
}
const asVideo = (v) => ({ title: v.title, date: v.date || "", text: v.text || "", url: "https://www.youtube.com/watch?v=" + v.id, image: "/api/thumb/" + v.id });

/** The large video, the second one, and a third and fourth if they are switched on (otherwise undefined).
    Nothing chosen: the newest, next to it the announced one or the one before, then the next ones that are left. */
function homeVideos() {
  const some = visible("youtube").filter(videoId), long = some.length ? some : HISTORY.youtube.filter(videoId), all = NEXT_VIDEO ? [NEXT_VIDEO, ...long] : long;
  const on = [true, true, CHANGES.moreVideos?.third, CHANGES.moreVideos?.fourth];
  const shown = PICKS.map((p, n) => on[n] && p ? all.find((v) => videoId(v) === p.id) || asVideo(p) : undefined);
  const free = (list) => list.find((v) => !shown.some((s) => s && (s === v || videoId(v) && videoId(s) === videoId(v))));
  for (let n = 0; n < 4; n++) if (on[n]) shown[n] ??= free(n ? all : long);
  shown[0] ??= long[0]; return shown;
}

async function loadVideos(done) {
  try { const a = await fetch("/api/videos"); if (!a.ok) return; mergeVideos(await a.json()); } catch { return; }
  done();
}
