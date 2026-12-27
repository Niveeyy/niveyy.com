function current() { const v = HISTORY.vaultify[0]; $("version").textContent = v.title; $("released").textContent = formatDate(v.date); }
current(); addReleases("vaultify", current);

// What it can do: on wide screens the picture on the left follows the entry on the right, on small ones every entry has its own
const picture = (f) => { const i = make("img"); i.src = f.image; i.alt = f.alt || ""; i.loading = "lazy"; return i; };
const points = FEATURES.map((f) => {
  const e = make("button"); e.type = "button"; if (f.image) e.append(picture(f));
  e.append(make("b", "", f.title), make("span", "", f.text)); return e;
});
const views = FEATURES.map((f) => f.image ? picture(f) : make("span"));
const choose = (n) => { points.forEach((e, i) => e.setAttribute("aria-pressed", i === n)); views.forEach((e, i) => e.classList.toggle("on", i === n)); };
points.forEach((e, i) => { e.addEventListener("click", () => choose(i)); e.addEventListener("pointerenter", (m) => { if (m.pointerType === "mouse") choose(i); }); });
$("show").append(...views); $("grid").append(...points); choose(0);
revealAll();
