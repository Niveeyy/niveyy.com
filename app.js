// app.html?id=... : the page of an app that has no page of its own, filled from products.json
(async () => {
  const id = new URLSearchParams(location.search).get("id");
  let product;
  try { const all = await (await fetch("products.json", { cache: "no-cache" })).json(); if (Object.hasOwn(all, id)) product = all[id]; } catch {}
  if (!product) {
    $("name").textContent = "App not found"; $("download").hidden = true;
    const home = make("a", "textlink", "Back to the home page"); home.href = "index.html"; $("long").append(home); return;
  }
  if (product.page && product.page !== `app.html?id=${id}`) { location.replace(product.page); return; }
  document.title = `${product.name} · Nivéyy`;
  $("name").textContent = product.name; $("short").textContent = product.status === "in-progress" ? "In progress. " + product.short : product.short;
  $("long").textContent = product.long || "";
  if (product.icon) { $("icon").src = product.icon; $("icon").hidden = false; }
  if (product.hero) { $("hero").src = product.hero; $("hero").alt = product.name; $("hero").hidden = false; }
  const shots = (product.screenshots || []).filter((s) => s.src !== product.hero);
  $("shots").append(...shots.map((s) => { const f = make("figure"), i = make("img"); i.src = s.src; i.alt = s.alt || ""; i.loading = "lazy"; f.append(i); return f; }));
  $("more").hidden = !shots.length;
  document.querySelector("[data-downloads]").dataset.downloads = id;
  const s = document.createElement("script"); s.src = "download.js?v=2dbaf47"; document.body.append(s);
})();
