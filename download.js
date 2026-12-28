// Downloads for every app in products.json: the right file for the visitor's system and all earlier versions.
// <a data-download="vitrea">      a button that points to the right download
// <div data-downloads="vitrea">   system selector, recommended download and version history
// The releases come from releases.json (see tools/sync-releases.mjs) and are checked against GitHub once more.
(async () => {
  const buttons = [...document.querySelectorAll("[data-download]")], panels = [...document.querySelectorAll("[data-downloads]")];
  if (!buttons.length && !panels.length) return;
  const json = async (url) => { const a = await fetch(url, { cache: "no-cache" }); if (!a.ok) throw new Error(a.status); return a.json(); };
  let products, stored;
  try { [products, stored] = await Promise.all([json("products.json"), json("releases.json")]); } catch { return; } // the links in the page stay

  const store = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  const found = Releases.detect(navigator);
  let picked = store.get("platform");
  // An app for one system only, such as an iPad app, shows that one to everybody
  const system = (product) => Object.keys(product.platforms).length === 1 ? Object.keys(product.platforms)[0] : [picked, found].find((s) => s && product.platforms[s]) || "";
  const size = (bytes) => bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${Math.round(bytes / 1048576)} MB`;
  const forName = (s) => s === "mac" ? "Mac" : Releases.NAMES[s];
  const link = (className, text, href) => { const a = make("a", className, text); a.href = href; return a; };
  const badge = (test) => make("span", test ? "badge test" : "badge", test ? "Test version" : "Stable");

  function drawButton(el) {
    const id = el.dataset.download, product = products[id];
    if (!product) return;
    const s = system(product), best = s && Releases.recommend(Releases.versions(stored[id] || []), s);
    if (best) { el.href = best.files[0].url; el.textContent = `Download ${best.test ? "test version " : ""}for ${forName(s)}`; }
    else { el.href = (location.pathname.endsWith(product.page) ? "" : product.page) + "#download"; el.textContent = "Choose your download"; }
  }

  function fileRow(file) {
    const li = make("li"), text = make("span"), a = link("button small", "Download", file.url);
    text.append(make("b", "", file.label), make("small", "", `${file.name} · ${size(file.size)}`));
    a.setAttribute("aria-label", `Download ${file.label}, ${size(file.size)}`);
    li.append(text, a); return li;
  }

  function recommended(product, all, s) {
    const card = make("div", "get"), main = make("div"), p = product.platforms[s];
    if (!s) {
      main.append(make("h3", "", found === "ipad" ? `There is no iPad version of ${product.name}` : found === "phone" ? `${product.name} is made for computers` : "Pick your system"));
      main.append(make("p", "", found === "ipad" || found === "phone" ? "Choose your computer’s system above, or send this page to it." : "Choose it above and the right download appears here."));
      const send = make("button", "button send mobile", "Send link to my PC"); send.type = "button"; send.dataset.send = product.page; main.append(send);
      card.append(main); return card;
    }
    const best = Releases.recommend(all, s), title = make("h3", "", `${product.name}${best ? " " + best.title : ""}${product.name.includes(Releases.NAMES[s].replace("OS", "")) ? "" : " for " + forName(s)}`);
    if (best) title.append(" ", p.experimental ? make("span", "badge test", "Experimental") : badge(best.test));
    main.append(title, make("p", "needs", p.requires || ""));
    const actions = make("div", "actions"), only = s === "ipad" ? "" : " desktop"; // an iPad counts as handheld
    if (best) {
      const [first, ...others] = best.files;
      actions.append(link("button" + only, `Download for ${forName(s)}`, first.url));
      others.forEach((f) => actions.append(link("textlink" + only, `${f.label.split(",")[0]}, ${size(f.size)}`, f.url)));
      main.append(actions, make("p", "meta", `${first.label} · ${size(first.size)} · ${formatDate(best.date)}`));
      if (best.test) main.append(make("p", "note", `There is no stable version for ${forName(s)} yet. This one is for trying out.`));
      if (best.newer) main.append(make("p", "note", `Version ${best.newer} is not available for ${forName(s)} yet.`));
    } else if (p.link) actions.append(link("button", p.link.label, p.link.url)), main.append(actions);
    else main.append(make("p", "note", product.statusNote || `There is no download for ${forName(s)} yet.`));
    const send = make("button", "button send mobile", "Send link to my PC"); send.type = "button"; send.dataset.send = product.page; if (!p.link && (best || s !== "ipad")) actions.append(send); // nothing to send before there is an iPad release
    card.append(main);
    if (p.install?.length) {
      const how = make("div", "how"), ol = make("ol"); ol.append(...p.install.map((t) => make("li", "", t)));
      how.append(make("h4", "", !best && !p.link && product.statusNote ? "How you will install it" : "How to install"), ol); card.append(how);
    }
    return card;
  }

  function release(product, v, s, latest, open) {
    const d = make("details", latest ? "release current" : "release"); d.id = "v" + v.title; d.open = open;
    const sum = make("summary"), head = make("span", "head"), systems = make("span", "chips");
    const have = Releases.ORDER.filter((x) => v.platforms[x]), count = have.reduce((n, x) => n + v.platforms[x].files.length, 0);
    head.append(make("b", "", "Version " + v.title)); if (latest) head.append(make("span", "badge new", "Latest"));
    head.append(badge(v.test));
    have.forEach((x) => systems.append(make("span", x === s ? "chip mine" : "chip", Releases.NAMES[x] + (v.platforms[x].test ? " (test)" : ""))));
    sum.append(head, make("small", "", `${formatDate(v.date)} · ${count ? count + (count > 1 ? " downloads" : " download") : "no longer available"}`), make("span", "teaser", v.notes[0] || ""), systems);
    const body = make("div", "body"), news = make("div"), files = make("div");
    const ul = make("ul", "news"); ul.append(...v.notes.map((n) => make("li", "", n)));
    news.append(make("h4", "", "What’s new"), ul);
    if (v.url) news.append(link("textlink", "Full release notes on GitHub", v.url));
    if (s && !v.platforms[s]) files.append(make("p", "note", `There is no ${forName(s)} download for this version.`));
    [...have].sort((a, b) => (b === s) - (a === s)).forEach((x) => {
      const list = make("ul", "files"); list.append(...v.platforms[x].files.map(fileRow));
      const h = make("h4", "", Releases.NAMES[x]); if (v.platforms[x].test) h.append(" ", badge(true));
      files.append(h, list);
    });
    body.append(files, news); d.append(sum, body); return d;
  }

  function drawPanel(box) {
    const id = box.dataset.downloads, product = products[id];
    if (!product) return;
    const all = Releases.versions(stored[id] || []), s = system(product);
    const open = new Set([...box.querySelectorAll(".release[open]")].map((d) => d.id));
    const focus = box.contains(document.activeElement) && document.activeElement.dataset.system;
    const pick = make("div", "systems"); pick.setAttribute("role", "group"); pick.setAttribute("aria-label", "Your system");
    Releases.ORDER.filter((x) => product.platforms[x]).forEach((x) => {
      const b = make("button", "", Releases.NAMES[x]); b.type = "button"; b.dataset.system = x; b.setAttribute("aria-pressed", x === s);
      if (x === found) b.append(make("small", "", "yours"));
      b.addEventListener("click", () => { picked = x; store.set("platform", x); draw(); });
      pick.append(b);
    });
    const why = make("p", "why", !s ? "" : Object.keys(product.platforms).length === 1 ? `${product.name} is made for ${Releases.NAMES[s]} only.` : s === found ? `We picked ${Releases.NAMES[s]} because you are using it.` : `Showing downloads for ${Releases.NAMES[s]}.`);
    why.setAttribute("role", "status");
    box.replaceChildren(pick, why, recommended(product, all, s));
    if (all.length) {
      const latest = all.find((v) => !v.test), list = make("div", "releases");
      list.append(...all.map((v) => release(product, v, s, v === latest, open.has("v" + v.title))));
      box.append(make("h3", "history-title", "All versions"), list);
    }
    if (focus) box.querySelector(`[data-system=${focus}]`)?.focus();
  }

  const draw = () => { buttons.forEach(drawButton); panels.forEach(drawPanel); };
  draw();

  // A link to one version, for example vitrea.html#v1.3
  function jump() {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.tagName === "DETAILS") target.open = true;
    target.scrollIntoView({ block: "start" });
  }
  if (location.hash === "#download" || /^#v\d/.test(location.hash)) jump();
  addEventListener("hashchange", () => { if (/^#v\d/.test(location.hash)) jump(); });

  // A release that is newer than releases.json shows up right away. GitHub limits these questions, so they are kept for ten minutes
  const ids = new Set([...buttons.map((b) => b.dataset.download), ...panels.map((p) => p.dataset.downloads)]);
  let changed = false;
  for (const id of ids) {
    const product = products[id];
    if (!product?.repo) continue;
    try {
      let kept = JSON.parse(store.get("releases-" + id) || "null");
      if (!kept || Date.now() - kept.at > 600000) {
        const fresh = Releases.parse(product, await json(`https://api.github.com/repos/${product.repo}/releases?per_page=100`));
        kept = { at: Date.now(), list: fresh }; store.set("releases-" + id, JSON.stringify(kept));
      }
      if (!kept.list.length) continue;
      const merged = Releases.merge(stored[id] || [], kept.list);
      if (JSON.stringify(merged) !== JSON.stringify(stored[id])) { stored[id] = merged; changed = true; }
    } catch {}
  }
  if (changed) draw();
})();
