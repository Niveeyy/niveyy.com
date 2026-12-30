// The playlist in the Vaultify section, on the home page and the Vaultify page.
//
// TOP_SONGS: exactly four songs. "spotify" is the link from Spotify (Share, Copy song link).
// "cover" is the album picture, uncropped. "length" is optional.
//   { title: "Song", artist: "Artist", length: "3:12", spotify: "https://open.spotify.com/track/...", cover: "images/song-1.jpg" }
// REMIX: sits in the middle. "audio" is a file in this folder, or give it a "spotify" link instead.
//   { title: "My remix", artist: "Nivéyy", cover: "images/remix.jpg", audio: "remix.mp3" }
//
// While one of them is empty, the page keeps the made-up songs from the HTML for that part.

const TOP_SONGS = [];
const REMIX = null;
