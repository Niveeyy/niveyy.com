// Gemeinsam für alle Seiten: Versionen, Datumsangaben und dezentes Einblenden
const REPO = { vitrea: "Niveeyy/Vitrea-Releases", vaultify: "Niveeyy/Vaultify" };
const bau = (tag, klasse, text) => { const e = document.createElement(tag); if (klasse) e.className = klasse; if (text) e.textContent = text; return e; };
const datum = (d) => new Date(d + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });

// Neue Versionen von GitHub ergänzen. Klappt das nicht, bleibt die Liste, wie sie ist.
async function ergaenze(art, fertig) {
  try {
    const antwort = await fetch(`https://api.github.com/repos/${REPO[art]}/releases?per_page=100`);
    if (!antwort.ok) return;
    const bekannt = new Set(VERLAUF[art].map((v) => v.tag));
    const neu = (await antwort.json()).filter((r) => !r.draft && !r.prerelease && /^v\d+(\.\d+)+$/.test(r.tag_name) && !bekannt.has(r.tag_name)).map((r) => {
      // Vitrea hat am Ende eine deutsche Zusammenfassung: "**Neu in 1.4.0:** ..."
      const deutsch = (r.body || "").match(/\*\*Neu in [\d.]+:\*\*\s*([^\n]+)/);
      const text = deutsch ? deutsch[1].replace(/\*\*|`/g, "").replace(/\s*\([^)]*\)/g, "").replace(/\s*Installierte Versionen aktualisieren.*$/, "") : "";
      return { titel: r.tag_name.slice(1).replace(/^(\d+\.\d+)\.0$/, "$1"), tag: r.tag_name, datum: new Date(r.published_at).toLocaleDateString("sv-SE"), text: /\b(KI|AI)\b/.test(text) ? "" : text };
    });
    if (!neu.length) return;
    const zahl = (v) => v.tag.replace(/^\D+/, "").split(".").reduce((s, n) => s * 1000 + +n, 0);
    VERLAUF[art] = [...neu, ...VERLAUF[art]].sort((a, b) => b.datum.localeCompare(a.datum) || zahl(b) - zahl(a));
    fertig(art);
  } catch {}
}

// Elemente mit der Klasse "auf" gleiten beim Scrollen sanft herein
function einblenden() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("da"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".auf:not(.da)").forEach((e) => { if (e.getBoundingClientRect().top < innerHeight * .9) return; e.classList.add("wartet"); io.observe(e); });
}
