// Behind the logo at the bottom of the page: "The lost letters".
// A flight into the sky, the letters of the name drift out there, you catch them, they form a constellation
// that bursts into the logo, and everything falls back into the lake. Loaded only when somebody finds it.
window.Egg = (() => {
  const PALETTE = {
    evening: ["#ffe3a8", "#ff7d6a", "#c04fa8"], aurora: ["#c2ffea", "#35e6c2", "#4f8dff"], galaxy: ["#f7b8ff", "#c94bff", "#6a5cff"],
    morning: ["#ffe6cc", "#f59a82", "#7fb4d6"], vaultify: ["#ffd3ea", "#ff3fae", "#7a4bff"], vitrea: ["#9befff", "#3f9bff", "#f2579a"], tablet: ["#d9d0ff", "#8b6cff", "#ff4fb4"],
  };
  const NOTES = [493.88, 554.37, 659.25, 739.99, 830.61, 987.77]; // a pentatonic scale in the key of the jingle, so any order sounds right
  const JINGLE = "jingle.mp3?v=df3b073"; // the logo jingle, with stars
  const CSS = `.egg{position:fixed;inset:0;z-index:100;color:#fff;font:500 19px/1.4 Jost,Futura,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0;transition:opacity .6s;overscroll-behavior:contain}
.egg.open{opacity:1}.egg:focus{outline:none}
.egg canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}
.egg button{font:inherit;color:inherit;cursor:pointer;border:1px solid rgba(255,255,255,.2);border-radius:11px;background:rgba(20,12,44,.72);min-height:44px;padding:0 16px}
.egg button:hover{background:rgba(70,52,120,.8)}
.egg button:focus-visible{outline:3px solid #fff;outline-offset:3px}
.egg-top{position:absolute;top:max(16px,env(safe-area-inset-top));right:16px;display:flex;gap:8px}
.egg-top .x{width:44px;padding:0;font-size:26px;line-height:1}
.egg-say{position:absolute;left:0;right:0;top:max(84px,calc(env(safe-area-inset-top) + 68px));padding:0 24px;text-align:center;font-size:clamp(20px,2.6vw,32px);text-wrap:balance;text-shadow:0 2px 20px #000;pointer-events:none;transition:opacity .4s,translate .4s}
.egg-say.out{opacity:0;translate:0 8px}
.egg-end{position:absolute;left:0;right:0;bottom:max(28px,env(safe-area-inset-bottom));display:flex;justify-content:center;gap:12px;flex-wrap:wrap;padding:0 16px;transition:opacity .5s}
.egg-end[hidden]{display:none}
@media(max-height:480px){.egg-say{top:14px;padding:0 180px;font-size:18px}.egg-end{bottom:8px}}`;

  let live = null;

  function open({ word, scene, origin, close }) {
    if (live) return;
    const letters = [...word], colors = PALETTE[scene] || PALETTE.galaxy;
    if (!document.getElementById("egg-css")) { const s = document.createElement("style"); s.id = "egg-css"; s.textContent = CSS; document.head.append(s); }

    const root = document.createElement("div"); root.className = "egg"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "The lost letters"); root.tabIndex = -1;
    root.innerHTML = `<canvas></canvas><p class="egg-say out" aria-live="polite"></p><div class="egg-top"><button type="button" class="snd" aria-pressed="false">Sound off</button><button type="button" class="x" aria-label="Close">×</button></div><div class="egg-end" hidden><button type="button" class="again">Once more</button><button type="button" class="home">Back to the lake</button></div>`;
    document.body.append(root);
    const canvas = root.querySelector("canvas"), g = canvas.getContext("2d"), say = root.querySelector(".egg-say"), endBar = root.querySelector(".egg-end"), sndButton = root.querySelector(".snd"), closeButton = root.querySelector(".x");
    const focusBefore = document.activeElement, overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    // ---------- sound: on unless somebody switched it off ----------
    let audio = null, sound = true, tune = null, playing = null, rung = false;
    try { sound = localStorage.getItem("egg-sound") !== "off"; } catch {}
    const file = fetch(JINGLE).then((a) => (a.ok ? a.arrayBuffer() : null)).catch(() => null);
    const context = () => {
      if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); file.then((data) => data && audio?.decodeAudioData(data.slice(0))).then((b) => { tune = b || null; }).catch(() => {}); }
      if (audio.state === "suspended") audio.resume(); return audio;
    };
    function jingle() {
      if (!sound || !tune) return;
      const a = context(), source = a.createBufferSource(), volume = a.createGain();
      source.buffer = tune; volume.gain.value = .9; source.connect(volume).connect(a.destination); source.start(); playing = { source, volume };
    }
    function hush(time = .4) { if (!playing) return; const at = audio.currentTime; playing.volume.gain.setValueAtTime(.9, at); playing.volume.gain.linearRampToValueAtTime(0, at + time); playing.source.stop(at + time); playing = null; }
    function tone(freq, length = 1.2, volume = .09, delay = 0, type = "sine") {
      if (!sound) return;
      const a = context(), at = a.currentTime + delay, o = a.createOscillator(), v = a.createGain();
      o.type = type; o.frequency.value = freq; v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(volume, at + .015); v.gain.exponentialRampToValueAtTime(.0001, at + length);
      o.connect(v).connect(a.destination); o.start(at); o.stop(at + length + .05);
    }
    function rush(length, from, to, volume = .12) { // filtered noise: take-off, burst, dive
      if (!sound) return;
      const a = context(), n = a.createBufferSource(), buffer = a.createBuffer(1, a.sampleRate * length, a.sampleRate), d = buffer.getChannelData(0), f = a.createBiquadFilter(), v = a.createGain(), at = a.currentTime;
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      n.buffer = buffer; f.type = "bandpass"; f.Q.value = .8; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + length);
      v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(volume, at + length * .35); v.gain.linearRampToValueAtTime(0, at + length);
      n.connect(f).connect(v).connect(a.destination); n.start(at);
    }
    const soundLabel = () => { sndButton.textContent = sound ? "Sound on" : "Sound off"; sndButton.setAttribute("aria-pressed", sound); };
    soundLabel();
    sndButton.addEventListener("click", () => { sound = !sound; try { localStorage.setItem("egg-sound", sound ? "on" : "off"); } catch {} soundLabel(); if (sound) tone(NOTES[2], .8); else hush(.1); });
    // phones only let sound start from a tap
    for (const type of ["pointerup", "click", "keydown"]) root.addEventListener(type, () => { if (sound) context(); });

    // ---------- size and ready-made glows ----------
    let W = 0, H = 0, U = 0, dpr = 1, targets = null, word2 = null, grain = 1;
    function resize() {
      W = innerWidth; H = innerHeight; U = Math.min(W, H); dpr = Math.min(devicePixelRatio || 1, 1.6);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      targets = logoPoints(); word2 = wordPoints(); grain = Math.min(1.1, Math.max(.36, Math.min(W * .62, H * .66) / 530));
    }
    const glow = (color) => {
      const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"), r = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, "#fff"); r.addColorStop(.12, color); r.addColorStop(.35, color + "55"); r.addColorStop(1, color + "00"); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return c;
    };
    const GLOW = [glow("#ffffff"), ...colors.map(glow)];
    const dot = (x, y, size, c, alpha = 1) => { if (alpha <= 0) return; g.globalAlpha = Math.min(1, alpha); g.drawImage(GLOW[c], x - size, y - size, size * 2, size * 2); };

    // Points inside a shape, found by painting it once
    function sample(width, height, paint, step) {
      const c = document.createElement("canvas"); c.width = width; c.height = height; const x = c.getContext("2d", { willReadFrequently: true });
      x.fillStyle = "#fff"; paint(x); const d = x.getImageData(0, 0, width, height).data, found = [];
      for (let j = 0; j < height; j += step) for (let i = 0; i < width; i += step) { const px = i + (Math.random() - .5) * step * .7, py = j + (Math.random() - .5) * step * .7; if (d[(j * width + i) * 4 + 3] > 128) found.push([px, py, j / height]); }
      return found;
    }
    // The name as a constellation: points inside the letters
    function wordPoints() {
      const w = 900, h = 300, font = "700 220px Jost, Futura, sans-serif";
      const points = sample(w, h, (x) => { x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(word, w / 2, h / 2, w - 20); }, 9);
      const s = Math.min(W * .9 / w, H * .5 / h);
      return points.map(([x, y]) => [(x - w / 2) * s, (y - h / 2) * s]);
    }
    // The logo in four layers, one behind the other, so it can be turned in space
    function logoPoints() {
      const s = Math.min(W * .62, H * .66) / 730, out = [];
      [0, 1, 2, 3].forEach((i) => {
        const n = (3 - i) / 3;
        const points = sample(600, 430, (x) => x.fill(new Path2D(LOGO.shape)), i === 3 ? 10 : 17);
        for (const [x, y, v] of points) out.push({ x: (x + LOGO.offset[0] * n - 365) * s, y: (y + LOGO.offset[1] * n - 158) * s, z: (n - .5) * 190 * s * 1.6, layer: i, c: 1 + Math.min(2, Math.max(0, Math.floor((v + R(-.1, .1) - .2) * 4.6))) });
      });
      return out;
    }

    // ---------- the show ----------
    let phase = "", since = 0, now = 0, caught = 0, idle = 0, flash = 0, raf = 0, last = 0, dead = false;
    let lookX = 0, lookY = 0, aimX = 0, aimY = 0, spin = 0, spinSpeed = 0, dragging = null;
    let stars = [], orbs = [], dust = [], sparks = [], rings = [], comets = [];
    const F = 520; // focal length
    const R = (a, b) => a + Math.random() * (b - a);
    const ease = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
    function caption(text) {
      if (say.dataset.text === text) return; say.dataset.text = text; say.classList.add("out");
      clearTimeout(say.timer); say.timer = setTimeout(() => { say.textContent = text; say.classList.remove("out"); }, say.textContent ? 260 : 20);
    }
    const project = (x, y, z) => { const k = F / (F + z); return [W / 2 + (x - lookX * (z + 200) * .14) * k, H / 2 + (y - lookY * (z + 200) * .14) * k, k]; };
    function burst(x, y, n, speed, c) { for (let i = 0; i < n && sparks.length < 900; i++) { const a = R(0, 6.283), v = speed * Math.sqrt(Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: R(.5, 1.5), c: c ?? 1 + (i % 3), s: R(1.5, 4.5) }); } rings.push({ x, y, t: 0 }); }

    function enter(next) {
      phase = next; since = 0; idle = 0; say.textContent = say.textContent || "";
      if (next === "rise") {
        hush(.2); if (sound) context();
        caught = 0; dust = []; sparks = []; rings = []; spin = 0; spinSpeed = 0; endBar.hidden = true;
        stars = Array.from({ length: Math.round(Math.min(520, W * H / 2600)) }, () => ({ x: R(-1.4, 1.4) * W, y: R(-1.4, 1.4) * H, z: R(-300, 1700), s: R(1.2, 4.2), c: Math.random() < .75 ? 0 : 1 + Math.floor(R(0, 3)) }));
        orbs = letters.map((letter, i) => ({ letter, i, got: -1, a: i / letters.length * 6.283 + R(-.3, .3), r: R(.55, 1), h: R(-1, 1), z: R(-80, 260), speed: R(.07, .14) * (i % 2 ? 1 : -1), x: 0, y: 0, size: 0 }));
        caption("Up we go."); rush(2.6, 180, 2400);
      }
      if (next === "collect") caption("Six letters got lost out here. Catch them.");
      if (next === "sky") {
        caption("There you are.");
        const points = word2, step = letters.length;
        dust = points.map((p, i) => { const from = slot(i % step); return { x: from[0] - W / 2 + R(-6, 6), y: from[1] - H / 2 + R(-6, 6), z: 0, tx: p[0], ty: p[1], tz: R(-18, 18), delay: R(0, .9), c: Math.random() < .5 ? 0 : 1 + (i % 3), s: R(2.2, 4.6), vx: 0, vy: 0, vz: 0 }; });
        NOTES.forEach((f, i) => tone(f, 1.4, .045, .5 + i * .12, "triangle"));
      }
      if (next === "nova") {
        flash = 1; rung = false; rush(1.2, 3000, 90, .14);
        const list = targets;
        dust = list.map((t, i) => { const from = dust[i % dust.length] || { x: 0, y: 0, z: 0 }, a = R(0, 6.283), b = Math.acos(R(-1, 1)), v = R(250, 900) * U / 800; return { x: from.x, y: from.y, z: from.z, vx: Math.cos(a) * Math.sin(b) * v, vy: Math.sin(a) * Math.sin(b) * v, vz: Math.cos(b) * v, tx: t.x, ty: t.y, tz: t.z, c: t.c, layer: t.layer, s: t.layer === 3 ? R(2.4, 4.4) : R(2, 3.4), delay: R(0, .5) }; });
        rings.push({ x: W / 2, y: H / 2, t: 0, big: true }); burst(W / 2, H / 2, 260, U * .9);
        caption("");
      }
      if (next === "hello") { caption("Hello from " + word + "."); endBar.hidden = false; }
      if (next === "dive") {
        hush(.9);
        caption(""); endBar.hidden = true; rush(1.1, 2000, 120);
        for (const d of dust) { d.vx = R(-60, 60); d.vy = R(-260, 60); d.delay = R(0, .25); }
      }
    }
    // Where caught letters wait: a row near the bottom
    const slot = (i) => { const gap = Math.min(62, (W - 40) / letters.length); return [W / 2 + (i - (letters.length - 1) / 2) * gap, H - Math.max(70, H * .13)]; };

    function grab(o) {
      if (o.got >= 0 || phase !== "collect") return;
      o.got = since; o.fx = o.x; o.fy = o.y; idle = 0;
      burst(o.x, o.y, 70, U * .45);
      tone(NOTES[caught % NOTES.length], 1.5, .11); tone(NOTES[caught % NOTES.length] * 2, .7, .03, .02, "triangle");
      caught++; navigator.vibrate?.(12);
      caption(caught < letters.length ? `${caught} of ${letters.length}` : "All of them.");
    }

    function letterGlyph(o, x, y, size, alpha) {
      dot(x, y, size * 2.1, 1 + (o.i % 3), alpha * .6);
      // a dark middle, so the letter stays readable inside its glow
      g.globalCompositeOperation = "source-over"; g.globalAlpha = alpha * .82; g.fillStyle = "#140c2e"; g.beginPath(); g.arc(x, y, size * .86, 0, 6.283); g.fill();
      g.globalAlpha = alpha; g.font = `700 ${size * 1.35}px Jost, Futura, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
      g.shadowColor = colors[o.i % 3]; g.shadowBlur = size * .5; g.fillText(o.letter, x, y - size * .06); g.shadowBlur = 0; g.globalCompositeOperation = "lighter";
    }

    function frame(time) {
      if (dead) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (time - last) / 1000 || .016); last = time; now += dt; since += dt; idle += dt; flash = Math.max(0, flash - dt * 1.6);
      lookX += (aimX - lookX) * Math.min(1, dt * 3); lookY += (aimY - lookY) * Math.min(1, dt * 3);

      // background: deep sky with two soft nebulae
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      const fade = phase === "dive" ? 1 - ease((since - .5) / .8) : 1;
      g.clearRect(0, 0, W, H);
      g.globalAlpha = (phase === "rise" ? .55 + .45 * ease(since / 1.6) : 1) * fade; g.fillStyle = "#07041a"; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      [[.24, .34, 2, .2], [.78, .68, 3, .17], [.62, .2, 1, .08]].forEach(([x, y, c, a], i) => dot(W * x - lookX * 26 + Math.sin(now * .07 + i * 2) * 40, H * y - lookY * 26, Math.max(W, H) * (.55 + i * .06), c, a * fade));

      // stars in three dimensions; the flight is fastest at the start and at the burst
      const speed = phase === "rise" ? 1500 * Math.sin(Math.min(1, since / 2.8) * Math.PI) + 60 : phase === "dive" ? -900 * ease(since) : phase === "nova" ? 500 * Math.exp(-since * 2) + 22 : 22;
      for (const s of stars) {
        s.z -= speed * dt; if (s.z < -320) s.z += 2020; if (s.z > 1700) s.z -= 2020;
        const [x, y, k] = project(s.x, s.y, s.z); if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        const a = fade * Math.min(1, (1700 - s.z) / 600) * (.65 + .35 * Math.sin(now * 2 + s.x));
        if (Math.abs(speed) > 250) { const [x2, y2] = project(s.x, s.y, s.z + speed * .06); g.globalAlpha = a * .7; g.strokeStyle = s.c ? colors[s.c - 1] : "#fff"; g.lineWidth = k * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); }
        dot(x, y, s.s * k * 1.5, s.c, a);
      }

      if (phase === "rise") {
        // the spark that left the lake
        const u = ease(since / 1.9), x = origin[0] + (W / 2 - origin[0]) * u, y = origin[1] + (H * .5 - origin[1]) * u;
        for (let i = 0; i < 14; i++) dot(x + Math.sin(now * 9 + i) * i * .7, y - i * 11 * (1 - u), 26 - i * 1.6, 1 + (i % 3), (1 - i / 14) * (since < 2.1 ? 1 : 0));
        if (since > 2.1 && since - dt <= 2.1) { burst(x, y, 160, U * .8); flash = .45; tone(NOTES[5], 1.6, .08); }
        if (since > 3) enter("collect");
      }

      // the letters
      if (phase === "rise" || phase === "collect") {
        const show = phase === "rise" ? ease((since - 2.1) / .8) : 1, size = Math.max(22, Math.min(46, U * .06));
        if (phase === "collect") {
          // faint places in the row, so it is clear what is missing
          g.globalCompositeOperation = "source-over";
          letters.forEach((l, i) => { const [x, y] = slot(i); g.globalAlpha = .22; g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - 17, y + 27); g.lineTo(x + 17, y + 27); g.stroke(); });
          g.globalCompositeOperation = "lighter";
        }
        for (const o of orbs) {
          if (o.got < 0) {
            const a = o.a + now * o.speed, sx = Math.min(W * .39, 620), sy = Math.min(H * .27, 320);
            const [x, y, k] = project(Math.cos(a) * sx * o.r * (W < H ? 1 : 1.05), Math.sin(a) * sy * o.r + o.h * H * .05 + Math.sin(now * .9 + o.i) * 12, o.z + Math.sin(now * .5 + o.i * 2) * 70);
            o.x = Math.min(W - 30, Math.max(30, x)); o.y = Math.min(H - Math.max(150, H * .26), Math.max(150, y)); o.size = size * k;
            const call = idle > 6 ? 1 + .25 * Math.max(0, Math.sin(now * 5 + o.i)) : 1 + .06 * Math.sin(now * 2 + o.i);
            letterGlyph(o, o.x, o.y, o.size * call, show);
            g.globalAlpha = show * .45; g.strokeStyle = "#fff"; g.lineWidth = 1.2; g.beginPath(); g.arc(o.x, o.y, o.size * 1.15 * call, now * 1.2 + o.i, now * 1.2 + o.i + 4.2); g.stroke();
          } else {
            const u = ease((since - o.got) / .8), [tx, ty] = slot(o.i);
            const x = o.fx + (tx - o.fx) * u, y = o.fy + (ty - o.fy) * u - Math.sin(u * Math.PI) * H * .12;
            if (u < 1) for (let i = 1; i < 6; i++) { const v = ease((since - o.got - i * .035) / .8); dot(o.fx + (tx - o.fx) * v, o.fy + (ty - o.fy) * v - Math.sin(v * Math.PI) * H * .12, 14 - i * 2, 1 + (o.i % 3), .6); }
            letterGlyph(o, x, y, Math.min(o.size, 30) + (size - Math.min(o.size, 30)) * (1 - u), show);
          }
        }
        // nobody is left stuck: after a long pause they come home by themselves
        if (phase === "collect" && idle > (caught ? 14 : 22)) { const o = orbs.find((q) => q.got < 0); if (o) { grab(o); idle = 13; } }
        if (phase === "collect" && orbs.every((o) => o.got >= 0 && since - o.got > 1)) enter("sky");
      }

      // constellation, burst, logo, dive: all made of the same dust
      if (phase === "sky" || phase === "nova" || phase === "hello" || phase === "dive") {
        if ((phase === "nova" || phase === "hello") && !dragging) { spin += spinSpeed * dt; spinSpeed *= Math.exp(-dt * 1.6); spin += (lookX * .5 + Math.sin(now * .5) * .22 - spin) * Math.min(1, dt * .9); }
        const turn = phase === "sky" ? lookX * .25 : spin, tilt = lookY * -.18, ca = Math.cos(turn), sa = Math.sin(turn), ct = Math.cos(tilt), st = Math.sin(tilt);
        const lines = [];
        for (const d of dust) {
          if (phase === "sky") { const u = ease((since - d.delay) / 1.3); d.x += (d.tx - d.x) * Math.min(1, dt * 9 * u); d.y += (d.ty - d.y) * Math.min(1, dt * 9 * u); d.z += (d.tz - d.z) * Math.min(1, dt * 9 * u); }
          else if (phase === "dive") { if (since > d.delay) { d.vy += 2600 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } }
          else { // fly apart, then gather into the logo
            const pull = since > .55 + d.delay ? 1 : 0;
            d.vx += (d.tx - d.x) * 22 * pull * dt; d.vy += (d.ty - d.y) * 22 * pull * dt; d.vz += (d.tz - d.z) * 22 * pull * dt;
            const drag = Math.exp(-dt * (pull ? 7 : 2.2)); d.vx *= drag; d.vy *= drag; d.vz *= drag; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
          }
          const rx = d.x * ca + d.z * sa, rz = -d.x * sa + d.z * ca, ry = d.y * ct - rz * st, z = d.y * st + rz * ct;
          const k = F * 1.6 / (F * 1.6 + z), x = W / 2 + rx * k, y = H / 2 + ry * k;
          const twinkle = .72 + .28 * Math.sin(now * 3 + d.tx * .7 + d.ty);
          dot(x, y, d.s * k * grain * (phase === "sky" ? 1.7 : 1.9), d.c, (d.layer === undefined ? .95 : [.3, .5, .65, .9][d.layer]) * twinkle * fade);
          if (phase === "sky" && d.c && since > 1.4) lines.push([x, y]);
        }
        if (lines.length) { // the lines of the constellation draw themselves
          g.strokeStyle = colors[0]; g.lineWidth = .8; g.globalAlpha = .34 * ease((since - 1.4) / 1); g.beginPath();
          const reach = (word2.length > 1 ? Math.min(W * .9 / 900, H * .5 / 300) * 30 : 0) ** 2;
          for (let i = 0; i < lines.length; i++) for (let j = i + 1, n = 0; j < lines.length && n < 2; j++) { const dx = lines[i][0] - lines[j][0], dy = lines[i][1] - lines[j][1]; if (dx * dx + dy * dy < reach) { g.moveTo(lines[i][0], lines[i][1]); g.lineTo(lines[j][0], lines[j][1]); n++; } }
          g.stroke();
        }
        if (phase === "sky" && since > 4.4) enter("nova");
        // the jingle starts so that its last note lands as the logo stands
        if (phase === "nova" && !rung && since > 1.05) { rung = true; jingle(); }
        if (phase === "nova" && since > 2.6) enter("hello");
        if (phase === "dive" && since > 1.3) return finish();
      }

      // a few shooting stars behind the logo
      if (phase === "hello" && Math.random() < dt * 1.1) comets.push({ x: R(-.1, .8) * W, y: R(0, .4) * H, t: 0, c: 1 + Math.floor(R(0, 3)) });
      comets = comets.filter((c) => (c.t += dt) < 1.1);
      for (const c of comets) for (let i = 0; i < 16; i++) dot(c.x + (c.t * 620 - i * 9), c.y + (c.t * 300 - i * 4.4), 7 - i * .35, i < 3 ? 0 : c.c, (1 - i / 16) * Math.sin(Math.PI * c.t / 1.1) * fade);

      sparks = sparks.filter((s) => (s.t += dt) < s.life);
      for (const s of sparks) { s.vx *= Math.exp(-dt * 2.4); s.vy = s.vy * Math.exp(-dt * 2.4) + 40 * dt; s.x += s.vx * dt; s.y += s.vy * dt; dot(s.x, s.y, s.s * 2.2, s.c, (1 - s.t / s.life) * fade); }
      rings = rings.filter((r) => (r.t += dt) < (r.big ? 1.3 : .7));
      for (const r of rings) { const u = r.t / (r.big ? 1.3 : .7); g.globalAlpha = (1 - u) * .7 * fade; g.strokeStyle = colors[0]; g.lineWidth = (r.big ? 5 : 2) * (1 - u) + .5; g.beginPath(); g.arc(r.x, r.y, (1 - (1 - u) ** 3) * (r.big ? Math.max(W, H) * .7 : 90), 0, 6.283); g.stroke(); }
      if (flash > 0) { g.globalAlpha = flash * flash * .85 * fade; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }

    // ---------- input ----------
    const look = (e) => { aimX = e.clientX / W * 2 - 1; aimY = e.clientY / H * 2 - 1; };
    canvas.addEventListener("pointermove", (e) => {
      look(e);
      if (dragging) { const d = e.clientX - dragging.x; spin += d * .008; spinSpeed = d * .25; dragging.x = e.clientX; dragging.moved += Math.abs(d); }
      else if (phase === "collect" && e.pointerType === "mouse") canvas.style.cursor = orbs.some((o) => o.got < 0 && Math.hypot(e.clientX - o.x, e.clientY - o.y) < Math.max(40, o.size * 1.5)) ? "pointer" : "";
    });
    canvas.addEventListener("pointerdown", (e) => {
      look(e); idle = 0;
      if (phase === "collect") {
        const near = orbs.filter((o) => o.got < 0).map((o) => [Math.hypot(e.clientX - o.x, e.clientY - o.y), o]).sort((a, b) => a[0] - b[0])[0];
        if (near && near[0] < Math.max(48, near[1].size * 1.8)) grab(near[1]); else burst(e.clientX, e.clientY, 10, 90, 0);
      } else if (phase === "hello" || phase === "nova") { dragging = { x: e.clientX, moved: 0 }; canvas.setPointerCapture(e.pointerId); }
    });
    const release = (e) => { if (dragging && dragging.moved < 8 && phase === "hello") { burst(e.clientX, e.clientY, 90, U * .4); tone(NOTES[Math.floor(R(0, 6))], 1.2, .08); } dragging = null; };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", () => { dragging = null; });
    const stop = (e) => e.stopPropagation(); // the page underneath must not react
    for (const type of ["pointerdown", "click"]) root.addEventListener(type, stop);

    function keys(e) {
      if (e.key === "Escape") { e.preventDefault(); leave(); return; }
      if (e.key === "Tab") { const all = [...root.querySelectorAll("button")].filter((b) => b.offsetParent), i = all.indexOf(document.activeElement); e.preventDefault(); all[i < 0 ? (e.shiftKey ? all.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + all.length) % all.length]?.focus(); return; }
      if ((e.key === " " || e.key === "Enter") && phase === "collect" && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); const o = orbs.find((q) => q.got < 0); if (o) grab(o); }
      if (e.key.startsWith("Arrow") || e.key === "PageDown" || e.key === "PageUp" || (e.key === " " && !(e.target instanceof HTMLButtonElement))) e.preventDefault();
    }
    // The back button of the browser or phone closes the show instead of leaving the page
    let pushed = false;
    try { history.pushState({ egg: true }, ""); pushed = true; } catch {}
    const back = () => { pushed = false; finish(); };
    addEventListener("popstate", back);
    addEventListener("keydown", keys, true);
    addEventListener("resize", resize);

    function leave() { if (dead) return; finish(); }
    function finish() {
      if (dead) return; dead = true; cancelAnimationFrame(raf); clearTimeout(say.timer);
      removeEventListener("popstate", back); removeEventListener("keydown", keys, true); removeEventListener("resize", resize);
      if (pushed) history.back();
      document.documentElement.style.overflow = overflow;
      root.classList.remove("open"); root.style.pointerEvents = "none"; setTimeout(() => root.remove(), 650);
      audio?.close(); audio = null; live = null;
      focusBefore?.focus?.({ preventScroll: true });
      close();
    }

    closeButton.addEventListener("click", leave);
    endBar.querySelector(".home").addEventListener("click", () => { enter("dive"); root.focus({ preventScroll: true }); });
    endBar.querySelector(".again").addEventListener("click", () => { enter("rise"); since = .6; root.focus({ preventScroll: true }); });

    resize();
    live = { close: leave, get phase() { return phase; }, get orbs() { return orbs; } };
    enter("rise");
    requestAnimationFrame((t) => { root.classList.add("open"); root.focus({ preventScroll: true }); last = t; frame(t); });
  }

  return { open, get live() { return live; } };
})();
