// The developer screen: everything that was sent from the site, one column for each app and one for the videos.
// The other half, "Website bearbeiten", is in dev-edit.js.
// The page itself holds no data. The reports only come after signing in, see server/worker.js
const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text) e.textContent = text; return e; };
const COLUMNS = [["vitrea", "Vitrea", "images/vitrea-icon.webp"], ["vaultify", "Vaultify", "images/vaultify-icon.svg"], ["youtube", "YouTube", ""]];
const NEXT = { new: ["doing", "In Arbeit nehmen"], doing: ["done", "Erledigt"], done: ["new", "Wieder öffnen"] };
const KINDS = [["", "Alle"], ["issue", "Issues"], ["feature", "Feature requests"]];
let reports = [], show = "open", narrowed = {}; // narrowed: what a column is narrowed to

async function ask(path, body) {
  const a = await fetch("/api/" + path, body && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = await a.json().catch(() => ({}));
  if (!a.ok) throw Object.assign(new Error(data.error || String(a.status)), { code: data.error });
  return data;
}
const LOGIN = { wrong: "Das Passwort stimmt nicht.", "too-many": "Zu viele Versuche. Morgen geht es wieder.", "not-set-up": "Bei Cloudflare fehlt DEV_PASSWORD. Leg es beim Worker niveyy-website als Secret an.", "too-short": "DEV_PASSWORD bei Cloudflare ist zu kurz. Es braucht mindestens 12 Zeichen." };
function signIn(code) { reports = []; $("columns").replaceChildren(); $("board").hidden = true; $("login").hidden = false; $("loginnote").textContent = LOGIN[code] || (code && code !== "sign-in" ? "Das hat gerade nicht geklappt. Versuch es gleich noch einmal." : ""); $("password").focus(); }

async function load() {
  $("note").textContent = "";
  try { reports = (await ask("reports")).reports; }
  catch (e) { if ($("board").hidden || e.code === "sign-in") return signIn(e.code || "offline"); $("note").textContent = "Die Meldungen konnten nicht geladen werden."; return; }
  $("login").hidden = true; $("board").hidden = false; draw(); loadEditor();
}

// Which videos the home page shows. The third and the fourth can be switched off, their choice is kept, see videos.js
const SLOTS = [["Großes Video", "Automatisch (neuestes Video)"], ["Zweites Video", "Automatisch (Premiere oder nächstes)"], ["Drittes Video", "Automatisch (nächstes in der Liste)", "third"], ["Viertes Video", "Automatisch (nächstes in der Liste)", "fourth"]];
const SAVE = { "no-video": "Dieses Video gibt es nicht, oder es ist privat.", youtube: "YouTube antwortet gerade nicht. Versuch es später noch einmal." };
const linkId = (t) => t.trim().match(/^(?:https?:\/\/)?(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1];
let savedNote = "", lastVideos = null;
async function loadSlots() {
  try { const data = await ask("videos"); lastVideos = data; mergeVideos(data); drawSlots(data); }
  catch { $("slots").replaceChildren(); $("checked").textContent = "Die Videos konnten nicht geladen werden."; }
}
function drawSlots(data) {
  const shown = homeVideos(), choices = [NEXT_VIDEO, ...visible("youtube")].filter(videoId);
  $("slots").replaceChildren(...SLOTS.map(([name, auto, extra], n) => {
    const box = make("div", "slot"), pic = make("img"), body = make("div"), label = make("label", "", name), select = make("select"), v = shown[n], pick = PICKS[n];
    const list = pick && !choices.some((c) => videoId(c) === pick.id) ? [asVideo(pick), ...choices] : choices;
    select.append(new Option(auto, ""), ...list.map((c) => new Option(c === NEXT_VIDEO ? c.title + " (Premiere)" : c.title, videoId(c))), new Option("Anderes Video per Link …", "link"));
    select.value = pick ? pick.id : ""; label.append(select);
    pic.alt = ""; if (v?.image) pic.src = v.image; else pic.hidden = true;
    const form = make("form", "bylink"), link = make("input"), ok = make("button", "", "Übernehmen"), note = make("p", "facts");
    link.placeholder = "https://www.youtube.com/watch?v=…"; link.setAttribute("aria-label", "Link zum Video"); link.autocomplete = "off"; form.hidden = true; form.append(link, ok); note.setAttribute("role", "alert");
    const save = async (id, title) => {
      select.disabled = ok.disabled = true; note.textContent = "";
      try { await ask("video", { slot: n, id, title }); savedNote = id ? "Gespeichert. Das Video steht jetzt auf der Startseite." : "Gespeichert. Der Platz füllt sich wieder von selbst."; await loadSlots(); }
      catch (e) { if (e.code === "sign-in") return signIn(e.code); note.textContent = SAVE[e.code] || "Das konnte nicht gespeichert werden."; select.disabled = ok.disabled = false; if (form.hidden) select.value = pick ? pick.id : ""; }
    };
    select.addEventListener("change", () => { note.textContent = ""; form.hidden = select.value !== "link"; if (!form.hidden) return link.focus(); save(select.value, list.find((c) => videoId(c) === select.value)?.title); });
    form.addEventListener("submit", (e) => {
      e.preventDefault(); const id = linkId(link.value);
      if (id) return save(id);
      note.textContent = /\/shorts\//.test(link.value) ? "Das ist ein Short. Hier passen nur lange Videos." : "Das ist kein Link zu einem YouTube-Video.";
    });
    const state = make("p", "facts", v ? "Zu sehen: " + (v.title || "Coming soon") : "Hier steht gerade nichts, denn es gibt kein weiteres langes Video.");
    if (!extra) body.append(label, form, note, state);
    else {
      const on = make("label", "check"), tick = make("input"), shows = !!CHANGES.moreVideos?.[extra]; tick.type = "checkbox"; tick.checked = shows; on.append(tick, name + " zeigen");
      tick.addEventListener("change", async () => {
        const value = { ...CHANGES.moreVideos, [extra]: tick.checked || undefined }; tick.disabled = true; note.textContent = "";
        try { await ask("edit", { key: "moreVideos", value }); saved.moreVideos = value; applyEdits(saved); savedNote = tick.checked ? "Gespeichert. Der Platz ist eingeschaltet." : "Gespeichert. Der Platz ist ausgeschaltet."; await loadSlots(); }
        catch (e) { if (e.code === "sign-in") return signIn(e.code); tick.checked = shows; tick.disabled = false; note.textContent = "Das konnte nicht gespeichert werden."; }
      });
      label.firstChild.textContent = "Welches"; body.append(on, ...(shows ? [label, form, note, state] : [note]));
    }
    box.append(pic, body); return box;
  }));
  $("checked").textContent = [savedNote, data.at ? "Zuletzt bei YouTube nachgesehen: " + when(data.at) + "." : "", data.failed ? "YouTube antwortet gerade nicht, deshalb gilt die letzte bekannte Liste." : ""].filter(Boolean).join(" "); savedNote = "";
}

const when = (at) => new Date(at).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const facts = (r) => [r.about, r.version && (/^\d/.test(r.version) ? "Version " + r.version : r.version), r.system, r.language].filter(Boolean);
async function change(run, after) { try { await run(); after(); draw(); } catch (e) { if (e.code === "sign-in") signIn(e.code); else $("note").textContent = "Das konnte nicht gespeichert werden. Lade einmal neu."; } }

function card(r) {
  const li = make("li", r.state), top = make("div", "meta"), end = make("div", "does");
  top.append(make("time", "", when(r.at))); if (r.kind) top.append(make("span", "kind " + r.kind, r.kind === "feature" ? "Feature request" : "Issue")); if (r.state === "doing") top.append(make("b", "", "In Arbeit"));
  li.append(top, make("p", "words", r.text)); // always as plain text, never as HTML
  if (facts(r).length) li.append(make("p", "facts", facts(r).join(" · ")));
  if (r.contact) li.append(make("p", "facts", "Kontakt: " + r.contact));
  const [state, label] = NEXT[r.state], next = make("button", "main", label), copy = make("button", "", "Kopieren"), away = make("button", "", "Löschen");
  next.addEventListener("click", () => change(() => ask("state", { id: r.id, state }), () => { r.state = state; }));
  copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText([...(r.kind ? [r.kind === "feature" ? "Feature request" : "Issue", ""] : []), r.text, "", ...facts(r)].join("\n")); copy.textContent = "Kopiert"; } catch { copy.textContent = "Ging nicht"; } setTimeout(() => { copy.textContent = "Kopieren"; }, 1800); });
  let sure = false;
  away.addEventListener("click", () => {
    if (!sure) { sure = true; away.textContent = "Wirklich löschen?"; setTimeout(() => { sure = false; away.textContent = "Löschen"; }, 4000); return; }
    change(() => ask("delete", { id: r.id }), () => { reports = reports.filter((x) => x !== r); });
  });
  [next, copy, away].forEach((b) => { b.type = "button"; }); end.append(next, copy, away); li.append(end); return li;
}

function draw() {
  $("columns").replaceChildren(...COLUMNS.map(([kind, name, icon]) => {
    const mine = reports.filter((r) => r.app === kind), open = mine.filter((r) => r.state !== "done"), all = show === "open" ? open : mine.filter((r) => r.state === "done"), list = all.filter((r) => !narrowed[kind] || r.kind === narrowed[kind]);
    const s = make("section", "column to-" + kind), h = make("h2"), ul = make("ul");
    if (icon) { const i = make("img"); i.src = icon; i.alt = ""; h.append(i); }
    h.append(name, make("span", "count", String(list.length))); h.lastChild.setAttribute("aria-label", `${list.length} Meldungen`);
    s.append(h);
    if (kind !== "youtube") {
      const tabs = make("div", "narrow"); tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", name + ": Art der Meldung");
      tabs.append(...KINDS.map(([k, label]) => {
        const b = make("button", "", `${label} ${all.filter((r) => !k || r.kind === k).length}`); b.type = "button"; b.setAttribute("aria-pressed", String((narrowed[kind] || "") === k));
        b.addEventListener("click", () => { narrowed[kind] = k; draw(); document.querySelector(`.to-${kind} .narrow [aria-pressed=true]`).focus(); }); return b;
      }));
      s.append(tabs);
    }
    ul.append(...list.map(card)); s.append(list.length ? ul : make("p", "empty", show === "open" ? "Nichts offen." : "Noch nichts erledigt.")); return s;
  }));
}

$("login").addEventListener("submit", async (e) => {
  e.preventDefault(); $("loginnote").textContent = "";
  try { await ask("login", { password: $("password").value }); } catch (err) { return signIn(err.code || "offline"); }
  $("password").value = ""; load();
});
$("reload").addEventListener("click", load);
$("logout").addEventListener("click", async () => { try { await ask("logout", {}); signIn(); } catch { $("note").textContent = "Abmelden ging gerade nicht."; } });
document.querySelectorAll("[data-show]").forEach((b) => b.addEventListener("click", () => {
  show = b.dataset.show; document.querySelectorAll("[data-show]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw();
}));
load();
