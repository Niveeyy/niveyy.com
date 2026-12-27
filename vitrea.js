const film = $("film"), play = $("play");

function current() { const v = HISTORY.vitrea[0]; $("version").textContent = v.title; $("released").textContent = "Latest version, " + formatDate(v.date); }
current(); addReleases("vitrea", current);

function load(t, go) {
  film.pause(); film.controls = false; film.poster = t.image; film.src = t.file; play.hidden = false;
  $("filmtitle").textContent = t.title; $("filmtext").textContent = t.text;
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
  e.append(r, make("b", "", t.title), make("small", "", [t.length, t.text].filter(Boolean).join(" · "))); li.append(e); return li;
}));
const fromHash = () => TRAILERS.find((t) => t.file && ("#" + t.id === location.hash || "#" + t.id === location.hash.replace("lang", "long")));
load(fromHash() || TRAILERS.find((t) => t.file));
addEventListener("hashchange", () => { const t = fromHash(); if (t) load(t); });
play.addEventListener("click", () => film.play());
film.addEventListener("play", () => { play.hidden = true; film.controls = true; });
film.addEventListener("ended", () => { play.hidden = false; });
revealAll();
