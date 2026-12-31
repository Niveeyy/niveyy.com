// Issues and feature requests on the Vitrea and Vaultify pages, feedback for the videos on the home page.
// A section asks for it with data-report="vitrea", "vaultify" or "youtube". The colours come from report.css.
// An app can open the form filled in: vaultify.html?version=1.1&system=Windows#report, or with ?type=feature for a feature request
{
  const root = document.querySelector("[data-report]"), kind = root.dataset.report, video = kind === "youtube", asked = new URLSearchParams(location.search);
  const app = root.querySelector("h2 + p").textContent.match(/Vitrea|Vaultify/)?.[0];
  const WORDS = {
    issue: { title: "Something doesn’t work?", lead: `Tell me what went wrong in ${app}. It goes straight to me, you don’t need an account.`, text: "What happened?", hint: "What did you do, what did you expect, and what happened instead?", send: "Send report", thanks: "Thank you! Your report has arrived." },
    feature: { title: "Something missing?", lead: `Tell me what you would like to have in ${app}. It goes straight to me, you don’t need an account.`, text: "What would you like to have?", hint: "What should it do, and what would you use it for?", send: "Send request", thanks: "Thank you! Your request has arrived." },
  };
  let type = video ? "" : asked.get("type") === "feature" ? "feature" : "issue";
  let words = video
    ? { text: "What do you want to tell me?", hint: "What was good, what was not, what should I make a video about?", send: "Send feedback", thanks: "Thank you! I read everything." }
    : WORDS[type];

  const field = (label, control, note) => { const l = make("label", "field"), s = make("span", "", label); if (note) s.append(make("small", "", note)); l.append(s, control); return l; };
  const select = (name, options) => { const s = make("select"); s.name = name; s.append(...options.map((o) => new Option(o, o))); return s; };
  const input = (name, max) => { const i = make("input"); i.name = name; i.maxLength = max; i.autocomplete = "off"; return i; };

  const form = make("form", "report"); form.noValidate = true;
  const text = make("textarea"); text.name = "text"; text.rows = 6; text.maxLength = 4000; text.placeholder = words.hint;
  const contact = input("contact", 120), row = make("div", "pair");
  let about, version, system;
  if (video) {
    about = select("about", []);
    const fill = () => { const old = about.value; about.replaceChildren(...[...HISTORY.youtube.filter((v) => v.url).map((v) => v.title), "The channel", "An idea for a video"].map((o) => new Option(o, o))); if (old) about.value = old; };
    fill(); window.fillFeedback = fill; form.append(field("What is it about?", about));
  } else {
    version = select("version", []); system = select("system", ["Windows", "Mac", "Linux"].concat(kind === "vaultify" ? ["iPad"] : []));
    let touched = false; version.addEventListener("change", () => { touched = true; });
    const fill = () => { // the newest version, unless somebody picked one or the link names one
      const old = (touched && version.value) || (asked.get("version") || "").slice(0, 30), list = [...new Set(HISTORY[kind].map((v) => v.title))];
      if (old && !list.includes(old) && old !== "I don’t know") list.unshift(old);
      version.replaceChildren(...[...list, "I don’t know"].map((o) => new Option(o, o))); if (old) version.value = old;
    };
    fill(); addReleases(kind, fill);
    const agent = navigator.userAgent, wish = asked.get("system") || (/iPad/.test(agent) ? "iPad" : /Mac/.test(agent) ? "Mac" : /Linux/.test(agent) && !/Android/.test(agent) ? "Linux" : "Windows");
    system.value = [...system.options].find((o) => o.value.toLowerCase() === wish.toLowerCase())?.value || "Windows";
    row.append(field("Version", version), field("System", system)); form.append(row);
  }
  const send = make("button", "button", words.send), note = make("p", "note"), end = make("div", "actions");
  const say = (t) => { note.textContent = t; };
  send.type = "submit"; note.setAttribute("role", "alert");
  end.append(send, make("small", "", "Only I can read this. Please leave out passwords and other private things."));
  const main = field(words.text, text);
  if (!video) {
    // The switch at the top. What is already written stays. Version and system only matter for an issue
    const kinds = make("fieldset", "kinds"), turn = (to) => {
      type = to; words = WORDS[to]; row.hidden = to !== "issue"; say("");
      root.querySelector("h2").textContent = words.title; root.querySelector("h2 + p").textContent = words.lead;
      main.firstChild.textContent = words.text; text.placeholder = words.hint; send.textContent = words.send;
    };
    kinds.append(make("legend", "", "What is it?"), ...[["issue", "Issue"], ["feature", "Feature request"]].map(([value, name]) => {
      const l = make("label"), i = make("input"); i.type = "radio"; i.name = "type"; i.value = value; i.checked = value === type;
      i.addEventListener("change", () => turn(value)); l.append(i, make("span", "", name)); return l;
    }));
    form.prepend(kinds); turn(type);
  }
  form.append(main, field("Your contact", contact, "Optional, if you want an answer: email or Discord"), note, end);
  root.append(form);

  // Opened from an app: stay at the form while the page above it is still filling up, until somebody scrolls or types
  if (location.hash === "#" + root.id && "ResizeObserver" in window) {
    const go = () => root.scrollIntoView({ behavior: "instant" }), hold = new ResizeObserver(go), stop = () => hold.disconnect();
    go(); hold.observe(document.querySelector("main")); setTimeout(stop, 6000);
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach((e) => addEventListener(e, stop, { once: true, passive: true }));
  }

  // The same number for every try, so that a report never arrives twice
  const fresh = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
  let id = fresh();
  text.addEventListener("input", () => { say(""); text.removeAttribute("aria-invalid"); });
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); if (send.disabled) return;
    if (text.value.trim().length < 10) { say("Please write at least one short sentence."); text.setAttribute("aria-invalid", "true"); text.focus(); return; }
    send.disabled = true; form.querySelectorAll("[name=type]").forEach((i) => { i.disabled = true; }); send.textContent = "Sending…"; say("");
    let error = "";
    try {
      const a = await fetch("/api/report", { method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(15000),
        body: JSON.stringify({ id, app: kind, kind: type || undefined, text: text.value, contact: contact.value, about: about?.value, version: type === "issue" ? version.value : undefined, system: type === "issue" ? system.value : undefined, language: navigator.language.slice(0, 10) }) });
      if (!a.ok) error = a.status === 429 ? "That was a lot for one day. Please try again tomorrow." : "It could not be sent. Your text is still here, please try again in a moment.";
    } catch { error = "It could not be sent. Your text is still here, please check your connection and try again."; }
    send.disabled = false; form.querySelectorAll("[name=type]").forEach((i) => { i.disabled = false; }); send.textContent = words.send;
    if (error) return say(error);
    const done = make("div", "sent"), again = make("button", "textlink send", "Write another one"); again.type = "button"; done.tabIndex = -1; done.setAttribute("role", "status");
    done.append(make("p", "", words.thanks), again); form.hidden = true; root.append(done); done.focus({ preventScroll: true });
    again.addEventListener("click", () => { done.remove(); form.hidden = false; text.value = ""; id = fresh(); text.focus(); });
  });
}
