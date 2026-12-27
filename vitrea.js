logoFarben("galaxie");
const film = document.getElementById("film"), knopf = document.getElementById("abspielen");

function stand() {
  const v = VERLAUF.vitrea[0];
  document.getElementById("version").textContent = v.titel;
  document.getElementById("stand").textContent = "Neueste Version, " + datum(v.datum);
}
stand(); ergaenze("vitrea", stand);

function lade(t, los) {
  film.pause(); film.controls = false; film.poster = t.bild; film.src = t.datei; knopf.hidden = false;
  document.getElementById("filmtitel").textContent = t.titel;
  document.getElementById("filmtext").textContent = t.text;
  const voll = document.getElementById("voll"); voll.hidden = !t.voll; if (t.voll) voll.href = t.voll;
  document.querySelectorAll("#filme button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === t.id));
  if (los) film.play().catch(() => {});
}
document.getElementById("filme").append(...TRAILER.map((t) => {
  const li = bau("li"), e = bau(t.datei ? "button" : "div"), r = bau("span", "bildrahmen");
  if (t.datei) {
    const i = bau("img"); i.src = t.bild; i.alt = ""; r.append(i); e.type = "button"; e.dataset.id = t.id;
    e.addEventListener("click", () => { history.replaceState(null, "", "#" + t.id); lade(t, true); document.querySelector(".player").scrollIntoView({ block: "center" }); });
  } else r.append("Trailer folgt");
  e.append(r, bau("b", "", t.titel), bau("small", "", [t.dauer, t.text].filter(Boolean).join(" · "))); li.append(e); return li;
}));
const nachHash = () => TRAILER.find((t) => t.datei && "#" + t.id === location.hash);
lade(nachHash() || TRAILER.find((t) => t.datei));
addEventListener("hashchange", () => { const t = nachHash(); if (t) lade(t); });
knopf.addEventListener("click", () => film.play());
film.addEventListener("play", () => { knopf.hidden = true; film.controls = true; });
film.addEventListener("ended", () => { knopf.hidden = false; });
einblenden();
