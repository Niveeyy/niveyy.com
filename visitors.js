// One hidden visitor per landscape. scene.js loads this file when somebody taps the right spot,
// places the picture in the landscape and lets the lake reflect it.
// Lengths are in screen heights, up is negative. w: { x0 (left edge), a (width), mid, tall (phone) }
// half: half the size of the picture, z: in front of which mountains (9: all), cover: how much it hides what is behind it, 0 only adds light, at(t): its place, draw(g, t): the picture, 0,0 is its middle
window.Visitors = (() => {
  const TAU = Math.PI * 2, clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const shape = (g, points) => { g.beginPath(); points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  const blend = (g, x1, y1, x2, y2, ...colors) => { const l = g.createLinearGradient(x1, y1, x2, y2); colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c)); return l; };
  const glow = (g, x, y, r, color, strength) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, color); l.addColorStop(1, "transparent"); g.globalAlpha = strength; g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  const note = (g, x, y, s, turn, color, strength) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.globalAlpha = strength; g.fillStyle = g.strokeStyle = color; g.lineWidth = .16;
    g.beginPath(); g.ellipse(-.3, .5, .3, .21, -.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-.04, .45); g.lineTo(-.04, -.7); g.quadraticCurveTo(.1, -.3, .42, -.22); g.stroke(); g.restore(); };

  return {
    // Evening lake: tap the moon, and a little sailing boat crosses the water
    evening: ({ x0, a }) => { const time = (a + .3) / .075; return { time, z: 9, half: [.1, .1], at: (t) => [x0 + a + .12 - .075 * t, .578], draw(g, t) {
      g.translate(0, .086); g.rotate(.035 * Math.sin(t * 1.3)); const pull = .008 * Math.sin(t * .9);
      g.fillStyle = "#1a1230"; g.fillRect(-.001, -.158, .0025, .15);
      g.fillStyle = blend(g, 0, -.15, 0, -.02, "#ffd9a0", "#e0766c"); g.beginPath(); g.moveTo(-.004, -.152); g.quadraticCurveTo(-.052 - pull, -.07, -.066, -.024); g.quadraticCurveTo(-.03, -.018, -.004, -.024); g.fill();
      g.fillStyle = blend(g, 0, -.14, 0, -.02, "#f0a184", "#a84c74"); g.beginPath(); g.moveTo(.005, -.138); g.quadraticCurveTo(.036 + pull, -.07, .042, -.024); g.quadraticCurveTo(.022, -.02, .005, -.024); g.fill();
      g.fillStyle = "#150f2a"; g.beginPath(); g.moveTo(-.075, -.017); g.quadraticCurveTo(0, -.008, .062, -.017); g.quadraticCurveTo(.052, .008, .034, .009); g.lineTo(-.05, .009); g.quadraticCurveTo(-.066, .002, -.075, -.017); g.fill();
      glow(g, .054, -.027, .03, "#ffc46b", .75 + .15 * Math.sin(t * 7)); g.fillStyle = "#fff1c9"; g.beginPath(); g.arc(.054, -.027, .003, 0, TAU); g.fill();
    } }; },

    // Northern lights: tap the moon, and a whale made of light swims through the sky
    aurora: ({ x0, a, tall }) => { const size = tall ? .72 : 1, speed = tall ? .075 : .13, time = (a + .62 * size) / speed; return { time, z: 0, cover: 1, half: [.3 * size, .17 * size], at: (t) => [x0 - .3 * size + speed * t, (tall ? .29 : .19) + .02 * Math.sin(t * .6)], draw(g, t) {
      g.scale(size, size); const L = .4, x = (s) => .2 - s * L, bend = (s) => .006 * Math.sin(t * 1.5) * (1 - s) + .036 * s * s * Math.sin(t * 1.5 - s * 2.2);
      const nose = (s) => Math.sqrt(1 - (1 - Math.min(1, s / .1)) ** 2), up = (s) => nose(s) * .052 * Math.pow(Math.sin(Math.PI * Math.min(1, .07 + s * .95) ** .62), .8) * (1 - .35 * s) + .003, down = (s) => nose(s) * .062 * Math.pow(Math.sin(Math.PI * Math.min(1, .05 + s * 1.02) ** .56), .9) * (1 - .55 * s) + .003;
      const N = 48, top = [], low = []; for (let i = 0; i <= N; i++) { const s = (i / N) ** 1.5; top.push([x(s), bend(s) - up(s)]); low.push([x(s), bend(s) + down(s)]); }
      const skin = blend(g, x(1), 0, x(0), 0, "#b79bff", "#8fb8ff", "#b8fff0", "#f4fffb"); g.fillStyle = skin; g.strokeStyle = skin; g.lineJoin = g.lineCap = "round";
      const body = () => shape(g, [...top, ...low.slice().reverse()]);
      g.shadowColor = "#37e6c4"; g.shadowBlur = 26; g.save(); body(); g.globalAlpha = .62; g.fillStyle = blend(g, x(1), 0, x(0), 0, "#2a2f8f", "#15517f", "#0f6f78"); g.fill(); g.restore(); g.globalAlpha = .28; body(); g.fill(); g.globalAlpha = .95; g.lineWidth = .0022; g.stroke(); g.shadowBlur = 0;
      // light runs along the back
      g.save(); body(); g.clip(); for (let i = 0; i < 5; i++) { g.globalAlpha = .3 - .04 * i; g.lineWidth = .0035; g.beginPath(); for (let j = 0; j <= N; j++) { const s = j / N, y = bend(s) - up(s) * (.72 - .3 * i) + .004 * Math.sin(s * 16 - t * 2.4 + i); j ? g.lineTo(x(s), y) : g.moveTo(x(s), y); } g.stroke(); }
      g.globalAlpha = .5; g.lineWidth = .0014; for (let i = 0; i < 6; i++) { g.beginPath(); for (let j = 0; j <= 20; j++) { const s = .03 + j / 20 * (.42 - .02 * i), y = bend(s) + down(s) * (.42 + .1 * i); j ? g.lineTo(x(s), y) : g.moveTo(x(s), y); } g.stroke(); } g.restore();
      // tail and fins
      g.save(); g.translate(x(1) + .004, bend(1)); g.rotate(-.55 * Math.cos(t * 1.5 - 2.2) * .5); g.globalAlpha = .8; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(.012, 0); g.quadraticCurveTo(-.02, d * .012, -.066, d * .052); g.quadraticCurveTo(-.052, d * .012, -.026, 0); g.fill(); } g.restore();
      g.save(); g.translate(x(.27), bend(.27) + .034); g.rotate(.5 + .32 * Math.sin(t * 1.5 + 1)); g.globalAlpha = .85; g.beginPath(); g.moveTo(.014, 0); g.quadraticCurveTo(-.03, .02, -.098, .012); g.quadraticCurveTo(-.05, -.012, -.012, -.008); g.fill(); g.restore();
      g.globalAlpha = 1; g.fillStyle = "#f2fffa"; g.beginPath(); g.arc(x(.12), bend(.12) + .012, .0032, 0, TAU); g.fill();
      for (let i = 0; i < 34; i++) { const s = (i * .618) % 1, v = ((i * .377) % 1) * 2 - 1, tw = .5 + .5 * Math.sin(t * (1 + i % 5 * .5) + i * 2); g.globalAlpha = .75 * tw; g.beginPath(); g.arc(x(s), bend(s) + v * .8 * (v < 0 ? up(s) : down(s)), .0013, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    } }; },

    // Galaxy: tap the bright heart of the Milky Way, and a new constellation appears: a cat
    galaxy: ({ x0, a, tall }) => ({ time: 11, z: 0, cover: 0, half: [.13, .1], at: () => [x0 + a * (tall ? .27 : .39), tall ? .29 : .165], draw(g, t) {
      const stars = [[.036, -.076], [.045, -.052], [.066, -.053], [.077, -.076], [.081, -.036], [.058, -.016], [.05, .03], [.055, .07], [.02, .07], [-.03, .07], [-.05, .035], [-.028, -.002], [.012, -.018], [.034, -.036], [-.085, .06], [-.105, .025], [-.088, -.008]];
      const lines = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 0], [9, 14], [14, 15], [15, 16]], gone = 1 - smooth((t - 9.4) / 1.5);
      const wag = Math.sin((t - 5) * 2.4) * smooth((t - 4.8) * 2), p = stars.map(([x, y], i) => i < 14 ? [x, y] : [x + wag * .006 * (i - 13), y - Math.abs(wag) * .002 * (i - 13)]);
      g.lineWidth = .0013; g.lineCap = "round"; g.strokeStyle = "#b9c6f2";
      lines.forEach(([m, n], i) => { const u = smooth((t - .5 - i * .2) / .45); if (!u) return; g.globalAlpha = .62 * gone; g.beginPath(); g.moveTo(...p[m]); g.lineTo(p[m][0] + (p[n][0] - p[m][0]) * u, p[m][1] + (p[n][1] - p[m][1]) * u); g.stroke(); });
      p.forEach(([x, y], i) => { const u = smooth((t - .3 - i * .19) / .4), flash = Math.exp(-Math.max(0, t - .5 - i * .19) * 3), tw = .85 + .15 * Math.sin(t * 2 + i * 1.7); if (!u) return; glow(g, x, y, .011 + .01 * flash, "#a9bcff", .7 * u * gone * tw); g.globalAlpha = u * gone; g.fillStyle = i % 4 ? "#ffffff" : "#ffe6c4"; g.beginPath(); g.arc(x, y, .0022 + .0009 * (i % 3), 0, TAU); g.fill(); });
      const wink = t > 6.4 && t < 6.65; g.globalAlpha = smooth((t - 4.3) * 2) * gone; g.fillStyle = g.strokeStyle = "#ffe6c4"; for (const x of [.049, .066]) { g.beginPath(); if (wink && x > .05) { g.moveTo(x - .003, -.035); g.lineTo(x + .003, -.035); g.stroke(); } else { g.arc(x, -.035, .0019, 0, TAU); g.fill(); } }
      g.globalAlpha = 1;
    } }),

    // Morning mist: tap the birds, and hot air balloons rise out of the mist
    morning: ({ x0, a, tall }) => ({ time: 19, z: 2, half: [.13, .15], at: (t) => [x0 + a * (tall ? .76 : .92) - .0035 * t, .68 - .047 * t], draw(g, t) {
      const balloon = (x, y, s, colors, haze) => { g.save(); g.translate(x, y); g.scale(s, s); g.rotate(.03 * Math.sin(t * .8 + x * 40)); g.globalAlpha = haze;
        const fire = Math.max(0, Math.sin(t * 1.1 + x * 30)) ** 3, wide = (v) => .062 * Math.sin(Math.PI * Math.min(1, .5 + v * .5)) ** .6;
        g.beginPath(); g.moveTo(-.012, .07); g.bezierCurveTo(-.03, .035, -.066, .022, -.066, -.024); g.bezierCurveTo(-.066, -.108, .066, -.108, .066, -.024); g.bezierCurveTo(.066, .022, .03, .035, .012, .07); g.closePath(); g.save(); g.clip();
        for (let i = 0; i < 8; i++) { const l = Math.cos(Math.PI * i / 8), r = Math.cos(Math.PI * (i + 1) / 8); g.fillStyle = colors[i % colors.length]; g.beginPath(); g.moveTo(0, -.09); g.quadraticCurveTo(-l * .135, -.02, -l * .014, .072); g.lineTo(-r * .014, .072); g.quadraticCurveTo(-r * .135, -.02, 0, -.09); g.fill(); }
        g.fillStyle = blend(g, -.066, 0, .066, 0, "rgba(20,50,75,.42)", "rgba(20,50,75,0)", "rgba(255,240,215,.34)"); g.fillRect(-.08, -.1, .16, .19); glow(g, 0, .06, .075, "#ffd27a", .6 * fire); g.restore();
        g.strokeStyle = "#40525c"; g.lineWidth = .0011; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * .011, .07); g.lineTo(d * .008, .092); g.stroke(); }
        g.globalAlpha = haze; g.fillStyle = "#7b5238"; g.beginPath(); g.roundRect(-.0095, .091, .019, .015, .003); g.fill(); g.fillStyle = "#a87850"; g.fillRect(-.0095, .091, .019, .003); if (fire > .1) glow(g, 0, .078, .014, "#fff0b8", fire); g.restore(); };
      balloon(-.085, .055, .34, ["#e9d9c6", "#7fa3b5"], .72); balloon(.098, -.045, .24, ["#d98f7c", "#f0d9c4"], .55); balloon(0, 0, 1, ["#d9573f", "#f3e3cb", "#e8a24a", "#f3e3cb"], 1); g.globalAlpha = 1;
    } }),

    // Vaultify: tap the record, and a cassette goes for a walk along the shore
    vaultify: ({ x0, a }) => { const time = (a + .3) / .095; return { time, z: 9, half: [.12, .14], at: (t) => [x0 - .12 + .095 * t, .535], draw(g, t) {
      const step = t * 7, hop = Math.abs(Math.sin(step)) * .005; g.translate(0, .125);
      for (let i = 0; i < 4; i++) { const u = (t * .42 + i / 4) % 1; note(g, -.03 - u * .05 + .012 * Math.sin(u * 8 + i), -.12 - u * .115, .02 + .004 * (i % 2), .25 * Math.sin(u * 6 + i), i % 2 ? "#ffd3ea" : "#ff6fc0", Math.sin(Math.PI * u) * .95); }
      g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = "#ffe3f3"; g.lineWidth = .0036;
      for (const d of [0, Math.PI]) { const s = Math.sin(step + d), foot = .021 * s, high = Math.max(0, Math.cos(step + d)) * .01, hip = d ? .018 : -.018; g.beginPath(); g.moveTo(hip, -.037 - hop); g.lineTo(hip + foot * .5 + .006, -.02 - high * .6); g.lineTo(hip + foot, -.002 - high); g.lineTo(hip + foot + .01, -.002 - high); g.stroke(); }
      g.translate(0, -.07 - hop); g.rotate(.045 * Math.sin(step)); g.beginPath(); g.moveTo(.055, .004); g.lineTo(.07, .014 + .008 * Math.sin(step)); g.lineTo(.08, .002 + .012 * Math.sin(step)); g.moveTo(-.055, .004); g.lineTo(-.068, .016 - .008 * Math.sin(step)); g.lineTo(-.062, .03 - .008 * Math.sin(step)); g.stroke();
      g.fillStyle = blend(g, 0, -.036, 0, .036, "#5a1a78", "#2b0d45"); g.beginPath(); g.roundRect(-.056, -.036, .112, .072, .008); g.fill(); g.strokeStyle = "#ff8fd0"; g.lineWidth = .0016; g.stroke();
      g.fillStyle = blend(g, -.046, 0, .046, 0, "#ff4fb0", "#ffc2e2"); g.beginPath(); g.roundRect(-.046, -.029, .092, .046, .004); g.fill(); g.fillStyle = "#fff4fa"; g.fillRect(-.04, -.0245, .08, .0085); g.fillStyle = "#2b0d45"; g.fillRect(-.036, -.021, .043, .0016);
      g.beginPath(); g.roundRect(-.034, -.011, .068, .022, .011); g.fill();
      for (const x of [-.021, .021]) { g.save(); g.translate(x, 0); g.fillStyle = "#fff4fa"; g.beginPath(); g.arc(0, 0, .0085, 0, TAU); g.fill(); g.rotate(t * 3); g.fillStyle = "#2b0d45"; g.beginPath(); g.arc(0, 0, .0045, 0, TAU); g.fill(); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.fillRect(-.0009, .003, .0018, .0045); } g.restore(); }
      g.strokeStyle = "#ff8fd0"; g.lineWidth = .0016; g.beginPath(); g.moveTo(-.03, .036); g.lineTo(-.025, .023); g.lineTo(.025, .023); g.lineTo(.03, .036); g.stroke();
    } }; },

    // Vitrea: tap the glass V, and a butterfly of the same glass flies out of it
    vitrea: ({ x0, a, mid, tall }) => ({ time: 12, z: 9, half: [.1, .1], at: (t) => { const u = t / 12, away = smooth(u * 1.6), side = tall ? .3 : .36; return [mid + a * side * Math.sin(u * TAU * 1.12) * away + .012 * Math.sin(t * 3.1), .2 + .07 * Math.sin(u * TAU * 2.1) * away + .008 * Math.sin(t * 5.3) - .42 * smooth((u - .82) / .18)]; }, draw(g, t) {
      const u = t / 12, open = .3 + .7 * Math.abs(Math.cos(t * 5.2 + .6 * Math.sin(t * 1.3))); g.scale(smooth(t / 1.1), smooth(t / 1.1)); g.rotate(.32 * Math.cos(u * TAU * 1.12) + .08 * Math.sin(t * 2));
      for (const d of [-1, 1]) { g.save(); g.scale(d * open, 1);
        const wing = [() => { g.beginPath(); g.moveTo(.002, -.004); g.bezierCurveTo(.018, -.056, .066, -.078, .08, -.056); g.bezierCurveTo(.086, -.03, .058, .002, .002, .006); g.closePath(); }, () => { g.beginPath(); g.moveTo(.002, .004); g.bezierCurveTo(.036, .002, .062, .014, .056, .038); g.bezierCurveTo(.048, .064, .02, .058, .002, .01); g.closePath(); }];
        const colors = d < 0 ? ["#9ff3ff", "#2d92ff", "#5a45ff"] : ["#ffe0a0", "#ff7358", "#f2478f"];
        wing.forEach((path, i) => { path(); g.globalAlpha = .72; g.fillStyle = blend(g, .08, -.07 + i * .1, 0, .02, ...colors); g.fill(); g.save(); g.clip(); g.globalAlpha = .4; g.fillStyle = blend(g, .02, -.07, .06, .02, "#ffffff", "rgba(255,255,255,0)"); g.beginPath(); g.ellipse(.05, i ? .012 : -.062, .034, .016, -.5, 0, TAU); g.fill(); g.globalAlpha = .4; g.strokeStyle = "#fff"; g.lineWidth = .0009; for (let n = 0; n < 4; n++) { g.beginPath(); g.moveTo(.002, 0); g.lineTo(.085, i ? .01 + n * .02 : -.075 + n * .022); g.stroke(); } g.restore(); path(); g.globalAlpha = .95; g.strokeStyle = "#ffffff"; g.lineWidth = .0015; g.stroke(); });
        g.restore(); }
      g.globalAlpha = 1; g.fillStyle = blend(g, 0, -.02, 0, .034, "#ffffff", "#d9a6ff"); g.beginPath(); g.ellipse(0, .004, .0032, .024, 0, 0, TAU); g.fill(); g.strokeStyle = "#f3e6ff"; g.lineWidth = .0012; g.lineCap = "round"; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, -.018); g.quadraticCurveTo(d * .004, -.036, d * .015, -.042); g.stroke(); }
    } }),

    // Vaultify iPad: tap the tablet, and a pencil draws a heart into the sky, which beats twice
    tablet: ({ x0, a, tall }) => ({ time: 9, z: 0, half: [.15, .13], at: () => [x0 + a * (tall ? .3 : .85), tall ? .165 : .2], draw(g, t) {
      const gone = 1 - smooth((t - 7.6) / 1.3), u = smooth((t - .6) / 3), beat = (s) => { const v = t - s; return v < 0 ? 0 : Math.exp(-v * 5) * Math.sin(Math.min(v * 9, Math.PI)); }, size = 1 + .22 * (beat(4.5) + beat(5) + beat(6) + beat(6.5));
      const heart = (v) => { const p = v * TAU; return [.0042 * 16 * Math.sin(p) ** 3, -.0042 * (13 * Math.cos(p) - 5 * Math.cos(2 * p) - 2 * Math.cos(3 * p) - Math.cos(4 * p)) - .004]; };
      g.save(); g.scale(size, size); g.globalAlpha = gone; g.lineCap = g.lineJoin = "round"; const path = (n) => { g.beginPath(); for (let i = 0; i <= 90 * n; i++) { const [x, y] = heart(i / 90); i ? g.lineTo(x, y) : g.moveTo(x, y); } const [x, y] = heart(n); g.lineTo(x, y); };
      if (u > 0) { path(u); g.strokeStyle = blend(g, -.07, -.05, .07, .06, "#a9b4ff", "#ff7ac8"); g.lineWidth = .0062; g.shadowColor = "#ff5fbe"; g.shadowBlur = 24; g.stroke(); g.shadowBlur = 0; g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = .0018; g.stroke(); }
      if (u === 1) { path(1); g.globalAlpha = gone * .3 * smooth((t - 3.7) * 2); g.fillStyle = blend(g, -.07, -.05, .07, .06, "#8f9bff", "#ff4fb4"); g.fill(); } g.restore();
      const [hx, hy] = heart(u), leave = smooth((t - 3.7) / .8), come = 1 - smooth(t / .6), shown = (1 - leave) * (1 - come); if (shown <= 0) return;
      g.save(); g.translate(hx + .05 * (leave + come), hy - .05 * (leave + come)); g.rotate(.62 + .07 * Math.sin(t * 6)); g.globalAlpha = shown; g.fillStyle = "#c9c4dd"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-.0052, -.016); g.lineTo(.0052, -.016); g.fill();
      g.fillStyle = blend(g, -.0055, 0, .0055, 0, "#cfcbe2", "#ffffff", "#aaa3c8"); g.beginPath(); g.roundRect(-.0055, -.086, .011, .071, [.0055, .0055, 0, 0]); g.fill(); g.restore();
    } }),
  };
})();
