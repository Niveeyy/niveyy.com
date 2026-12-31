# niveyy.com

Static site, no build step. Only `/api/` runs code on Cloudflare (`server/worker.js`). This file, `server/` and `tools/` are not served (`.assetsignore`).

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

## Songs in the Vaultify playlist

`songs.js`: four top songs with Spotify links and the remix in the middle. Pressing a song opens the Spotify player below the list, nothing is loaded from Spotify before that.
Spotify's rules: covers stay uncropped, without anything on top, and every song links to Spotify.

## Announce the next version

`NEXT_VITREA` and `NEXT_VAULTIFY` in `history-data.js`. They show on the home page, in the history and below the features on the page of the app (`#next`),
and go away by themselves: Vitrea once the release with that number is out, Vaultify once any version newer than `after` is out.

## Videos on the home page

- The home page shows two videos: the newest long one, and next to it the announced one (`NEXT_VIDEO`) or the one before. New videos appear by themselves within about 15 minutes, Shorts are left out.
- A third and a fourth place can be switched on on niveyy.com/dev (`moreVideos`). Off, they are not shown, and keep what was chosen.
- On niveyy.com/dev each place can be set to a certain video, also by link. It stays until it is set back to automatic.
- `server/worker.js` reads the public list of the channel at YouTube (no key needed) and keeps the last good one. `videos.js` puts it together with `history-data.js`, whose texts and pictures win.
- A premiere without a single view stays hidden. Only `NEXT_VIDEO` announces one.
- Thumbnails go through `/api/thumb/`, so visitors load nothing from YouTube.

Test: `npx wrangler dev`, then `node tools/test-videos.mjs` (what `.dev.vars` needs is in the file).

## Changing the site on the developer screen

niveyy.com/dev, "Website bearbeiten": the short, important things of every part. Links, announcements, the next video, short texts, the songs, the first trailer and the history.

- What is changed there is kept in the Durable Object, not in this repository, and **wins over the data files**. "Zurück zum Original" goes back to the files.
  Before changing one of these things in a file, look at https://niveyy.com/api/edits.js: if it is in there, visitors see that and not the file.
- `/api/edits.js` hands the changes to every page. `content.js` puts them on top of `links.js`, `history-data.js` and `songs.js`. If that fails, the files are enough.
- `SHAPES` in `server/worker.js` says what can be changed and how long it may be, `CARDS` in `dev-edit.js` draws the forms.
- A short text of a page: give the element `data-text="vitrea.name"`, add the name to `SHAPES` and to the card "Kurze Texte". What stands in the HTML is the original.
- Covers of songs come through `/api/cover/`, the uploaded cover of the remix from `/api/picture/`.

Test: `npx wrangler dev`, then `node tools/test-edits.mjs` (what `.dev.vars` needs is in the file).

## Reports and feedback

- `report.js` and `report.css` draw the form into every section with `data-report="vitrea"`, `"vaultify"` or `"youtube"`.
- For the apps there is a switch between issue and feature request. `?type=feature` opens the form as a feature request, for example `https://niveyy.com/feedback/vitrea?type=feature`. Without it, it is an issue.
- `dev.html` (niveyy.com/dev) shows everything that came in, one column each. It is the only developer screen, the apps have none.
- `server/worker.js` stores the reports in a Durable Object. No GitHub key, no other service.
- The password is the secret `DEV_PASSWORD` (at least 12 characters): Cloudflare, Workers, niveyy-website, Settings, Variables and Secrets. A new one signs everybody out.
- Limits per day: 8 reports per connection, 100 per column. Internet addresses are not stored.

The apps stay offline and send nothing themselves. They only open one of these fixed addresses in the browser:

| Address | Opens |
| --- | --- |
| `https://niveyy.com/feedback/vitrea` | the form on the Vitrea page |
| `https://niveyy.com/feedback/vaultify` | the form on the Vaultify page |
| `https://niveyy.com/feedback/vaultify-ipad` | the form on the Vaultify page, with iPad selected |
| `https://niveyy.com/feedback/youtube` | feedback for the videos |

Version and system can be filled in: `https://niveyy.com/feedback/vitrea?version=1.5&system=Windows` (`Windows`, `Mac`, `Linux`).
For the iPad with a version: `https://niveyy.com/feedback/vaultify?version=1.0&system=iPad`.
The addresses are in `_redirects`. They must stay, because released apps use them. Where they lead can change.

Test: `npx wrangler dev` with `DEV_PASSWORD=...` in `.dev.vars`, then `node tools/test-reports.mjs`. Delete `.wrangler` before another run, because of the daily limits.

## Hidden effects and memory

- Every landscape reacts when the right thing is pressed (`SPOTS` and `EFFECTS` in `scene.js`, drawn in the shader of the landscape):
  evening (moon): solar eclipse, northern lights (moon): storm, galaxy (observatory): laser and star trails, morning (birds or sun): mist and rainbow,
  Vaultify (record): scratch and drop, Vitrea (glass V): prism, Vaultify iPad (tablet): turns, light bars. Not with reduced motion. They need no extra textures.
- `scene.js` keeps only the current landscape and its two neighbours ready, and a second picture only while crossfading.
- Small covers in lists use `images/cover-*.jpg`, not the large landscapes. If a landscape changes, render both again.
- `images/still/*.webp` is what you see until the live landscape runs. Every page asks for its picture first (preload in the head),
  and `style.css` holds a tiny blurred copy (80 x 45) that shows together with the text. Browsers keep these pictures for a week (`_headers`).
  On pages without `data-own` the script in the head picks the landscape. It must choose like `site.js`.

## Versions of script and style files

Pages load them with `?v=` and the first 7 characters of the file's SHA-1. Update it after a change. `scene.js` loads `egg.js` the same way.

## The bar on the right

`site.js` draws it on every page. On the page of an app it also lists every section with `data-rail="Name"` and an `id`.
