// All your links live here. They can also be changed on the developer screen (niveyy.com/dev), which wins over this file.
//
// url empty  ->  the page says "Coming soon" on your own computer and hides the entry online.
// info is the small text next to it, for example your @name.
// copy instead of url: a click copies the text, for example a user name.
// Change the order by moving lines. Remove an entry by deleting its line.
//
// There are icons for: YouTube, Instagram, TikTok, Discord, X, GitHub,
// Twitch, Threads, Bluesky, Spotify, SoundCloud, Ko-fi, Patreon.
// Any other name works too and gets a neutral icon.

let LINKS = [
  { name: "YouTube",   url: "https://www.youtube.com/@Niiv%C3%A9yy", info: "@Niivéyy" },
  { name: "Instagram", url: "https://www.instagram.com/n.iveyy/", info: "@n.iveyy" },
  { name: "Discord",   url: "https://discord.com/users/560121524217053195", info: "niveeyy" },
  { name: "GitHub",    url: "https://github.com/Niveeyy", info: "Niveeyy" },
];

// About you. As long as a text is empty, visitors see nothing of it.
const ABOUT = {
  line: "",   // one sentence under the name on the home page
  text: [],   // "Who I am" on the home page, one entry per paragraph: ["First.", "Second."]
};

// Small links at the very bottom of every page. Empty entries stay hidden.
const FOOTER = {
  contact: "",   // for example "mailto:..."
  privacy: "",   // for example "privacy.html"
};
