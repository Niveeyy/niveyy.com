// The developer screen: everything that was sent from the site, one column for each app and one for the videos.
// The page itself holds no data. The reports only come after signing in, see server/worker.js
const $ = (id) => document.getElementById(id);
const make = (tag, className, text) => { const e = document.createElement(tag); if (className) e.className = className; if (text) e.textContent = text; return e; };
const COLUMNS = [["vitrea", "Vitrea", "images/vitrea-icon.webp"], ["vaultify", "Vaultify", "images/vaultify-icon.svg"], ["youtube", "YouTube", ""]];
const NEXT = { new: ["doing", "In Arbeit nehmen"], doing: ["done", "Erledigt"], done: ["new", "Wieder öffnen"] };
let reports = [], show = "open";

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
  $("login").hidden = true; $("board").hidden = false; draw();
}

const when = (at) => new Date(at).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const facts = (r) => [r.about, r.version && (/^\d/.test(r.version) ? "Version " + r.version : r.version), r.system, r.language].filter(Boolean);
async function change(run, after) { try { await run(); after(); draw(); } catch (e) { if (e.code === "sign-in") signIn(e.code); else $("note").textContent = "Das konnte nicht gespeichert werden. Lade einmal neu."; } }

function card(r) {
  const li = make("li", r.state), top = make("div", "meta"), end = make("div", "does");
  top.append(make("time", "", when(r.at))); if (r.state === "doing") top.append(make("b", "", "In Arbeit"));
  li.append(top, make("p", "words", r.text)); // always as plain text, never as HTML
  if (facts(r).length) li.append(make("p", "facts", facts(r).join(" · ")));
  if (r.contact) li.append(make("p", "facts", "Kontakt: " + r.contact));
  const [state, label] = NEXT[r.state], next = make("button", "main", label), copy = make("button", "", "Kopieren"), away = make("button", "", "Löschen");
  next.addEventListener("click", () => change(() => ask("state", { id: r.id, state }), () => { r.state = state; }));
  copy.addEventListener("click", async () => { try { await navigator.clipboard.writeText([r.text, "", ...facts(r)].join("\n")); copy.textContent = "Kopiert"; } catch { copy.textContent = "Ging nicht"; } setTimeout(() => { copy.textContent = "Kopieren"; }, 1800); });
  let sure = false;
  away.addEventListener("click", () => {
    if (!sure) { sure = true; away.textContent = "Wirklich löschen?"; setTimeout(() => { sure = false; away.textContent = "Löschen"; }, 4000); return; }
    change(() => ask("delete", { id: r.id }), () => { reports = reports.filter((x) => x !== r); });
  });
  [next, copy, away].forEach((b) => { b.type = "button"; }); end.append(next, copy, away); li.append(end); return li;
}

function draw() {
  $("columns").replaceChildren(...COLUMNS.map(([kind, name, icon]) => {
    const mine = reports.filter((r) => r.app === kind), open = mine.filter((r) => r.state !== "done"), list = show === "open" ? open : mine.filter((r) => r.state === "done");
    const s = make("section", "column to-" + kind), h = make("h2"), ul = make("ul");
    if (icon) { const i = make("img"); i.src = icon; i.alt = ""; h.append(i); }
    h.append(name, make("span", "count", String(list.length))); h.lastChild.setAttribute("aria-label", `${list.length} Meldungen`);
    ul.append(...list.map(card)); s.append(h, list.length ? ul : make("p", "empty", show === "open" ? "Nichts offen." : "Noch nichts erledigt.")); return s;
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
