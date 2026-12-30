// The playlist in the Vaultify section, on the home page and the Vaultify page.
// The songs can also be changed on the developer screen (niveyy.com/dev), which wins over this file.
//
// TOP_SONGS: exactly four songs. "spotify" is the link from Spotify (Share, Copy song link).
// "cover" is the album picture, uncropped. "length" is optional.
//   { title: "Song", artist: "Artist", length: "3:12", spotify: "https://open.spotify.com/track/...", cover: "images/song-1.jpg" }
// REMIX: sits in the middle. "audio" is a file in this folder, or give it a "spotify" link,
// or a "link" to any other page. Without all three it is only shown.
//   { title: "My remix", artist: "Nivéyy", cover: "images/remix.jpg", audio: "remix.mp3" }
//
// While one of them is empty, the page keeps the made-up songs from the HTML for that part.

let TOP_SONGS = [
  { title: "Two Words", artist: "Kanye West, Mos Def, Freeway, The Boys Choir Of Harlem", length: "4:26", spotify: "https://open.spotify.com/track/62wtttQzoIA9HnNmGVd9Yq", cover: "images/song-two-words.jpg" },
  { title: "Gone", artist: "Kanye West, Consequence, Cam'ron", length: "5:33", spotify: "https://open.spotify.com/track/5PmlWqmB52cZCz1BZCPQlI", cover: "images/song-gone.jpg" },
  { title: "39 Intro", artist: "J. Cole", length: "6:06", spotify: "https://open.spotify.com/track/4DvoYgOZXnqmKuc2GzzFHz", cover: "images/song-39-intro.jpg" },
  { title: "Stronger", artist: "Kanye West", length: "5:11", spotify: "https://open.spotify.com/track/4fzsfWzRhPawzqhX8Qt9F3", cover: "images/song-stronger.jpg" },
];
let REMIX = { title: "Can U Be", artist: "Kanye West · Nivéyy remix", cover: "images/remix-can-u-be.jpg" };
