// All trailers, newest first. The first one plays large on the Vitrea page.
//
// The video files are in the public repository Vitrea-Releases, branch gh-pages, folder "trailers".
// New trailer: add the file there, put a preview image into the folder "trailers" here and
// fill in "file", "image" and "length". "full" links to the full quality version and may stay empty.
// "soon" is added to the title until that version is released, then it goes away by itself.

const FILES = "https://niveeyy.github.io/Vitrea-Releases/trailers/";
const FULL = "https://github.com/Niveeyy/Vitrea-Releases/releases/download/trailers/";
const TRAILERS = [
  { id: "trailer-1.6", version: "1.6", title: "Version 1.6", text: "Layers, beats and almost any file.", length: "1:10", file: FILES + "vitrea-1.6.mp4", image: "trailers/vitrea-1.6.jpg", full: FULL + "Vitrea-Trailer-1.6.mp4" },
  { id: "trailer-1.5", version: "1.5", title: "Version 1.5", text: "Split songs, sing karaoke, search what was said in a video.", length: "1:13", file: FILES + "vitrea-1.5.mp4", image: "trailers/vitrea-1.5.jpg", full: FULL + "Vitrea-Trailer-1.5.mp4" },
  { id: "trailer-1.4", version: "1.4", title: "Version 1.4", text: "More music, more speed.", length: "1:00", file: FILES + "vitrea-1.4.mp4", image: "trailers/vitrea-1.4.jpg", full: FULL + "Vitrea-Trailer-1.4.mp4" },
  { id: "trailer-1.4-long", version: "1.4 long", title: "Version 1.4, long cut", text: "Almost all of Vitrea in two and a half minutes.", length: "2:30", file: FILES + "vitrea-1.4-long.mp4", image: "trailers/vitrea-1.4-long.jpg", full: FULL + "Vitrea-Trailer-1.4-long.mp4" },
  { id: "trailer-1.3", version: "1.3", title: "Version 1.3", text: "Playlist, equalizer and mini player.", length: "1:25", file: FILES + "vitrea-1.3.mp4", image: "trailers/vitrea-1.3.jpg", full: FULL + "Vitrea-Trailer-1.3.mp4" },
  { id: "trailer-1.2", version: "1.2", title: "Version 1.2", text: "Shrink videos, remove backgrounds, sort PDF pages.", length: "1:01", file: FILES + "vitrea-1.2.mp4", image: "trailers/vitrea-1.2.jpg", full: "" },
  { id: "trailer-1.1", version: "1.1", title: "Version 1.1", text: "PDF, ZIP and MIDI, and for the first time Mac and Linux.", length: "1:05", file: FILES + "vitrea-1.1.mp4", image: "trailers/vitrea-1.1.jpg", full: FULL + "Vitrea-Trailer-1.1.mp4" },
  { id: "trailer-1.0", version: "1.0", title: "Version 1.0", text: "The first version.", length: "1:01", file: FILES + "vitrea-1.0.mp4", image: "trailers/vitrea-1.0.jpg", full: "" },
];
