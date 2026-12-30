// "Website bearbeiten" on the developer screen: the most important things of every part of the site, one card each.
// A card saves for itself, under one key of SHAPES in server/worker.js. content.js puts it on top of the data files.
const DEPARTMENTS = [["home", "Startseite"], ["youtube", "YouTube"], ["vitrea", "Vitrea"], ["vaultify", "Vaultify"], ["ipad", "iPad"]];
const CHANNELS = ["YouTube", "Instagram", "TikTok", "Discord", "X", "GitHub", "Twitch", "Threads", "Bluesky", "Spotify", "SoundCloud", "Ko-fi", "Patreon"];
let saved = {}, EVERY = {}, pageTexts = {}, department = "home", editing = false;

// ---- Fields: each has an element and read(), which gives the value or throws what is wrong ----
const wrong = (text, at) => Object.assign(new Error(text), { at });
let names = 0;
function field(f, value) {
  if (f.type === "list") return listField(f, value || []);
  if (f.type === "group") { const g = group(f.fields, value || {}), box = make("fieldset"); box.append(make("legend", "", f.label), g.el); return { ...g, el: box }; }
  if (f.type === "picture") return pictureField(f, value || "");
  const box = make("label", f.type === "yes" ? "check" : f.type === "area" || f.wide ? "wide" : ""), id = "f" + ++names;
  const input = make(f.type === "area" ? "textarea" : f.type === "select" ? "select" : "input");
  input.id = id; input.dataset.name = f.name;
  if (f.type === "yes") { input.type = "checkbox"; input.checked = value !== true; box.append(input, f.label); return { el: box, input, read: () => input.checked ? undefined : true }; } // the mark says "show", what is kept says "hidden"
  if (f.type === "select") input.append(...f.options.map(([v, t]) => new Option(t, v)));
  else if (f.type === "area") input.rows = 3; else input.type = f.type || "text";
  if (f.max) input.maxLength = f.max; if (f.options && f.type !== "select") input.setAttribute("list", f.options); if (f.example) input.placeholder = f.example;
  input.autocomplete = "off"; input.value = value ?? ""; input.disabled = !!f.locked;
  box.append(make("span", "", f.label), input);
  if (f.hint) { const h = make("small", "", f.hint); h.id = id + "h"; input.setAttribute("aria-describedby", h.id); box.append(h); }
  return { el: box, input, read: () => {
    let v = input.value.replace(/\s+/g, " ").trim();
    if (!v && f.needed) throw wrong(`„${f.label}“ fehlt noch.`, input);
    if (v && f.fix) { v = f.fix(v); if (!v) throw wrong(f.wrong, input); }
    return v;
  } };
}
function group(fields, value) {
  const el = make("div", "fields"), parts = fields.map((f) => [f, field(f, value[f.name])]); el.append(...parts.map(([, p]) => p.el));
  const input = (name) => parts.find(([f]) => f.name === name)[1].input;
  for (const [f, p] of parts) if (f.changed) p.input.addEventListener("change", () => f.changed(input, p.input));
  return { el, input, read: () => { const all = {}; for (const [f, p] of parts) { const v = p.read(); if (v !== undefined) all[f.name] = v; } return all; } };
}
/** Rows that can be added, moved and taken away. With "title" they are folded, with "fixed" there are always as many as now. */
function listField(f, values) {
  const el = make("div", "list wide"), rows = make("div", "rows"), items = [], add = make("button", "small", f.add || "");
  const refresh = () => { items.forEach((it, i) => { it.up.disabled = !i; it.down.disabled = i === items.length - 1; if (f.count) it.head.textContent = f.count(i); }); add.hidden = !f.add || items.length >= f.most; };
  const changed = () => { refresh(); el.dispatchEvent(new Event("input", { bubbles: true })); };
  const put = (value, isNew) => {
    const it = { value, up: make("button", "", "Nach oben"), down: make("button", "", "Nach unten"), away: make("button", "", "Entfernen") }, does = make("div", "does");
    it.group = group(typeof f.fields === "function" ? f.fields(value) : f.fields, value);
    if (f.title) {
      it.el = make("details", "row"); it.head = make("summary"); const name = () => { it.head.replaceChildren(...f.title({ ...value, ...Object.fromEntries([...it.group.el.querySelectorAll("[data-name]")].map((i) => [i.dataset.name, i.type === "checkbox" ? !i.checked : i.value])) })); };
      it.el.append(it.head, it.group.el); name(); it.group.el.addEventListener("input", name); it.el.open = !!isNew;
    } else { it.el = make("div", "row"); it.head = make("b"); if (f.count) it.el.append(it.head); it.el.append(it.group.el); }
    const move = (by) => { const i = items.indexOf(it); items.splice(i, 1); items.splice(i + by, 0, it); rows.replaceChildren(...items.map((x) => x.el)); changed(); (by < 0 ? it.up : it.down).focus(); };
    it.up.addEventListener("click", () => move(-1)); it.down.addEventListener("click", () => move(1));
    it.away.addEventListener("click", () => { items.splice(items.indexOf(it), 1); it.el.remove(); changed(); add.focus(); });
    [it.up, it.down, it.away].forEach((b) => { b.type = "button"; });
    if (f.moves) does.append(it.up, it.down); if (!f.fixed && (!f.own || value.own)) does.append(it.away);
    if (does.children.length) it.el.append(does);
    if (isNew && f.own) { items.unshift(it); rows.prepend(it.el); } else { items.push(it); rows.append(it.el); }
    return it;
  };
  values.forEach((v) => put(v)); refresh(); add.type = "button";
  add.addEventListener("click", () => { const it = put(f.fresh ? f.fresh() : {}, true); changed(); it.el.querySelector("input:not(:disabled)")?.focus(); });
  el.append(...(f.label ? [make("h4", "", f.label)] : []), ...(f.own ? [add, rows] : [rows, add]));
  return { el, read: () => items.map((it) => { try { return { ...(f.own && { key: it.value.key, own: it.value.own }), ...it.group.read() }; } catch (e) { if (it.el.tagName === "DETAILS") it.el.open = true; throw e; } }) };
}
/** A picture is made small here in the browser and sent when the card is saved. */
function pictureField(f, value) {
  const box = make("label", "wide"), input = make("input"), pic = make("img", "cover"), shown = value || f.now; let file = null;
  input.type = "file"; input.accept = "image/*"; pic.alt = ""; pic.hidden = !shown; if (shown) pic.src = shown;
  input.addEventListener("change", () => { file = input.files[0] || null; if (file) { pic.src = URL.createObjectURL(file); pic.hidden = false; } });
  box.append(make("span", "", f.label), pic, input); if (f.hint) box.append(make("small", "", f.hint));
  const send = async () => {
    let bitmap; try { bitmap = await createImageBitmap(file); } catch { throw wrong("Dieses Bild lässt sich nicht öffnen. Nimm ein JPG, PNG oder WebP.", input); }
    const k = Math.min(1, 640 / Math.max(bitmap.width, bitmap.height)), c = make("canvas"); c.width = Math.round(bitmap.width * k); c.height = Math.round(bitmap.height * k);
    const g = c.getContext("2d"); g.fillStyle = "#1a1040"; g.fillRect(0, 0, c.width, c.height); g.drawImage(bitmap, 0, 0, c.width, c.height);
    return (await ask("picture", { data: c.toDataURL("image/jpeg", .86).split(",")[1] })).url;
  };
  return { el: box, input, read: () => file ? { send } : value };
}

// ---- What people paste ----
const asLink = (t) => { if (/^[^\s@/:]+@[^\s@/]+\.\w+$/.test(t)) return "mailto:" + t; if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(t)) t = "https://" + t; t = t.replace(/^http:/, "https:"); return /^(https:\/\/[^\s<>"'\\]+\.[^\s<>"'\\]+|mailto:[^\s<>"'\\]+@[^\s<>"'\\]+)$/.test(t) ? t : ""; };
const asWatch = (t) => { const id = linkId(t); return id ? "https://www.youtube.com/watch?v=" + id : ""; };
const asTrack = (t) => { const id = spotifyId(t); return id ? "https://open.spotify.com/track/" + id : ""; };
const asVideoLink = (t) => { const s = t.match(/youtube\.com\/shorts\/([\w-]{11})(?![\w-])/); return s ? "https://www.youtube.com/shorts/" + s[1] : asWatch(t) || asLink(t); };
const LINKTEXT = "Das ist kein vollständiger Link. Er beginnt mit https://.";

// ---- The cards. original(): what the files say, value(): what is shown, both as the form has them. keep(): what is saved ----
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const sorted = (x) => Array.isArray(x) ? x.map(sorted) : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().filter((k) => x[k] !== undefined && x[k] !== "").map((k) => [k, sorted(x[k])])) : x;
const only = (x, names) => Object.fromEntries(names.map((n) => [n, x?.[n] ?? ""]));

const version = (key, dept, name, was, page) => ({
  key, dept, title: `Nächste ${name}-Version`, see: page + "#next",
  hint: "Die Ankündigung mit „Coming soon“. Sie verschwindet von selbst, sobald die Version draußen ist.",
  original: () => was() ? { ...only(was(), ["title", "text", "cta"]), features: (was().features || []).map(([title, text]) => ({ title, text })) } : { features: [] },
  fields: [
    { name: "off", type: "yes", label: "Ankündigung zeigen" },
    { name: "title", label: dept === "vitrea" ? "Versionsnummer" : "Name", max: 30, needed: true, example: dept === "vitrea" ? "1.7" : "Next version", hint: dept === "vitrea" ? "Genau wie später auf GitHub, sonst bleibt die Ankündigung stehen." : "" },
    ...(dept === "vitrea" ? [{ name: "cta", label: "Text auf dem Knopf", max: 40, example: "Watch the trailer" }] : []),
    { name: "text", type: "area", label: "Kurz gesagt", max: 300 },
    { name: "features", type: "list", label: "Was neu ist", add: "Punkt hinzufügen", most: 12, moves: true, title: (v) => [make("b", "", v.title || "Neuer Punkt")], fields: [{ name: "title", label: "Titel", max: 80, needed: true }, { name: "text", type: "area", label: "Ein Satz dazu", max: 300 }] },
  ],
  keep: (v) => dept === "vaultify" ? { ...v, after: newest("vaultify") } : v,
  state: () => dept === "vitrea" ? (vitreaSoon() ? "Gerade zu sehen." : NEXT_VITREA ? `Gerade nicht zu sehen, denn Vitrea ${NEXT_VITREA.title} ist schon draußen.` : "Gerade nicht zu sehen.")
    : vaultifySoon() ? "Gerade zu sehen." : NEXT_VAULTIFY ? "Gerade nicht zu sehen, denn es gibt schon eine neuere Version. Speichern kündigt die nächste an." : "Gerade nicht zu sehen.",
});
const newest = (kind) => EVERY[kind][0]?.title || "";

const TEXTS = { slogan: ["Satz unter dem Namen", 160], home: ["Text auf der Startseite", 400], next: ["Hinweis bei der nächsten Version", 160], status: ["Stand", 60], detail: ["Stand, zweite Zeile", 120] };
const texts = (dept, page, list) => ({
  key: dept + ".texts", dept, title: "Kurze Texte", see: page,
  original: () => only(pageTexts[dept], list), diff: true,
  fields: list.map((n) => ({ name: n, label: TEXTS[n][0], max: TEXTS[n][1], type: n === "home" ? "area" : "text", wide: true, needed: true })),
});

const historyCard = (dept) => {
  const auto = dept === "vitrea" || dept === "vaultify", video = dept === "youtube", all = ["title", "date", "note", "status", "text", "hidden"];
  const plain = (v) => ({ key: v.key, ...only(v, all), hidden: v.hidden || undefined });
  return {
    key: "history." + dept, dept, title: video ? "Videos in der History" : "Versionen in der History", see: "history.html#" + dept,
    hint: auto ? "Neue Versionen kommen von selbst von GitHub dazu." : video ? "Neue lange Videos kommen von selbst dazu. Shorts trägst du hier ein." : "Hier trägst du ein, wie weit die App ist.",
    original: () => ({ entries: EVERY[dept].map(plain) }),
    value: () => { const mine = saved["history." + dept] || {}; return { entries: [...(mine.added || []).map((v) => ({ ...v, own: true })), ...EVERY[dept].map((v) => ({ ...plain(v), ...mine.changed?.find((c) => c.key === v.key) }))] }; },
    fields: [{ name: "entries", type: "list", own: true, most: 400, add: auto ? "" : video ? "Short oder Video hinzufügen" : "Eintrag hinzufügen", fresh: () => ({ own: true, key: "own-" + crypto.randomUUID().slice(0, 8), date: new Date().toLocaleDateString("sv-SE") }),
      title: (v) => [make("b", "", v.title || "Neuer Eintrag"), make("small", "", [v.date ? new Date(v.date + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "short", year: "numeric" }) : v.status, v.hidden && "versteckt"].filter(Boolean).join(" · "))],
      fields: (v) => [
        { name: "hidden", type: "yes", label: "Auf der Seite zeigen" },
        { name: "title", label: "Titel", max: 150, needed: true, locked: auto },
        { name: "date", label: "Datum", type: "date", hint: dept === "ipad" ? "Leer, solange es noch in Arbeit ist." : "" },
        ...(dept === "ipad" ? [{ name: "status", label: "Stand ohne Datum", max: 40, example: "In progress" }] : []),
        { name: "note", label: "Zusatz", max: 80, example: video ? "Short, 47 seconds" : auto ? "Windows, Mac and Linux" : "" },
        ...(v.own ? [{ name: "url", label: "Link", wide: true, fix: video ? asVideoLink : asLink, wrong: LINKTEXT }] : []),
        { name: "text", type: "area", label: "Kurzer Text", max: 400 },
      ] }],
    keep: ({ entries }) => {
      const changed = entries.filter((v) => !v.own).flatMap((v) => {
        const was = plain(EVERY[dept].find((x) => x.key === v.key)), diff = Object.fromEntries(all.filter((n) => (v[n] || "") !== (was[n] || "")).map((n) => [n, v[n]]).filter(([, x]) => x !== undefined));
        return Object.keys(diff).length ? [{ key: v.key, ...diff }] : [];
      });
      const added = entries.filter((v) => v.own).map(({ own, ...v }) => v);
      return changed.length || added.length ? { changed, added } : null;
    },
  };
};

const songFields = [
  { name: "spotify", label: "Link von Spotify", wide: true, needed: true, fix: asTrack, wrong: "Das ist kein Link zu einem Song. In Spotify: Teilen, Songlink kopieren.", hint: "Titel und Cover kommen von selbst.", changed: async (input, link) => {
    const id = spotifyId(asTrack(link.value.trim())); if (!id) return;
    try { const { title } = await ask("song", { id }); if (!title || input("title").value === title) return; input("title").value = title; input("artist").value = input("length").value = ""; input("title").dispatchEvent(new Event("input", { bubbles: true })); }
    catch (e) { if (e.code === "sign-in") signIn(e.code); }
  } },
  { name: "title", label: "Titel", max: 120, needed: true }, { name: "artist", label: "Von", max: 160, needed: true }, { name: "length", label: "Länge", max: 10, example: "3:12" },
];

const CARDS = [
  { key: "about", dept: "home", title: "Satz unter deinem Namen", see: "index.html", hint: "Ein Satz ganz oben auf der Startseite. Leer steht dort nichts.", original: () => ({ line: ORIGINAL.about.line }), fields: [{ name: "line", label: "Satz", max: 160, wide: true }] },
  { key: "links", dept: "home", title: "Deine Links", see: "index.html", hint: "Oben auf der Startseite und unten auf jeder Seite, in dieser Reihenfolge. Der erste steht mit Namen da.",
    original: () => ({ links: ORIGINAL.links.map((l) => only(l, ["name", "url", "info"])) }), value: () => ({ links: saved.links || ORIGINAL.links }), keep: (v) => v.links,
    fields: [{ name: "links", type: "list", add: "Link hinzufügen", most: 12, moves: true, title: (v) => [make("b", "", v.name || "Neuer Link"), make("small", "", v.info)], fields: [{ name: "name", label: "Wo", max: 30, needed: true, options: "channels" }, { name: "info", label: "Dein Name dort", max: 60, example: "@name" }, { name: "url", label: "Link", wide: true, needed: true, fix: asLink, wrong: LINKTEXT }] }] },
  { key: "footer", dept: "home", title: "Kontakt ganz unten", see: "index.html#end", hint: "Eine E-Mail-Adresse oder ein Link. Alle Besucher können das sehen. Leer steht dort nichts.", original: () => ({ contact: ORIGINAL.footer.contact }), fields: [{ name: "contact", label: "Kontakt", wide: true, fix: asLink, wrong: "Das ist weder ein Link noch eine E-Mail-Adresse." }] },
  { key: "nextVideo", dept: "youtube", title: "Nächstes Video", see: "index.html#upcoming", hint: "Die Ankündigung auf der Startseite und in der History. Mit Link und Uhrzeit rückt das Video zum Start von selbst nach oben.",
    original: () => { const v = ORIGINAL.video; return v && !premiered(v) ? { ...only(v, ["title", "date", "url", "text"]), time: clock(v.start) } : { off: true }; },
    value: () => { const v = saved.nextVideo; return v && { ...v, time: clock(v.start) }; },
    fields: [{ name: "off", type: "yes", label: "Ankündigung zeigen" }, { name: "title", label: "Titel", max: 150, wide: true, hint: "Leer steht dort „Coming soon“." }, { name: "url", label: "Link zum Video", wide: true, fix: asWatch, wrong: "Das ist kein Link zu einem langen YouTube-Video.", hint: "Damit kommt auch das Vorschaubild." }, { name: "date", label: "Datum", type: "date" }, { name: "time", label: "Uhrzeit (deutsche Zeit)", type: "time" }, { name: "text", type: "area", label: "Kurzer Text", max: 300 }],
    keep: ({ time, ...v }) => { if (time && !v.date) throw wrong("Zur Uhrzeit fehlt noch das Datum."); return { ...v, ...(time && { start: german(v.date, time) }) }; },
    state: () => { const v = saved.nextVideo || ORIGINAL.video; return NEXT_VIDEO ? "Gerade angekündigt." : v && !v.off && premiered(v) ? "Das Video ist draußen und steht jetzt bei den anderen." : "Gerade ist kein Video angekündigt."; } },
  historyCard("youtube"),
  version("nextVitrea", "vitrea", "Vitrea", () => ORIGINAL.vitrea, "vitrea.html"),
  texts("vitrea", "vitrea.html", ["slogan", "home", "next"]),
  { key: "trailer", dept: "vitrea", title: "Großer Trailer", see: "vitrea.html#trailer", hint: "Welcher Trailer auf der Vitrea-Seite zuerst zu sehen ist.", original: () => ({ first: "" }), fields: [{ name: "first", label: "Trailer", type: "select", options: [["", "Automatisch (der neueste)"], ...TRAILERS.filter((t) => t.file).map((t) => [t.id, t.title])] }] },
  historyCard("vitrea"),
  version("nextVaultify", "vaultify", "Vaultify", () => ORIGINAL.vaultify, "vaultify.html"),
  texts("vaultify", "vaultify.html", ["slogan", "home"]),
  { key: "songs", dept: "vaultify", title: "Songs in der Playlist", see: "vaultify.html#playlist", hint: "Vier Songs und dein Remix in der Mitte.",
    original: () => ({ list: ORIGINAL.songs.list.map((s) => only(s, ["spotify", "title", "artist", "length"])), remix: { ...only(ORIGINAL.songs.remix, ["title", "artist"]), link: ORIGINAL.songs.remix.spotify || ORIGINAL.songs.remix.link || "" } }),
    fields: () => [{ name: "list", type: "list", fixed: true, moves: true, title: (v) => [make("b", "", v.title), make("small", "", v.artist)], fields: songFields },
      { name: "remix", type: "group", label: "Dein Remix", fields: [{ name: "title", label: "Titel", max: 120, needed: true }, { name: "artist", label: "Von", max: 160, needed: true }, { name: "link", label: "Link", wide: true, fix: (t) => asTrack(t) || asLink(t), wrong: LINKTEXT, hint: "Wenn du ihn irgendwo veröffentlicht hast, zum Beispiel auf SoundCloud. Sonst leer." }, { name: "cover", type: "picture", label: "Cover", now: REMIX?.cover, hint: "Quadratisch passt am besten." }] }],
    keep: async (v) => ({ ...v, remix: { ...v.remix, cover: v.remix.cover?.send ? await v.remix.cover.send() : v.remix.cover } }) },
  historyCard("vaultify"),
  texts("ipad", "vaultify-ipad.html", ["status", "detail", "slogan", "home"]),
  historyCard("ipad"),
];
// Always German time, wherever the browser is
function clock(start) { return start ? new Date(start).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }) : ""; }
function german(date, time) { const utc = new Date(`${date}T${time}Z`), there = new Date(utc.toLocaleString("sv-SE", { timeZone: "Europe/Berlin" }).replace(" ", "T") + "Z"); return new Date(2 * utc - there).toISOString(); }

// ---- One card ----
const dirty = new Set();
function drawCard(c, message) {
  const el = make("form", "panel card"), head = make("header"), note = make("p", "facts"), end = make("div", "does"), save = make("button", "main", "Speichern"), back = make("button", "", "Zurück zum Original"), see = make("a", "", "Ansehen");
  const original = c.original(), value = (c.value ? c.value() : saved[c.key]) || original, changed = c.key in saved;
  const form = group(typeof c.fields === "function" ? c.fields() : c.fields, c.diff ? { ...original, ...value } : value);
  el.noValidate = true; el.id = "card-" + c.key.replace(".", "-"); note.setAttribute("role", "status"); note.textContent = message || "";
  head.append(make("h3", "", c.title)); if (changed) head.append(make("span", "mine", "Von dir geändert"));
  el.append(head, ...[c.hint, c.state?.()].filter(Boolean).map((t) => make("p", "facts", t)), form.el);
  see.href = c.see; see.target = "_blank"; see.rel = "noopener"; back.type = "button"; back.hidden = !changed; save.disabled = true;
  end.append(save, see, back); el.append(note, end); dirty.delete(c.key);
  el.addEventListener("input", () => { dirty.add(c.key); save.disabled = false; note.textContent = ""; });
  const send = async (make) => {
    save.disabled = back.disabled = true; note.textContent = "Wird gespeichert …";
    try {
      const value = await make(); await ask("edit", { key: c.key, value }); if (value === null) delete saved[c.key]; else saved[c.key] = value;
      applyEdits(saved); if (lastVideos) mergeVideos(lastVideos); if (c.dept === "youtube") loadSlots();
      const fresh = drawCard(c, value === null ? "Gespeichert. Es gilt wieder das Original." : "Gespeichert. Auf der Seite ist es sofort zu sehen."); el.replaceWith(fresh); fresh.querySelector("h3").focus({ preventScroll: true });
    } catch (e) {
      save.disabled = back.disabled = false;
      if (e.code === "sign-in") return signIn(e.code);
      note.textContent = e.at || !e.code && e.message && !(e instanceof TypeError) && !/^\d+$/.test(e.message) ? e.message : e.code === "invalid" ? "Etwas davon passt nicht. Prüfe die Links und kürze lange Texte." : "Das konnte nicht gespeichert werden. Versuch es gleich noch einmal.";
      e.at?.focus();
    }
  };
  el.addEventListener("submit", (e) => { e.preventDefault(); if (save.disabled) return; send(async () => {
    let v = form.read(); if (c.diff) v = Object.fromEntries(Object.entries(v).filter(([n, x]) => x !== original[n]));
    if (c.key.startsWith("history.")) return c.keep(v);
    if (c.diff ? !Object.keys(v).length : same(v, original)) return null;
    return c.keep ? c.keep(v) : v;
  }); });
  let sure = false; back.addEventListener("click", () => { if (!sure) { sure = true; back.textContent = "Deine Änderung verwerfen?"; setTimeout(() => { sure = false; back.textContent = "Zurück zum Original"; }, 4000); return; } send(async () => null); });
  el.querySelector("h3").tabIndex = -1; return el;
}

// ---- The page around them ----
function showDepartment() {
  document.querySelectorAll("[data-dept]").forEach((e) => { if (e.tagName === "BUTTON") e.setAttribute("aria-pressed", String(e.dataset.dept === department)); else e.hidden = e.dataset.dept !== department; });
}
function showView() {
  $("reportsview").hidden = editing; $("siteview").hidden = !editing;
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.view === "site") === editing)));
  history.replaceState(null, "", editing ? "#website" : location.pathname);
}
async function loadEditor() {
  if (dirty.size) return loadSlots(); // never throw away what is not saved yet
  $("editnote").textContent = "Wird geladen …";
  try {
    const page = async (p) => new DOMParser().parseFromString(await (await fetch(p)).text(), "text/html");
    const [answer, videos, ...pages] = await Promise.all([ask("edits"), ask("videos").catch(() => null), ...["vitrea.html", "vaultify.html", "vaultify-ipad.html", "index.html"].map(page)]);
    pageTexts = {}; for (const p of pages) for (const e of p.querySelectorAll("[data-text]")) { const [dept, name] = e.dataset.text.split("."); (pageTexts[dept] ??= {})[name] ??= e.textContent.trim(); }
    saved = answer.edits; lastVideos = videos; applyEdits(saved); if (videos) mergeVideos(videos);
    await Promise.race([Promise.all(Object.keys(REPO).map((kind) => addReleases(kind, () => {}))), new Promise((ok) => setTimeout(ok, 4000))]);
    for (const kind in HISTORY) EVERY[kind] = HISTORY[kind].filter((v) => !v.key.startsWith("own-")).map((v) => ({ ...v, hidden: undefined, ...v.before }));
    for (const [dept] of DEPARTMENTS) document.querySelector(`.cards[data-dept=${dept}]`).replaceChildren(...CARDS.filter((c) => c.dept === dept).map((c) => drawCard(c)));
    $("editnote").textContent = "";
    if (videos) drawSlots(videos); else loadSlots();
  } catch (e) { if (e.code === "sign-in") return signIn(e.code); console.error(e); $("editnote").textContent = "Der Bereich konnte nicht geladen werden. Lade einmal neu."; }
}
{
  const list = make("datalist"); list.id = "channels"; list.append(...CHANNELS.map((c) => new Option(c))); document.body.append(list);
  $("departments").append(...DEPARTMENTS.map(([id, name]) => { const b = make("button", "", name); b.type = "button"; b.dataset.dept = id; b.addEventListener("click", () => { department = id; showDepartment(); }); return b; }));
  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => { editing = b.dataset.view === "site"; showView(); }));
  addEventListener("beforeunload", (e) => { if (dirty.size) e.preventDefault(); });
  editing = location.hash === "#website"; showDepartment(); showView();
}
