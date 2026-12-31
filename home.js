// Landscape switch
const SCENE_TITLES = ["Evening lake", "Northern lights", "Galaxy", "Morning mist", "Vaultify", "Vitrea", "Vaultify iPad"];
const label = () => { $("scenename").textContent = SCENE_TITLES[scene]; };
label();
[["back", -1], ["next", 1]].forEach(([id, d]) => $(id).addEventListener("click", () => { setScene(scene + d); label(); memory.set(Scene.NAMES[scene]); }));

// Further down it is one time of day later. The switch happens while the landscape is covered.
let later = false;
function timeOfDay() { const now = scrollY > Scene.middle(); if (now !== later) { later = now; if (scene < 4) { setScene((scene + (now ? 1 : 3)) % 4, true); label(); } } }
addEventListener("scroll", timeOfDay, { passive: true });

// The two videos, see videos.js. One of them can be the next one from history-data.js, which is not out yet
function drawVideos() {
  const [first, second, ...others] = homeVideos(), extras = others.filter(Boolean), channel = LINKS.find((l) => l.name === "YouTube"), newest = visible("youtube").find(videoId);
  const facts = (v) => [v.date && formatDate(v.date), v.note].filter(Boolean).join(" · ");
  const coming = () => { const day = nextVideoDay(); return "My next video" + (day ? ", coming " + day : NEXT_VIDEO.title ? ", coming soon" : ""); };
  const picture = (link, v) => {
    const i = link.querySelector("img"); if (i.getAttribute("src") !== v.image) i.src = v.image;
    if (v.url) { link.href = v.url; link.setAttribute("aria-label", "Watch “" + v.title + "” on YouTube"); } else { link.removeAttribute("href"); link.removeAttribute("aria-label"); }
  };
  $("video").textContent = first.title; $("videotext").textContent = first.text || "";
  $("videowhen").textContent = first === NEXT_VIDEO ? coming() : first === newest ? "My newest video, " + facts(first) : facts(first);
  picture($("poster"), first); $("watch").href = first.url; $("watch").textContent = first === NEXT_VIDEO ? "Watch the premiere" : "Watch on YouTube";
  if (channel) $("allvideos").href = channel.url;

  $("extras").hidden = !extras.length;
  $("extras").replaceChildren(...extras.map((v) => {
    const a = make(v.url ? "a" : "div", "extra"), i = make("img"), t = make("span"); if (v.url) a.href = v.url;
    i.src = v.image; i.alt = ""; i.loading = "lazy"; t.append(make("b", "", v.title || "Coming soon"), make("small", "", v === NEXT_VIDEO ? coming() : facts(v))); a.append(i, t); return a;
  }));

  $("upcoming").hidden = !second; if (!second) return;
  $("nexttitle").textContent = second.title || "Coming soon"; $("nexttext").textContent = second.text || "";
  $("nextwhen").textContent = second === NEXT_VIDEO ? coming() : second === newest ? "My newest video, " + facts(second) : facts(second);
  picture($("nextposter"), second);
  $("premiere").hidden = !second.url; if (second.url) $("premiere").href = second.url; $("premiere").textContent = second === NEXT_VIDEO ? "Watch the premiere" : "Watch on YouTube";
  if (channel && channel.url) $("subscribe").href = channel.url + "?sub_confirmation=1"; else $("subscribe").hidden = true;
}
drawVideos();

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

// Just released: the newest entry of each project, the latest one first. What has no date yet comes last
function news() {
  const video = visible("youtube")[0], rows = [["", "youtube", video?.url || "history.html#youtube", video?.image], ["Vitrea", "vitrea", "vitrea.html", "images/vitrea-icon.webp"], ["Vaultify", "vaultify", "vaultify.html", "images/vaultify-icon.svg"], ["Vaultify for iPad", "ipad", "vaultify-ipad.html", "images/vaultify-ipad-icon.svg"]];
  $("news").replaceChildren(...rows.filter(([, kind]) => visible(kind).length).sort((a, b) => (visible(b[1])[0].date || "").localeCompare(visible(a[1])[0].date || "")).map(([name, kind, target, image]) => {
    const v = visible(kind)[0], li = make("li"), a = make("a", "to-" + kind), t = make("span"); a.href = target;
    if (image) { const i = make("img"); i.src = image; i.alt = ""; a.append(i); } else a.append(make("span", "slot"));
    t.append(make("b", "", [name, (v.date || !name) && v.title].filter(Boolean).join(" ")), make("small", "", v.date ? formatDate(v.date) : v.status || "In progress")); a.append(t); li.append(a); return li;
  }));
}
news(); loadVideos(() => { drawVideos(); news(); fillFeedback(); }); Object.keys(REPO).forEach((kind) => addReleases(kind, news));
revealAll();
