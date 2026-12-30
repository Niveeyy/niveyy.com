// The videos on the home page: the two newest long ones by themselves, or what is chosen on the developer screen.
// The list comes from server/worker.js, which reads the channel at YouTube. If that fails, history-data.js is enough.
const videoId = (v) => v?.url?.match(/^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/)?.[1] || ""; // empty for a Short
let PICKS = [null, null];

/** Adds new videos to HISTORY.youtube. What is written in history-data.js wins over YouTube. */
function mergeVideos({ videos = [], picks = [] }) {
  const known = new Set([...HISTORY.youtube, NEXT_VIDEO].map(videoId));
  // Without a single view it is a premiere that has not started yet
  const fresh = videos.filter((v) => !known.has(v.id) && v.views > 0).map(asVideo);
  if (fresh.length) HISTORY.youtube = [...fresh, ...HISTORY.youtube].sort((a, b) => b.date.localeCompare(a.date));
  touch("youtube");
  PICKS = [0, 1].map((n) => picks[n] || null);
}
const asVideo = (v) => ({ title: v.title, date: v.date || "", text: v.text || "", url: "https://www.youtube.com/watch?v=" + v.id, image: "/api/thumb/" + v.id });

/** The large video and the second one. Nothing chosen: the newest, and next to it the announced one or the one before. */
function homeVideos() {
  const some = visible("youtube").filter(videoId), long = some.length ? some : HISTORY.youtube.filter(videoId), all = NEXT_VIDEO ? [NEXT_VIDEO, ...long] : long;
  const chosen = PICKS.map((p) => p && (all.find((v) => videoId(v) === p.id) || asVideo(p)));
  const free = (list, other) => list.find((v) => !other || !videoId(v) || videoId(v) !== videoId(other));
  const first = chosen[0] || free(long, chosen[1]);
  return [first, chosen[1] || free(all, first)];
}

async function loadVideos(done) {
  try { const a = await fetch("/api/videos"); if (!a.ok) return; mergeVideos(await a.json()); } catch { return; }
  done();
}
