# niveyy.com

Static site, no build step. This file and `tools/` are left out on Cloudflare (`.assetsignore`).

## Apps and downloads

| File | What it is | Who changes it |
| --- | --- | --- |
| `products.json` | One entry per app: texts, icon, screenshots, systems, which file is which, how to install | you |
| `releases.json` | All releases with notes, files, sizes and links | `tools/sync-releases.mjs`, never by hand |
| `release-core.js` | Reads GitHub releases, picks the right download, detects the system | |
| `download.js` | Draws the download section and fills the download buttons | |
| `app.html?id=...` | Page for an app without a page of its own | |

`.github/workflows/releases.yml` runs the sync every three hours and after changes to `products.json`.
To run it now: Actions, "Sync releases", "Run workflow", or locally `node tools/sync-releases.mjs`.
The page also asks GitHub itself, so a new release shows up before the next sync.

Rules:
- Drafts are never shown. A test version (prerelease) is only shown once the same or a newer stable version exists,
  so builds of the next version stay hidden until it is released. Exception: a fix (1.4.1 after 1.4.0) for a system
  that only gets test versions is shown right away.
- Stable builds are recommended first. A test version is only recommended for a system that has no stable build.
- A release that disappears from GitHub stays in the history, without downloads.
- `notes` in `products.json` (optional, by tag) is used while a release on GitHub has no list of changes.
- Only files that match `products.json` are offered (no update packages).

## Add an app

Add an entry to `products.json`:

```json
"my-app": {
  "name": "My App",
  "short": "One sentence.",
  "long": "A few sentences.",
  "status": "available",
  "repo": "Niveeyy/My-App",
  "page": "app.html?id=my-app",
  "icon": "images/my-app-icon.webp",
  "hero": "images/my-app.webp",
  "screenshots": [{ "src": "images/my-app-2.webp", "alt": "What it shows" }],
  "platforms": {
    "windows": { "requires": "Windows 11", "files": [{ "match": "\\.msi$", "label": "Windows installer" }], "install": ["Open the file."] }
  }
}
```

- `platforms` can be `windows`, `mac`, `linux`, `ipad`. Only the ones listed are offered. An iPad app lists only `ipad`.
- For TestFlight or the App Store give a system `"link": { "label": "Join on TestFlight", "url": "..." }` instead of files.
- Without a public release yet: leave out `repo` and set `"status": "in-progress"`.
- `tag` (optional) is a pattern for release tags; its first group is the version number.

Home page, menu and history still list apps by hand.

## Versions of script and style files

Pages load them with `?v=` and the first 7 characters of the file's SHA-1. Update it after a change.
