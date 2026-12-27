// Reads the releases of every app in products.json and writes releases.json.
//   node tools/sync-releases.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";

const root = new URL("../", import.meta.url);
const Releases = createRequire(import.meta.url)("../release-core.js");
const read = (name) => JSON.parse(readFileSync(new URL(name, root), "utf8"));
const target = new URL("releases.json", root);
const products = read("products.json"), known = existsSync(target) ? read("releases.json") : {};
const headers = { Accept: "application/vnd.github+json", "User-Agent": "release-sync" };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

const out = {}; let failed = false;
for (const [id, product] of Object.entries(products)) {
  out[id] = known[id] || [];
  if (!product.repo) continue;
  try {
    const list = [];
    for (let page = 1; ; page++) {
      const answer = await fetch(`https://api.github.com/repos/${product.repo}/releases?per_page=100&page=${page}`, { headers });
      if (!answer.ok) throw new Error(`GitHub answered ${answer.status}`);
      const part = await answer.json();
      list.push(...part);
      if (part.length < 100) break;
    }
    const fresh = Releases.parse(product, list);
    // An empty answer for an app that had releases is treated as a fault, not as "everything is gone"
    if (!fresh.length && out[id].length) throw new Error("no releases found, keeping the old ones");
    out[id] = Releases.merge(out[id], fresh);
    console.log(`${id}: ${out[id].length} releases`);
  } catch (e) { failed = true; console.error(`${id}: ${e.message}`); }
}
writeFileSync(target, JSON.stringify(out, null, 1) + "\n");
process.exitCode = failed ? 1 : 0;
