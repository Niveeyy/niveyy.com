// Content of the history page. Newest first.
//
// YouTube: new long videos appear by themselves (videos.js), Shorts do not. An entry here is only needed for a Short,
// or for your own text and length: it wins over YouTube. "date" looks like "2026-12-31". A thumbnail (1280 x 720) goes into the folder "images".
// Which two videos the home page shows is chosen on the developer screen (niveyy.com/dev). Without a choice: the newest ones.
//
// Vitrea and Vaultify: the page fetches new versions from GitHub by itself.
// An entry here wins over the text from GitHub.

// The next video, shown on the home page below the newest one, unless the developer screen says otherwise.
// title and date can stay empty: the page then says "Coming soon".
// date looks like "2026-12-31" and shows as "coming Friday, January 1". Once that day has passed, the page leaves it out.
// With "url" and "start" (the exact time of the premiere) the video moves to the top of the list by itself once it is out.
// After that, add it to the list below and write: let NEXT_VIDEO = null;
let NEXT_VIDEO = { title: "People Cried Over This Track in Mario Kart World!", date: "2027-01-01", start: "2027-01-01T00:00:00+01:00", text: "It’s about Rainbow Road in Mario Kart World.", url: "https://www.youtube.com/watch?v=Ng9Y9BGD0MI", image: "images/next-video.jpg" };

// The next Vitrea version: announced at the top of the home page, in the history and,
// with "features", below the features on the Vitrea page (vitrea.html#next).
// All of it disappears by itself once a release with this number is on GitHub.
// "cta" is the link text on the home page, "Watch the trailer" if it is missing.
// "note" and "released" are for the history entry it gets then.
// For example: { title: "1.6", text: "What is new.", url: "vitrea.html#trailer-1.6", note: "Windows", released: "What is new, in more words." }
const NEXT_VITREA = {
  title: "1.6", url: "vitrea.html#next", cta: "See what’s new",
  text: "Pictures with layers, making music, converting music and videos, and many more file types. For Windows first, Mac and Linux follow later.",
  features: [
    ["Layers for pictures", "Add pictures and SVGs as layers, move them around and remove the background of each one."],
    ["Photoshop files", "Save as .vtr or .psd and open both with their layers. Blend modes, effects, CMYK and 16-bit files show as one finished picture."],
    ["Make your own music", "A drum machine, patterns, a timeline and your own sounds."],
    ["Convert music and videos", "Turn a song or a video into another format."],
    ["Open and pack more", "Around 190 more file types open in Vitrea, and you can pack files into a ZIP."],
    ["Save to Vaultify", "Songs you edited go straight into your Vaultify music folder, cover included."],
  ],
};

// The next Vaultify version. It has no number yet. Shown below the features on the Vaultify page (vaultify.html#next),
// as one line on the home page and in the history. It disappears once there is a version newer than "after".
const NEXT_VAULTIFY = {
  title: "Next version", after: "1.1", url: "vaultify.html#next",
  text: "Your own songs in Spotify playlists, a smoother app and stronger cover colors.",
  features: [
    ["Your own songs in Spotify playlists", "Add local songs to a Spotify playlist. They show up there on your other devices too, and play once the file is copied to that device. Nothing is uploaded."],
    ["A smoother, leaner app", "Less weight, smoother scrolling and animations. I’m working on it right now."],
    ["Stronger cover colors", "The background picks up more of the cover’s colors. That comes after it."],
  ],
};

const HISTORY = {
  youtube: [
    { title: "Mario Kart World is a $80 Album", date: "2026-12-26", note: "13 minutes", text: "How Nintendo made a soundtrack with more than 200 arrangements.", url: "https://www.youtube.com/watch?v=NPoad_bF26w", image: "images/yt-NPoad_bF26w.jpg" },
    { title: "Mario Kart World is a $80 Album", date: "2026-12-26", note: "Short, 47 seconds", url: "https://www.youtube.com/shorts/H1XoxUCWUfw" },
    { title: "The CRAZY Story of THE SPACE RACE", date: "2026-05-24", note: "15 minutes", text: "From the Cold War and the Moon landing to Artemis II.", url: "https://www.youtube.com/watch?v=5GgypE7euVA", image: "images/yt-5GgypE7euVA.jpg" },
    { title: "Somebody PLEASE STOP the Epic Games CEO", date: "2026-01-21", note: "Short, 1 minute", url: "https://www.youtube.com/shorts/aIj4TV8JZTk" },
    { title: "What were they thinking", date: "2025-12-13", note: "Short, 47 seconds", url: "https://www.youtube.com/shorts/UzK_n9IYZj4" },
    { title: "Channel opened", date: "2025-08-22", noImage: true },
  ],

  vitrea: [
    { title: "1.5", tag: "v1.5.0", date: "2026-12-29", note: "Windows", text: "Split songs into voice and music and sing karaoke. Subtitles for every video, black out parts of a picture or PDF page, delete while browsing." },
    { title: "1.4.1", tag: "mac-v1.4.1", date: "2026-12-29", note: "Mac, test version", text: "A fix for Vitrea not opening on Macs. Not tested on a real Mac yet." },
    { title: "1.4", tag: "v1.4.0", date: "2026-12-27", note: "Windows, Mac and Linux", text: "Lyrics follow the music and can be created from the singing. Copy with a right-click or Ctrl + C. The picture follows while you drag the timeline." },
    { title: "1.3", tag: "v1.3.0", date: "2026-12-26", note: "Windows, Mac and Linux", text: "Playlist, mini player and equalizer. Find duplicate pictures. Large photos open faster." },
    { title: "1.2", tag: "v1.2.0", date: "2026-12-26", note: "Windows, Mac and Linux", text: "Shrink videos to a size you choose, sort and merge PDF pages, remove the background of pictures, resume videos." },
    { title: "1.1", tag: "v1.1.0", date: "2026-12-25", note: "Windows, and for the first time Mac and Linux", text: "PDF, ZIP and MIDI. Convert many pictures at once, screenshots, text recognition and picture in picture." },
    { title: "1.0", tag: "v1.0.0", date: "2026-12-25", note: "Windows", text: "The first version." },
  ],

  vaultify: [
    { title: "1.1", tag: "v1.1.0", date: "2026-12-27", text: "Add your own lyrics from a file, a Stream Deck plugin, and large covers that need far less memory.", trailer: { image: "trailers/vaultify-1.1.jpg", length: "1:04" } },
    { title: "1.0", tag: "v1.0.0", date: "2026-12-26", text: "A new layout with tabs at the top and a floating player. Your own artist profile, a panel for the playing song and a new logo." },
    { title: "0.18.102", tag: "v0.18.102", date: "2026-12-24", text: "The name Vaultify. A magenta login screen and the first version for Linux." },
    { title: "0.18.101", tag: "v0.18.101", date: "2026-12-24", text: "A test for automatic updates." },
    { title: "0.18.100", tag: "v0.18.100", date: "2026-12-24", text: "Your own files as real albums, a gradient that matches the cover, a new font and an installer for Windows." },
    { title: "0.1", tag: "fork-v0.1", date: "2026-12-22", text: "The beginning: your own files play right inside the playlist." },
  ],

  ipad: [
    { title: "Version 1", date: "", status: "In progress", text: "Albums, covers and tags in the new design, your own artist profile and lyrics that follow the song." },
    { title: "Test app", date: "2026-12-26", text: "Open a music folder, play your own songs and start a Spotify playlist." },
  ],
};

// The premiere has started: the next video becomes the newest one
if (NEXT_VIDEO?.url && NEXT_VIDEO.start && new Date(NEXT_VIDEO.start) <= new Date()) {
  const { title, date, text, url, image } = NEXT_VIDEO;
  if (!HISTORY.youtube.some((v) => v.url === url)) HISTORY.youtube.unshift({ title, date, text, url, image });
  NEXT_VIDEO = null;
}

const vitreaSoon = () => NEXT_VITREA && !HISTORY.vitrea.some((v) => v.title === NEXT_VITREA.title);
const vaultifySoon = () => NEXT_VAULTIFY && HISTORY.vaultify[0].title === NEXT_VAULTIFY.after;
// "Friday, January 1" while that day is still ahead, otherwise empty
const nextVideoDay = () => NEXT_VIDEO?.date && new Date(NEXT_VIDEO.date + "T23:59:59") >= new Date() ? new Date(NEXT_VIDEO.date + "T12:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) : "";
