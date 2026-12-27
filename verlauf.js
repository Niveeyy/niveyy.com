// Landschaft nach Uhrzeit, wie auf der Startseite
const motiv = Szene.jetzt();
document.body.dataset.szene = Szene.NAMEN[motiv];
logoFarben(Szene.NAMEN[motiv]);
Szene.start(motiv);

function zeichne(art) {
  document.querySelector(`[data-liste=${art}]`).replaceChildren(...VERLAUF[art].map((v) => {
    const li = bau("li"), h = bau("h3"), url = v.url || (v.tag && `https://github.com/${REPO[art]}/releases/tag/${v.tag}`);
    if (url) { const a = bau("a", "", v.titel); a.href = url; h.append(a); } else h.textContent = v.titel;
    const rest = bau("div"), zeile = bau("p", "wann");
    if (v.datum) { const t = bau("time", "", datum(v.datum)); t.dateTime = v.datum; zeile.append(t); } else zeile.append(v.offen || "Datum folgt");
    if (v.fuer) zeile.append(" · " + v.fuer);
    rest.append(zeile); if (v.text) rest.append(bau("p", "", v.text));
    // YouTube: Thumbnail. Vitrea: Trailer zur Version
    const film = art === "vitrea" && TRAILER.find((t) => t.version === v.titel && t.datei);
    if ((art === "youtube" && !v.ohneBild) || film) {
      li.className = "mitbild"; const b = bau(film || v.url ? "a" : "div", "vorschau");
      if (film) { b.href = "vitrea.html#" + film.id; b.setAttribute("aria-label", "Trailer zu " + v.titel + " ansehen"); } else if (v.url) { b.href = v.url; b.setAttribute("aria-label", v.titel + " auf YouTube ansehen"); }
      const quelle = film ? film.bild : v.bild;
      if (quelle) { const i = bau("img"); i.src = quelle; i.alt = ""; i.loading = "lazy"; b.append(i); if (film) b.append(bau("span", "", "Trailer · " + film.dauer)); } else b.append(bau("span", "leer", "Thumbnail folgt"));
      li.append(b);
    }
    li.classList.add("auf"); li.append(h, rest); return li;
  }));
}
Object.keys(VERLAUF).forEach(zeichne);

const kanal = LINKS.find((l) => l.name === "YouTube"), k = document.getElementById("kanal");
if (kanal && kanal.url) { const a = bau("a", "textlink", "Zum Kanal"); a.href = kanal.url; k.append(a); } else k.textContent = "Link folgt";

Object.keys(REPO).forEach((art) => ergaenze(art, zeichne));
einblenden();

// Leiste am Rand: zeigt, wo man gerade ist
const ziele = [...document.querySelectorAll("#rand a")], teile = ziele.map((a) => document.querySelector(a.getAttribute("href")));
function markiere() { const m = innerHeight * .45; let n = -1; teile.forEach((t, i) => { if (t.getBoundingClientRect().top <= m) n = i; }); ziele.forEach((a, i) => i === n ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")); }
addEventListener("scroll", markiere, { passive: true }); addEventListener("resize", markiere); markiere();
