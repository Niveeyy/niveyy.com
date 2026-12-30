const film = $("film"), play = $("play");

function current() { const v = HISTORY.vitrea.find((x) => x.tag.startsWith("v")); /* not a test version for one system */ $("version").textContent = v.title; $("released").textContent = "Latest version, " + formatDate(v.date); }
// What the next version brings, from history-data.js
if (NEXT_VITREA?.features?.length) { $("nextname").textContent = "Next up: Vitrea " + NEXT_VITREA.title; $("nextlist").append(...comingPoints(NEXT_VITREA)); }
function coming() { $("next").hidden = !(vitreaSoon() && NEXT_VITREA.features?.length); }
current(); coming(); addReleases("vitrea", () => { current(); coming(); titles(); });

// A trailer can be here before its version: then the title says so
let shown;
const titleOf = (t) => t.soon && !HISTORY.vitrea.some((v) => v.title === t.version) ? `${t.title}, ${t.soon}` : t.title;
function titles() { $("filmtitle").textContent = titleOf(shown); TRAILERS.forEach((t, i) => { $("films").children[i].querySelector("b").textContent = titleOf(t); }); }

function load(t, go) {
  shown = t;
  film.pause(); film.controls = false; film.poster = t.image; film.src = t.file; play.hidden = false;
  $("filmtitle").textContent = titleOf(t); $("filmtext").textContent = t.text;
  $("full").hidden = !t.full; if (t.full) $("full").href = t.full;
  document.querySelectorAll("#films button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === t.id));
  if (go) film.play().catch(() => {});
}
$("films").append(...TRAILERS.map((t) => {
  const li = make("li"), e = make(t.file ? "button" : "div"), r = make("span", "frame");
  if (t.file) {
    const i = make("img"); i.src = t.image; i.alt = ""; i.loading = "lazy"; r.append(i); e.type = "button"; e.dataset.id = t.id;
    e.addEventListener("click", () => { history.replaceState(null, "", "#" + t.id); load(t, true); document.querySelector(".player").scrollIntoView({ block: "center" }); });
  } else r.append("Trailer to follow");
  e.append(r, make("b", "", titleOf(t)), make("small", "", [t.length, t.text].filter(Boolean).join(" · "))); li.append(e); return li;
}));
const fromHash = () => TRAILERS.find((t) => t.file && ("#" + t.id === location.hash || "#" + t.id === location.hash.replace("lang", "long")));
load(fromHash() || TRAILERS.find((t) => t.file && t.id === FIRST_TRAILER) || TRAILERS.find((t) => t.file));
addEventListener("hashchange", () => { const t = fromHash(); if (t) load(t); });
revealAll();
