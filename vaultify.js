function current() { const v = HISTORY.vaultify[0]; $("version").textContent = v.title; $("released").textContent = formatDate(v.date); }
function coming() { $("next").hidden = !(vaultifySoon() && NEXT_VAULTIFY.features?.length); }
if (NEXT_VAULTIFY?.features?.length) $("nextlist").append(...comingPoints(NEXT_VAULTIFY));
current(); coming(); addReleases("vaultify", () => { current(); coming(); });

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

// Older versions stay folded away. download.js draws the list later and may draw it again
const older = $("older"), downloads = $("download");
new MutationObserver(() => { older.hidden = downloads.querySelectorAll(".release").length <= 2; }).observe(downloads, { childList: true, subtree: true });
older.addEventListener("click", () => {
  const all = downloads.classList.toggle("all");
  older.setAttribute("aria-expanded", all); older.textContent = all ? "Hide older versions" : "Show older versions";
});

// The setup guide: a step starts the video at its place, and the step that is playing is marked
const guide = $("guide"), steps = [...$("steps").querySelectorAll("button")];
steps.forEach((b) => b.addEventListener("click", () => {
  const go = () => { guide.currentTime = Number(b.dataset.at); };
  if (guide.readyState) go(); else guide.addEventListener("loadedmetadata", go, { once: true });
  guide.play().catch(() => {});
}));
guide.addEventListener("timeupdate", () => {
  const now = guide.ended ? null : steps.findLast((b) => guide.currentTime >= Number(b.dataset.at) - .1);
  steps.forEach((b) => { if (b === now) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
});
