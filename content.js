// Puts together what the pages show: the data files (links.js, history-data.js, songs.js, ...),
// on top of them what was changed on the developer screen, and new releases from GitHub.
// The changes come from /api/edits.js as EDITS. Without them, for example on your own computer, the files are enough.

const ORIGINAL = structuredClone({
  links: LINKS, about: ABOUT, footer: FOOTER, history: HISTORY, video: NEXT_VIDEO, vitrea: NEXT_VITREA, vaultify: NEXT_VAULTIFY,
  songs: typeof TOP_SONGS === "undefined" ? null : { list: TOP_SONGS, remix: REMIX }, // only on pages with the playlist
});
let CHANGES = {}, FIRST_TRAILER = "";

const spotifyId = (url) => /^https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?track\/(\w{22})(?:[/?#]|$)/.exec(url || "")?.[1] || "";
const premiered = (v) => !!(v?.url && v.start && new Date(v.start) <= new Date());

/** What was changed for one entry of the history. Works for entries that arrive later, too. */
function touch(kind) {
  const changed = CHANGES["history." + kind]?.changed || [];
  for (const v of HISTORY[kind]) {
    if (v.key) continue;
    v.key = v.tag || v.url || v.title;
    const mine = changed.find((c) => c.key === v.key); if (mine) { v.before = { ...v }; Object.assign(v, mine); }
  }
}

function applyEdits(edits) {
  const o = structuredClone(ORIGINAL); CHANGES = edits;
  LINKS = edits.links || o.links; Object.assign(ABOUT, o.about, edits.about); Object.assign(FOOTER, o.footer, edits.footer);
  FIRST_TRAILER = edits.trailer?.first || "";

  // Announced versions
  const next = (was, mine, url) => {
    if (!mine) return was; if (mine.off || !mine.title) return null;
    return { ...(was?.title === mine.title && was), url, ...mine, features: mine.features?.map((f) => [f.title, f.text]) };
  };
  NEXT_VITREA = next(o.vitrea, edits.nextVitrea, "vitrea.html#next"); NEXT_VAULTIFY = next(o.vaultify, edits.nextVaultify, "vaultify.html#next");

  // The history, with entries of its own
  for (const kind in o.history) {
    HISTORY[kind] = o.history[kind]; touch(kind);
    const mine = edits["history." + kind]; if (!mine) continue;
    const id = (v) => v.url?.match(/[?&]v=([\w-]{11})$/)?.[1];
    HISTORY[kind].push(...(mine.added || []).map((v) => ({ ...v, ...(id(v) && { image: "/api/thumb/" + id(v) }) })));
    HISTORY[kind].sort((a, b) => (b.date || "9").localeCompare(a.date || "9")); // without a date it is still in progress
  }

  // The next video. Once the premiere has started, it becomes the newest one
  const start = ({ title, date, text, url, image }) => { if (!HISTORY.youtube.some((v) => v.url === url)) { HISTORY.youtube.unshift({ title, date, text, url, image }); touch("youtube"); } };
  let video = o.video; const mine = edits.nextVideo;
  if (mine) {
    if (premiered(video) && (mine.off || video.url !== mine.url)) start(video);
    const id = mine.url?.slice(-11);
    video = mine.off ? null : { ...mine, image: mine.url && mine.url === o.video?.url ? o.video.image : id ? "/api/thumb/" + id : "images/share.jpg" };
  }
  if (premiered(video)) { start(video); video = null; }
  NEXT_VIDEO = video;

  if (o.songs) {
    const mine = edits.songs || {}, all = [...o.songs.list, o.songs.remix].filter(Boolean);
    const cover = (id) => id ? all.find((s) => spotifyId(s.spotify) === id)?.cover || "/api/cover/" + id : "";
    TOP_SONGS = mine.list ? mine.list.map((s) => ({ ...s, cover: cover(spotifyId(s.spotify)) })) : o.songs.list;
    const r = mine.remix, id = spotifyId(r?.link);
    REMIX = r ? { title: r.title, artist: r.artist, ...(id ? { spotify: r.link } : { link: r.link }), cover: r.cover || cover(id) || (r.title === o.songs.remix?.title ? o.songs.remix.cover : "") } : o.songs.remix;
  }

  // Short texts of the pages: every element with data-text="vitrea.slogan" and so on. What stands in the page is the original
  document.querySelectorAll("[data-text]").forEach((e) => {
    const [page, name] = e.dataset.text.split("."), text = edits[page + ".texts"]?.[name]; if (text) e.textContent = text;
  });
}
try { applyEdits(typeof EDITS === "undefined" ? {} : EDITS); } catch (e) { console.warn("Changes:", e); applyEdits({}); }

/** What is shown of a list. Hidden entries stay in it, so that they don't arrive again as new ones. */
const visible = (kind) => HISTORY[kind].filter((v) => !v.hidden);

const REPO = { vitrea: "Niveeyy/Vitrea-Releases", vaultify: "Niveeyy/Vaultify" };

// Add new versions from GitHub. If that fails, the list stays as it is.
async function addReleases(kind, done) {
  // releases.json first: it is always there. Then GitHub, for a release that is newer still
  const add = (releases) => {
    const known = new Set(HISTORY[kind].map((v) => v.tag));
    const fresh = releases.filter((r) => /^v\d+(\.\d+)+$/.test(r.tag) && !known.has(r.tag)).map((r) => {
      const points = r.points.map((p) => p.replace(/[.,:;]+$/, "")).filter((p) => p && !/\bAI\b/.test(p)).slice(0, 5);
      const title = r.tag.slice(1).replace(/^(\d+\.\d+)\.0$/, "$1");
      if (kind === "vitrea" && NEXT_VITREA?.title === title && NEXT_VITREA.released) return { title, tag: r.tag, date: r.date, note: NEXT_VITREA.note, text: NEXT_VITREA.released };
      return { title, tag: r.tag, date: r.date, text: points.length ? points.join(". ") + "." : "" };
    });
    if (!fresh.length) return;
    const number = (v) => v.tag.replace(/^\D+/, "").split(".").reduce((s, n) => s * 1000 + +n, 0);
    HISTORY[kind] = [...fresh, ...HISTORY[kind]].sort((a, b) => b.date.localeCompare(a.date) || number(b) - number(a)); touch(kind);
    done(kind);
  };
  const json = async (url) => { const a = await fetch(url); if (!a.ok) throw new Error(a.status); return a.json(); };
  try {
    // The first sentence of each note is its short version
    add(((await json("releases.json"))[kind] || []).filter((r) => !r.test).map((r) => ({ tag: r.tag, date: r.date, points: r.notes.slice(0, 4).map((n) => n.split(/(?<=[.!?]) /)[0]) })));
  } catch {}
  try {
    // The bold words at the start of each point are the short version: "- **Playlist** for your music"
    add((await json(`https://api.github.com/repos/${REPO[kind]}/releases?per_page=100`)).filter((r) => !r.draft && !r.prerelease).map((r) => ({
      tag: r.tag_name, date: new Date(r.published_at).toLocaleDateString("sv-SE"),
      points: [...(r.body || "").matchAll(/^[-*] \*\*(.+?):?\*\*/gm)].map((m) => m[1].replace(/[`*]/g, "")),
    })));
  } catch {}
}
