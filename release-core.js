// Release logic shared by the website and tools/sync-releases.mjs
const Releases = (() => {
  const ORDER = ["windows", "mac", "linux", "ipad"];
  const NAMES = { windows: "Windows", mac: "macOS", linux: "Linux", ipad: "iPadOS" };
  const compare = (a, b) => { const x = a.split("."), y = b.split("."); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (+x[i] || 0) - (+y[i] || 0); if (d) return d; } return 0; };
  const short = (v) => v.replace(/^(\d+\.\d+)\.0$/, "$1");
  const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*|`/g, "").trim();

  // The English list of changes. The notes on GitHub go on in German, that part is left out
  function notes(body) {
    let english = (body || "").replace(/\r/g, "").split(/\n-{3,}\n|\n\*\*(?:Neu in|Deutsch)/)[0];
    const start = english.search(/\*\*New in/i);
    if (start >= 0) english = english.slice(start).replace(/^[^\n]*\n/, "");
    const changes = english.split(/\n\*\*Install\*\*/)[0];
    const points = [...changes.matchAll(/^[-*] +(.+)$/gm)].map((m) => plain(m[1])).filter((p) => !/\.(exe|dmg|deb|AppImage)\b|Full Changelog|^https?:\/\/\S+$/.test(p));
    // Without a list: the first paragraph that says more than who the test version is for
    const paragraphs = changes.trim().split("\n\n");
    return points.length ? points : [plain(paragraphs.find((p) => !/^\**Test version/i.test(p)) || paragraphs[0])].filter((p) => p && !/Full Changelog/.test(p));
  }

  // GitHub's answer -> the releases the website may show
  function parse(product, list) {
    const tag = new RegExp(product.tag || "^(?:mac-|linux-)?v(\\d+(?:\\.\\d+)+)$");
    // A release whose notes are only a headline gets the ones from products.json, until GitHub has more
    const written = (r) => { const n = notes(r.body); return !n.length || /^New in [\d.]+$/i.test(n[0]) ? product.notes?.[r.tag_name] || n : n; };
    const all = list.filter((r) => !r.draft && tag.test(r.tag_name)).map((r) => ({
      tag: r.tag_name, version: r.tag_name.match(tag)[1], test: !!r.prerelease,
      date: (r.published_at || "").slice(0, 10), url: r.html_url, notes: written(r),
      files: (r.assets || []).flatMap((a) => Object.entries(product.platforms).flatMap(([platform, p]) => {
        const kind = (p.files || []).findIndex((f) => new RegExp(f.match).test(a.name));
        return kind < 0 ? [] : [{ platform, kind, label: p.files[kind].label, name: a.name, size: a.size, url: a.browser_download_url }];
      })),
    }));
    // A test version of something newer than the latest stable release is still being worked on: not shown
    const stable = all.filter((r) => !r.test).map((r) => r.version).sort(compare).pop();
    // Except a fix such as 1.4.1 after 1.4.0, for a system that only gets test versions
    const settled = new Set(all.filter((r) => !r.test).flatMap((r) => r.files.map((f) => f.platform)));
    const line = (v) => v.split(".").slice(0, 2).join(".");
    const fix = (r) => compare(line(r.version), line(stable)) <= 0 && r.files.every((f) => !settled.has(f.platform));
    return all.filter((r) => r.files.length && (!r.test || (stable && (compare(r.version, stable) <= 0 || fix(r)))));
  }

  // Nothing drops out of the history. What GitHub no longer has stays, without downloads
  function merge(old, fresh) {
    const found = new Set(fresh.map((r) => r.tag));
    return [...fresh, ...old.filter((r) => !found.has(r.tag)).map((r) => ({ ...r, files: [], gone: true }))]
      .sort((a, b) => compare(b.version, a.version) || a.tag.localeCompare(b.tag));
  }

  // One entry per version number, newest first
  function versions(list) {
    const map = new Map();
    for (const r of list) {
      if (!map.has(r.version)) map.set(r.version, { version: r.version, title: short(r.version), releases: [], platforms: {} });
      const v = map.get(r.version);
      v.releases.push(r);
      for (const f of r.files) {
        const p = (v.platforms[f.platform] ||= { test: r.test, date: r.date, url: r.url, files: [] });
        p.files.push(f); p.files.sort((a, b) => a.kind - b.kind);
      }
    }
    const all = [...map.values()].sort((a, b) => compare(b.version, a.version));
    for (const v of all) {
      const main = v.releases.find((r) => !r.test) || v.releases[0];
      Object.assign(v, { test: v.releases.every((r) => r.test), date: main.date, notes: main.notes, url: main.url });
    }
    return all;
  }

  // The newest stable build for a system. Only if there never was one: the newest test version
  function recommend(all, platform) {
    const has = all.filter((v) => v.platforms[platform]);
    const v = has.find((v) => !v.platforms[platform].test) || has[0];
    if (!v) return null;
    const newest = all.find((x) => !x.test);
    return { ...v.platforms[platform], version: v.version, title: v.title, newer: newest && compare(newest.version, v.version) > 0 ? newest.title : "" };
  }

  // "windows", "mac", "linux", "ipad", "phone" or null when it is not clear
  function detect(nav) {
    const ua = nav.userAgent || "", hint = nav.userAgentData?.platform || "";
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)) return "ipad";
    if (/Android|iPhone|iPod|Mobile/.test(ua) || hint === "Android") return "phone";
    if (/CrOS/.test(ua) || /Chrom(e|ium) ?OS/.test(hint)) return null;
    if (hint === "Windows" || /Windows NT/.test(ua)) return "windows";
    if (hint === "macOS" || /Macintosh|Mac OS X/.test(ua)) return "mac";
    if (hint === "Linux" || /Linux|X11/.test(ua)) return "linux";
    return null;
  }
  return { ORDER, NAMES, compare, short, notes, parse, merge, versions, recommend, detect };
})();
if (typeof module !== "undefined") module.exports = Releases;
