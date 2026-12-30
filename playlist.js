// Your own song slides in between two streamed ones, driven by scrolling
{
  const list = $("playlist"); let top = 0, height = 0;
  const measure = () => { const r = list.getBoundingClientRect(); top = r.top + scrollY; height = r.height; };
  const step = () => {
    const p = calm ? 1 : Math.min(1, Math.max(0, (scrollY + innerHeight - top - height * .55) / (innerHeight * .38)));
    list.style.setProperty("--p", p.toFixed(3)); list.classList.toggle("playing", p > .97);
  };

  // Real songs from songs.js. Nothing is loaded from Spotify before somebody presses a song
  const rows = [...list.querySelectorAll("li")], own = rows[2];
  const trackId = song => (/^https:\/\/open\.spotify\.com\/(?:intl-[\w-]+\/)?track\/(\w{22})(?:[/?#]|$)/.exec(song.spotify || "") || [])[1];
  const dock = document.createElement("div"); dock.className = "dock"; dock.hidden = true;
  let current = null, sound = null;
  const select = row => { if (current) current.classList.remove("on"); current = row; if (row) row.classList.add("on"); };
  const close = () => { if (sound) sound.pause(); dock.replaceChildren(); dock.hidden = true; };

  const spotify = (row, song, id) => {
    close(); select(row);
    const frame = document.createElement("iframe");
    frame.src = `https://open.spotify.com/embed/track/${id}?theme=0`; frame.title = `Spotify: ${song.title}`;
    frame.height = 80; frame.allow = "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    const link = document.createElement("a");
    link.className = "textlink"; link.href = `https://open.spotify.com/track/${id}`; link.target = "_blank"; link.rel = "noopener"; link.textContent = "Listen on Spotify";
    dock.append(frame, link); dock.hidden = false;
  };
  const file = (row, song) => {
    if (current === row && sound) { sound.paused ? sound.play().catch(() => {}) : sound.pause(); return; }
    close(); select(row);
    if (!sound) {
      sound = new Audio(song.audio);
      for (const type of ["play", "pause", "ended"]) sound.addEventListener(type, () => row.classList.toggle("paused", sound.paused));
    }
    sound.play().catch(() => {});
  };
  const fill = (row, song) => {
    const id = trackId(song), cover = row.querySelector("i"), time = row.querySelector("span:not(.beat)");
    row.querySelector("b").textContent = song.title; row.querySelector("small").textContent = song.artist;
    if (song.cover) cover.style.background = `url("${song.cover}") center/contain no-repeat`;
    if (time) time.textContent = song.length || "";
    row.classList.add("real");
    if (!id && !song.audio && song.link) {
      const link = document.createElement("a");
      link.className = "pick"; link.href = song.link; link.target = "_blank"; link.rel = "noopener"; link.setAttribute("aria-label", `Open ${song.title} by ${song.artist}`);
      row.append(link);
    }
    if (!id && !song.audio) return;
    const button = document.createElement("button");
    button.type = "button"; button.className = "pick"; button.title = `${song.title} · ${song.artist}`; button.setAttribute("aria-label", `Play ${song.title} by ${song.artist}`);
    button.addEventListener("click", () => id ? spotify(row, song, id) : file(row, song));
    row.append(button);
  };
  if (TOP_SONGS.length === 4) TOP_SONGS.forEach((song, i) => fill(rows[i < 2 ? i : i + 1], song));
  if (REMIX) fill(own, REMIX);
  if (list.querySelector(".pick")) {
    list.removeAttribute("role"); list.setAttribute("aria-label", "Playlist"); list.querySelector("ol").removeAttribute("aria-hidden");
    for (const row of rows) if (!row.classList.contains("real")) row.setAttribute("aria-hidden", "true");
    list.append(dock);
  }

  new ResizeObserver(() => { measure(); step(); }).observe(document.body);
  addEventListener("scroll", step, { passive: true });
}
