const VISIBLE = 2; // so many versions stay visible, older ones fold away

function entry(kind, v) {
  const li = make("li"), h = make("h3"), url = v.url || (v.tag && (kind === "vitrea" || kind === "vaultify" ? `${kind}.html#v${v.title}` : `https://github.com/${REPO[kind]}/releases/tag/${v.tag}`));
  if (url) { const a = make("a", "", v.title); a.href = url; h.append(a); } else h.textContent = v.title;
  const rest = make("div"), line = make("p", "when");
  if (v.date) { const t = make("time", "", formatDate(v.date)); t.dateTime = v.date; line.append(t); } else line.append(v.status || "Date to follow");
  if (v.note) line.append(" · " + v.note);
  rest.append(line); if (v.text) rest.append(make("p", "", v.text));
  // YouTube: thumbnail. Vitrea: trailer of that version
  const film = kind === "vitrea" && TRAILERS.find((t) => t.version === v.title && t.file), image = film ? film.image : v.image;
  if (image) {
    li.className = "withimage"; const a = make("a", "preview"), i = make("img");
    a.href = film ? "vitrea.html#" + film.id : v.url; a.setAttribute("aria-label", film ? `Watch the trailer for ${v.title}` : v.status ? v.title : `Watch “${v.title}” on YouTube`);
    i.src = image; i.alt = ""; i.loading = "lazy"; a.append(i); if (film) a.append(make("span", "", "Trailer · " + film.length)); li.append(a);
  }
  li.append(h, rest); return li;
}
function draw(kind) {
  const box = document.querySelector(`[data-list=${kind}]`), open = box.querySelector("details")?.open, all = HISTORY[kind], cut = REPO[kind] && all.length > VISIBLE + 1 ? VISIBLE : all.length;
  const list = (part) => { const ol = make("ol"); ol.append(...part.map((v) => entry(kind, v))); return ol; };
  // What is announced but not out yet stands above the list
  const day = nextVideoDay(), next = kind === "youtube" && NEXT_VIDEO ? { ...NEXT_VIDEO, title: NEXT_VIDEO.title || "My next video", status: day ? "Coming " + day : "Coming soon", date: "", url: NEXT_VIDEO.url || "index.html#upcoming" }
    : kind === "vitrea" && vitreaSoon() ? { ...NEXT_VITREA, status: "Coming soon" } : null;
  box.replaceChildren(list(next ? [next, ...all.slice(0, cut)] : all.slice(0, cut)));
  if (cut < all.length) { const d = make("details", "older"); d.append(make("summary", "", `${all.length - cut} older versions`), list(all.slice(cut))); d.open = !!open; box.append(d); }
}
Object.keys(HISTORY).forEach(draw);

const channel = LINKS.find((l) => l.name === "YouTube");
if (channel && channel.url) { const a = make("a", "textlink", "To the channel"); a.href = channel.url; $("channel").append(a); }

Object.keys(REPO).forEach((kind) => addReleases(kind, draw));

// Side bar: shows where you are
const goals = [...document.querySelectorAll("#rail a")], parts = goals.map((a) => document.querySelector(a.getAttribute("href")));
function mark() {
  const m = innerHeight * .45; let n = -1; parts.forEach((t, i) => { if (t.getBoundingClientRect().top <= m) n = i; });
  $("rail").classList.toggle("gone", $("end").getBoundingClientRect().top < innerHeight * .7);
  goals.forEach((a, i) => i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
}
addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark();
