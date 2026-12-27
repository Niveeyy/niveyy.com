// Das Logo aus dem Kanal-Intro, nachgezeichnet: vier versetzte Ebenen, Farben passend zur Landschaft
const LOGO = {
  form: "M60 2 370 0C435 0 482 37 502 101L590 355C602 391 594 416 560 416H440C408 416 388 396 377 369L266 79C260 63 252 57 238 57 222 57 216 63 220 77L323 367C332 399 322 416 290 416H168C136 416 117 396 107 369L8 99C-10 43 8 2 60 2Z",
  farben: {
    abend: ["#ffe3a8", "#ff7d6a", "#a93a92", "#4a1a66"],
    nordlicht: ["#c2ffea", "#22dcb5", "#1c74d8", "#123479"],
    galaxie: ["#f083ff", "#c321ff", "#5f1cff", "#2f0c96"],
    morgen: ["#ffd8b8", "#f28a76", "#5a7f9c", "#1f4a5e"],
  },
  versatz: [135, -102], // hinterste Ebene gegenüber der vordersten
  deckkraft: [.3, .8, .92, 1],
};
let logoNr = 0;
function logoSvg() {
  const id = "logo" + logoNr++, [vx, vy] = LOGO.versatz;
  const ebenen = LOGO.deckkraft.map((o, i) => { const n = (3 - i) / 3; return `<g class="ebene" style="--n:${3 - i}"><g transform="translate(${vx * n} ${vy * n})" opacity="${o}"><path d="${LOGO.form}" fill="url(#${id})"/>${i < 3 ? `<path d="${LOGO.form}" fill="url(#${id}s)"/>` : ""}</g></g>`; }).join("");
  return `<svg class="logo" viewBox="-4 -106 742 526" aria-hidden="true"><defs><linearGradient id="${id}" x1=".2" y1="0" x2=".5" y2="1">${[0, .38, .74, 1].map((s, i) => `<stop offset="${s}" style="stop-color:var(--l${i})"/>`).join("")}</linearGradient><linearGradient id="${id}s" x1=".3" y1="0" x2="1" y2=".7"><stop offset="0" stop-color="#0a0320" stop-opacity=".05"/><stop offset="1" stop-color="#0a0320" stop-opacity=".62"/></linearGradient></defs>${ebenen}</svg>`;
}
document.querySelectorAll("[data-logo]").forEach((e) => { e.insertAdjacentHTML("afterbegin", logoSvg()); });
// Nur am Logo selbst gesetzt: So muss der Browser beim Umfärben nicht die ganze Seite neu berechnen
function logoFarben(szene) { document.querySelectorAll("[data-logo]").forEach((e) => LOGO.farben[szene].forEach((f, i) => e.style.setProperty("--l" + i, f))); }
setTimeout(() => document.documentElement.classList.add("weich"), 400); // ab jetzt mit Übergang
function logoMalen(g, x, y, breite, szene) {
  const s = breite / 730, p = new Path2D(LOGO.form), f = LOGO.farben[szene];
  g.save(); g.translate(x, y + 102 * s); g.scale(s, s);
  LOGO.deckkraft.forEach((o, i) => {
    const n = (3 - i) / 3; g.save(); g.translate(LOGO.versatz[0] * n, LOGO.versatz[1] * n); g.globalAlpha = o;
    const v = g.createLinearGradient(120, 0, 300, 416); [0, .38, .74, 1].forEach((k, j) => v.addColorStop(k, f[j])); g.fillStyle = v; g.fill(p);
    if (i < 3) { const d = g.createLinearGradient(180, 0, 595, 290); d.addColorStop(0, "rgba(10,3,32,.05)"); d.addColorStop(1, "rgba(10,3,32,.62)"); g.fillStyle = d; g.fill(p); }
    g.restore();
  });
  g.restore();
}
