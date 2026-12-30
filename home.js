// Landscape switch
const SCENE_TITLES = ["Evening lake", "Northern lights", "Galaxy", "Morning mist", "Vaultify", "Vitrea", "Vaultify iPad"];
const label = () => { $("scenename").textContent = SCENE_TITLES[scene]; };
label();
[["back", -1], ["next", 1]].forEach(([id, d]) => $(id).addEventListener("click", () => { setScene(scene + d); label(); memory.set(Scene.NAMES[scene]); }));

// Further down it is one time of day later. The switch happens while the landscape is covered.
let later = false;
function timeOfDay() { const now = scrollY > Scene.middle(); if (now !== later) { later = now; if (scene < 4) { setScene((scene + (now ? 1 : 3)) % 4, true); label(); } } }
addEventListener("scroll", timeOfDay, { passive: true });

// Newest video
{
  const v = HISTORY.youtube[0], channel = LINKS.find((l) => l.name === "YouTube");
  $("video").textContent = v.title; $("videotext").textContent = v.text || "";
  $("videowhen").textContent = "My newest video, " + formatDate(v.date) + (v.note ? " · " + v.note : "");
  $("poster").href = $("watch").href = v.url; $("poster").setAttribute("aria-label", "Watch “" + v.title + "” on YouTube");
  $("poster").querySelector("img").src = v.image; if (channel) $("allvideos").href = channel.url;
}

// Next video, from history-data.js
if (NEXT_VIDEO) {
  const v = NEXT_VIDEO, channel = LINKS.find((l) => l.name === "YouTube"), day = nextVideoDay();
  $("nexttitle").textContent = v.title || "Coming soon"; $("nexttext").textContent = v.text || "";
  $("nextwhen").textContent = "My next video" + (day ? ", coming " + day : v.title ? ", coming soon" : "");
  $("upcoming").querySelector("img").src = v.image; $("upcoming").hidden = false;
  if (v.url) { $("premiere").href = v.url; $("premiere").hidden = false; }
  if (channel && channel.url) $("subscribe").href = channel.url + "?sub_confirmation=1"; else $("subscribe").hidden = true;
}

// Next Vitrea version, at the very top. It goes away once that version is released
function soon() { $("soon").hidden = !vitreaSoon(); }
if (NEXT_VITREA) { $("soonname").textContent = "Vitrea " + NEXT_VITREA.title; $("soon").href = NEXT_VITREA.url; if (NEXT_VITREA.cta) $("soon").querySelector(".cta").textContent = NEXT_VITREA.cta; }
soon(); addReleases("vitrea", soon);
function vaultifyNext() { $("vaultifynext").hidden = !vaultifySoon(); }
vaultifyNext(); addReleases("vaultify", vaultifyNext);

// The feedback form stays folded away until somebody wants it. niveyy.com/feedback/youtube leads to #feedback and opens it
{
  const box = $("feedback"), button = $("openfeedback");
  const open = () => { box.classList.add("open"); button.hidden = true; button.setAttribute("aria-expanded", "true"); };
  button.addEventListener("click", () => { open(); box.querySelector("textarea").focus({ preventScroll: true }); });
  document.querySelectorAll('a[href="#feedback"]').forEach((a) => a.addEventListener("click", open));
  const asked = () => { if (location.hash === "#feedback") open(); };
  asked(); addEventListener("hashchange", asked);
}

// About me, from links.js. Visitors only see it once there is text.
if (ABOUT.line || local) { const p = $("line"); p.hidden = false; p.textContent = ABOUT.line || "Your sentence goes here (links.js)"; p.classList.toggle("draft", !ABOUT.line); }
if (ABOUT.text.length || local) { $("me").hidden = false; $("metext").append(...(ABOUT.text.length ? ABOUT.text : ["Your text goes here (links.js). Visitors don’t see this section yet."]).map((t) => make("p", ABOUT.text.length ? "" : "draft", t))); }

// Vitrea windows: a click brings them to the front, the mouse can move them
let front = 3;
for (const f of document.querySelectorAll("#desk .window")) {
  let x = 0, y = 0, sx, sy;
  f.addEventListener("pointerdown", (e) => { f.style.zIndex = ++front; if (e.pointerType !== "mouse" || e.button) return; sx = e.clientX - x; sy = e.clientY - y; f.setPointerCapture(e.pointerId); });
  f.addEventListener("pointermove", (e) => { if (!f.hasPointerCapture(e.pointerId)) return; x = e.clientX - sx; y = e.clientY - sy; f.style.transform = `translate(${x}px,${y}px)`; });
}

// Just released: the newest entry of each project
function news() {
  const rows = [["", "youtube", HISTORY.youtube[0].url, HISTORY.youtube[0].image], ["Vitrea", "vitrea", "vitrea.html", "images/vitrea-icon.webp"], ["Vaultify", "vaultify", "vaultify.html", "images/vaultify-icon.svg"], ["Vaultify for iPad", "ipad", "vaultify-ipad.html", "images/vaultify-ipad-icon.svg"]];
  $("news").replaceChildren(...rows.map(([name, kind, target, image]) => {
    const v = HISTORY[kind][0], li = make("li"), a = make("a", "to-" + kind), t = make("span"); a.href = target;
    if (image) { const i = make("img"); i.src = image; i.alt = ""; a.append(i); } else a.append(make("span", "slot"));
    t.append(make("b", "", [name, v.date && v.title].filter(Boolean).join(" ")), make("small", "", v.date ? formatDate(v.date) : v.status)); a.append(t); li.append(a); return li;
  }));
}
news(); Object.keys(REPO).forEach((kind) => addReleases(kind, news));
revealAll();
