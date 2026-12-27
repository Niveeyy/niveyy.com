function current() { const v = HISTORY.vaultify[0]; $("version").textContent = v.title; $("released").textContent = "Latest version, " + formatDate(v.date); }
current(); addReleases("vaultify", current);

$("grid").append(...FEATURES.map((f) => {
  const e = make("figure", "reveal"), c = make("figcaption");
  if (f.image) { const i = make("img"); i.src = f.image; i.alt = f.alt || ""; i.loading = "lazy"; e.append(i); } else if (local) e.append(make("div", "draft shot", "Screenshot goes here (vaultify-data.js)"));
  c.append(make("h3", "", f.title), make("p", "", f.text)); e.append(c); return e;
}));
revealAll();
