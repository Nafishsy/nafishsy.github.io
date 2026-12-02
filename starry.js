/* ==========================================================
   starry.js — a living "Starry Night" sky.
   Thousands of short brushstrokes drift through a field of
   swirling currents; stars and the moon pulse inside rotating
   halo rings; a cypress sways over a sleeping village.
   Exposes window.VG helpers (drawStar, palettes) for other scripts.
   ========================================================== */
(function () {
  'use strict';

  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  const PALETTE = {
    blues: ['#0f2557', '#163172', '#1d3f8a', '#24509e', '#2e63b4', '#3a74c2', '#4b86cc', '#1a3570'],
    lights: ['#9cc4e4', '#bcd9ee', '#d9ead9', '#e6efc7', '#7fb0dc', '#c3e0ef'],
    golds: ['#f6d65a', '#f9e79a', '#e9b93a', '#fff2b8', '#f0c94a'],
    teals: ['#2f7f8f', '#3f97a1', '#5aa7a8'],
  };

  /* ---------- shared drawing helpers ---------- */

  // A Van Gogh star: soft glow, a bright core and dashed halo rings that turn.
  function drawStar(c, x, y, r, time, seed) {
    seed = seed || 0;
    const pulse = 1 + 0.08 * Math.sin(time * 1.3 + seed * 7);
    const gr = r * 2.6 * pulse;
    const g = c.createRadialGradient(x, y, 0, x, y, gr);
    g.addColorStop(0, 'rgba(255,250,215,0.95)');
    g.addColorStop(0.18, 'rgba(250,232,140,0.8)');
    g.addColorStop(0.45, 'rgba(236,200,80,0.3)');
    g.addColorStop(1, 'rgba(236,200,80,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, gr, 0, TAU);
    c.fill();

    c.lineCap = 'round';
    const rings = ['rgba(255,244,190,0.9)', 'rgba(240,206,90,0.65)', 'rgba(170,205,225,0.45)'];
    for (let i = 0; i < 3; i++) {
      const rr = r * (0.9 + i * 0.55) * pulse;
      c.lineWidth = Math.max(1.1, r * 0.16);
      c.strokeStyle = rings[i];
      c.setLineDash([r * 0.38, r * 0.24]);
      c.lineDashOffset = (i % 2 ? 1 : -1) * time * r * (0.6 + i * 0.3) + seed * 10;
      c.beginPath();
      c.arc(x, y, rr, 0, TAU);
      c.stroke();
    }
    c.setLineDash([]);

    c.fillStyle = '#fffbe6';
    c.beginPath();
    c.arc(x, y, r * 0.42, 0, TAU);
    c.fill();
  }

  function drawMoon(c, x, y, r, time) {
    const gr = r * 2.6;
    const g = c.createRadialGradient(x, y, r * 0.5, x, y, gr);
    g.addColorStop(0, 'rgba(250,206,90,0.75)');
    g.addColorStop(0.4, 'rgba(240,170,60,0.3)');
    g.addColorStop(1, 'rgba(240,170,60,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, gr, 0, TAU);
    c.fill();

    c.lineCap = 'round';
    const rings = ['#fbe38a', '#f2a93b', '#f7c948', '#e98f2f', '#f9e3a0'];
    for (let i = 0; i < rings.length; i++) {
      c.strokeStyle = rings[i];
      c.globalAlpha = 0.75 - i * 0.1;
      c.lineWidth = Math.max(1.5, r * 0.09);
      c.setLineDash([r * 0.3, r * 0.16]);
      c.lineDashOffset = (i % 2 ? -1 : 1) * time * r * 0.35 + i * 7;
      c.beginPath();
      c.arc(x, y, r * (1.05 + i * 0.22), 0, TAU);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.setLineDash([]);

    c.fillStyle = '#f2b03a';
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
    // the crescent
    c.fillStyle = '#fff0a6';
    c.beginPath();
    c.arc(x, y, r * 0.82, 0, TAU);
    c.fill();
    c.fillStyle = '#f2b03a';
    c.beginPath();
    c.arc(x + r * 0.36, y - r * 0.18, r * 0.74, 0, TAU);
    c.fill();
  }

  window.VG = { drawStar, drawMoon, PALETTE, rand, pick };

  /* ---------- the background sky ---------- */

  const canvas = document.getElementById('starry-sky');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const paint = document.createElement('canvas');   // persistent brushstroke layer
  const pctx = paint.getContext('2d');
  const base = document.createElement('canvas');    // static painted sky we fade towards
  const bctx = base.getContext('2d');
  const land = document.createElement('canvas');    // hills + village (static)
  const lctx = land.getContext('2d');
  const hero = document.getElementById('hero');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Positions normalised to the viewport; radii in units of U (≈ viewport size).
  const SWIRLS = [
    { x: 0.42, y: 0.30, r: 0.17, s: 2.4 },
    { x: 0.60, y: 0.40, r: 0.11, s: -2.0 },
    { x: 0.24, y: 0.36, r: 0.09, s: 1.4 },
  ];
  const STARS = [
    { x: 0.07, y: 0.13, r: 0.020 }, { x: 0.19, y: 0.06, r: 0.017 }, { x: 0.31, y: 0.10, r: 0.019 },
    { x: 0.17, y: 0.28, r: 0.025 }, { x: 0.05, y: 0.40, r: 0.016 }, { x: 0.53, y: 0.07, r: 0.015 },
    { x: 0.68, y: 0.20, r: 0.023 }, { x: 0.74, y: 0.36, r: 0.019 }, { x: 0.47, y: 0.52, r: 0.014 },
    { x: 0.33, y: 0.46, r: 0.017 }, { x: 0.95, y: 0.44, r: 0.015 },
  ];
  const MOON = { x: 0.88, y: 0.13, r: 0.048 };

  let W = 0, H = 0, U = 1, DPR = 1;
  let particles = [];
  let windows = [];
  let tongues = [];
  let landH = 0;
  let t = 0;
  let lastNow = performance.now();
  let lastW = 0, lastH = 0;
  const mouse = { x: -9999, y: -9999, vx: 0, vy: 0, active: false, until: 0 };

  function colorAt(x, y) {
    for (const s of STARS) {
      const dx = x - s.x * W, dy = y - s.y * H, R = s.r * U * 2.2;
      if (dx * dx + dy * dy < R * R) return pick(PALETTE.golds);
    }
    {
      const dx = x - MOON.x * W, dy = y - MOON.y * H, R = MOON.r * U * 2.4;
      if (dx * dx + dy * dy < R * R) return Math.random() < 0.8 ? pick(PALETTE.golds) : '#e98f2f';
    }
    for (const s of SWIRLS) {
      const d = Math.hypot(x - s.x * W, y - s.y * H) / (s.r * U);
      if (d > 0.35 && d < 1.05 && Math.random() < 0.7) return pick(PALETTE.lights);
    }
    // the pale luminous band that rolls across the sky
    const band = Math.abs(y / H - (0.44 - 0.14 * Math.sin((x / W) * Math.PI)));
    if (band < 0.05 && Math.random() < 0.6) return pick(PALETTE.lights);
    if (Math.random() < 0.06) return pick(PALETTE.teals);
    return pick(PALETTE.blues);
  }

  const V = { x: 0, y: 0 };
  function field(x, y) {
    const nx = x / W, ny = y / H;
    let vx = 0.9 + 0.5 * Math.sin(ny * 7 + t * 0.25);
    let vy = 0.45 * Math.sin(nx * 6 + ny * 2 + t * 0.2);

    for (let i = 0; i < SWIRLS.length; i++) {
      const s = SWIRLS[i];
      const dx = x - s.x * W, dy = y - s.y * H, R = s.r * U;
      const d2 = dx * dx + dy * dy, d = Math.sqrt(d2) + 0.001;
      const f = Math.exp(-d2 / (R * R * 1.6));
      vx += (-dy / d) * s.s * f * 2.2 - (dx / d) * f * 0.25;
      vy += (dx / d) * s.s * f * 2.2 - (dy / d) * f * 0.25;
    }
    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      const dx = x - s.x * W, dy = y - s.y * H, R = s.r * U * 2.6;
      const d2 = dx * dx + dy * dy;
      if (d2 > R * R * 6) continue;
      const d = Math.sqrt(d2) + 0.001;
      const f = Math.exp(-d2 / (R * R));
      vx += (-dy / d) * f * 2.6;
      vy += (dx / d) * f * 2.6;
    }
    {
      const dx = x - MOON.x * W, dy = y - MOON.y * H, R = MOON.r * U * 2.4;
      const d2 = dx * dx + dy * dy;
      if (d2 < R * R * 6) {
        const d = Math.sqrt(d2) + 0.001;
        const f = Math.exp(-d2 / (R * R));
        vx += (dy / d) * f * 2.4;
        vy += (-dx / d) * f * 2.4;
      }
    }
    if (mouse.active) {
      const dx = x - mouse.x, dy = y - mouse.y, R = U * 0.09;
      const d2 = dx * dx + dy * dy;
      if (d2 < R * R * 5) {
        const d = Math.sqrt(d2) + 0.001;
        const f = Math.exp(-d2 / (R * R));
        vx += (-dy / d) * f * 3 + mouse.vx * 0.04 * f;
        vy += (dx / d) * f * 3 + mouse.vy * 0.04 * f;
      }
    }
    V.x = vx; V.y = vy;
    return V;
  }

  function spawn(p, anywhere) {
    p.x = Math.random() * W;
    p.y = Math.random() * H;
    p.life = anywhere ? rand(0, 160) : rand(50, 170);
    p.w = rand(1.3, 3.8) * Math.max(0.75, U / 1300);
    p.c = colorAt(p.x, p.y);
    return p;
  }

  function buildBase() {
    base.width = W; base.height = H;
    const g = bctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0a1a45');
    g.addColorStop(0.45, '#163a80');
    g.addColorStop(0.8, '#1d4a8e');
    g.addColorStop(1, '#14306a');
    bctx.fillStyle = g;
    bctx.fillRect(0, 0, W, H);
    // a dense underpainting of short dabs that follow the currents
    bctx.lineCap = 'round';
    const n = Math.round((W * H) / 380);
    for (let i = 0; i < n; i++) {
      const x = Math.random() * W, y = Math.random() * H;
      const v = field(x, y);
      const m = Math.hypot(v.x, v.y) + 0.001;
      const len = rand(6, 16) * Math.max(0.8, U / 1300);
      bctx.strokeStyle = colorAt(x, y);
      bctx.globalAlpha = 0.55;
      bctx.lineWidth = rand(1.5, 3.5);
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + (v.x / m) * len, y + (v.y / m) * len);
      bctx.stroke();
    }
    bctx.globalAlpha = 1;
  }

  /* --- landscape --- */
  const farY = (x, w, h) => h * (0.36 - 0.26 * smooth(0.45, 1, x / w) + 0.07 * Math.sin((x / w) * 7 + 0.6) + 0.025 * Math.sin((x / w) * 23));
  const nearY = (x, w, h) => h * (0.6 + 0.07 * Math.sin((x / w) * 4.2 + 1) + 0.02 * Math.sin((x / w) * 17));
  function smooth(a, b, v) { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }

  function hatchHill(c, w, h, yFn, fill, strokes, density) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, yFn(x, w, h));
    c.lineTo(w, h);
    c.closePath();
    c.fill();
    c.lineCap = 'round';
    const n = Math.round(w * density);
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w;
      const top = yFn(x, w, h);
      const y = top + Math.pow(Math.random(), 1.4) * (h - top);
      const slope = (yFn(x + 4, w, h) - yFn(x - 4, w, h)) / 8;
      const len = rand(8, 18);
      const a = Math.atan(slope) + rand(-0.25, 0.25);
      c.strokeStyle = pick(strokes);
      c.lineWidth = rand(1.5, 3.2);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      c.stroke();
    }
  }

  function buildLand() {
    const w = W, h = landH;
    land.width = w; land.height = h;
    const c = lctx;
    c.clearRect(0, 0, w, h);
    hatchHill(c, w, h, farY, '#1b3466', ['#2b4f8e', '#3d66a8', '#20407a', '#5a86c0', '#4a77b5'], 1.6);
    hatchHill(c, w, h, nearY, '#112654', ['#1f3d7a', '#2c5296', '#3b6f8f', '#2a5a6a', '#18346a'], 2.2);

    // village
    windows = [];
    const houses = Math.max(12, Math.round(w / 55));
    for (let k = 0; k < houses; k++) {
      const hx = w * (0.30 + (k / houses) * 0.62) + rand(-6, 6);
      const hw = w * rand(0.016, 0.028);
      const hh = hw * rand(0.55, 1.0);
      const by = nearY(hx, w, h) + h * rand(0.04, 0.16);
      c.fillStyle = '#0d1c40';
      c.fillRect(hx, by - hh, hw, hh);
      c.fillStyle = '#1c2f61';
      c.beginPath();
      c.moveTo(hx - 2, by - hh);
      c.lineTo(hx + hw * rand(0.3, 0.7), by - hh - hw * rand(0.3, 0.6));
      c.lineTo(hx + hw + 2, by - hh);
      c.closePath();
      c.fill();
      c.strokeStyle = '#3a5a9a';
      c.lineWidth = 1.5;
      c.stroke();
      const nw = Math.random() < 0.65 ? (Math.random() < 0.4 ? 2 : 1) : 0;
      for (let i = 0; i < nw; i++) {
        windows.push({ x: hx + hw * rand(0.15, 0.7), y: by - hh * rand(0.35, 0.8), s: Math.max(2.5, hw * 0.2), ph: rand(0, TAU) });
      }
    }
    // church with its tall spire
    const cx = w * 0.56, cb = nearY(cx, w, h) + h * 0.1;
    const cw = w * 0.03;
    c.fillStyle = '#0e1d44';
    c.fillRect(cx, cb - cw * 0.9, cw * 1.6, cw * 0.9);
    c.fillRect(cx + cw * 0.2, cb - cw * 1.5, cw * 0.5, cw * 0.7);
    c.beginPath();
    c.moveTo(cx + cw * 0.15, cb - cw * 1.5);
    c.lineTo(cx + cw * 0.45, cb - cw * 4.2);
    c.lineTo(cx + cw * 0.75, cb - cw * 1.5);
    c.closePath();
    c.fill();
    c.strokeStyle = '#4b6fb0';
    c.lineWidth = 1.5;
    c.stroke();
    windows.push({ x: cx + cw * 0.9, y: cb - cw * 0.55, s: Math.max(3, cw * 0.18), ph: 1 });

    // dark foreground shrubs
    hatchHill(c, w, h, (x) => h * (0.9 + 0.04 * Math.sin(x / 37)), '#0b1838', ['#16305e', '#1e3a52', '#10284a'], 0.9);
    // melt the bottom edge into the page so there is no seam
    const fade = c.createLinearGradient(0, h * 0.8, 0, h);
    fade.addColorStop(0, 'rgba(7,15,40,0)');
    fade.addColorStop(1, 'rgba(7,15,40,0.92)');
    c.fillStyle = fade;
    c.fillRect(0, h * 0.8, w, h * 0.2);

    // cypress flame tongues (animated each frame, seeded here)
    tongues = [];
    for (let i = 0; i < 90; i++) {
      tongues.push({
        v: Math.pow(Math.random(), 0.85) * 0.94,
        off: rand(-0.85, 0.85),
        len: rand(0.04, 0.1),
        bend: rand(-0.9, 0.9),
        col: pick(['#3a4a1c', '#2e3b1c', '#4a3a1a', '#5d4a1e', '#1f2a14', '#46561f', '#6b5222']),
        w: rand(1.6, 3.6),
      });
    }
  }

  function drawCypress(c, bx, by, hgt, wid, time) {
    const sway = (v) => Math.sin(time * 0.9 + v * 3) * wid * 0.14 * v * v + Math.sin(time * 1.7 + v * 9) * wid * 0.05 * v;
    // flame-like silhouette: a tapering body with lobes that flicker upward
    const half = (v, k) => wid * k * 0.5 * Math.pow(1 - v, 0.7) *
      (0.62 + 0.38 * Math.abs(Math.sin(v * 22 + k * 3 - time * 0.6)));
    const layers = [['#0c0a07', 1.0], ['#16130c', 0.8], ['#22200f', 0.58], ['#2f2a12', 0.34]];
    for (const [col, k] of layers) {
      c.fillStyle = col;
      c.beginPath();
      const steps = 28;
      for (let i = 0; i <= steps; i++) {
        const v = i / steps;
        const x = bx + sway(v) - half(v, k);
        const y = by - v * hgt;
        if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const v = i / steps;
        c.lineTo(bx + sway(v) + half(v, k), by - v * hgt);
      }
      c.closePath();
      c.fill();
    }
    c.lineCap = 'round';
    for (const tg of tongues) {
      const v = tg.v;
      const x0 = bx + sway(v) + tg.off * half(v, 1);
      const y0 = by - v * hgt;
      const v1 = Math.min(1, v + tg.len);
      const x1 = bx + sway(v1) + tg.off * half(v1, 0.8);
      const y1 = by - v1 * hgt;
      c.strokeStyle = tg.col;
      c.lineWidth = tg.w * Math.max(0.8, U / 1300);
      c.beginPath();
      c.moveTo(x0, y0);
      c.quadraticCurveTo((x0 + x1) / 2 + tg.bend * wid * 0.2, (y0 + y1) / 2, x1, y1);
      c.stroke();
    }
  }

  /* --- setup --- */
  function resize(force) {
    const w = window.innerWidth, h = window.innerHeight;
    // mobile URL bars change height constantly; only rebuild on real changes
    if (!force && w === lastW && Math.abs(h - lastH) < 140) return;
    lastW = w; lastH = h;
    W = w; H = h;
    U = Math.sqrt(W * H);
    DPR = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    paint.width = W; paint.height = H;

    buildBase();
    pctx.drawImage(base, 0, 0);

    const heroH = hero ? hero.offsetHeight : H;
    landH = Math.round(heroH * 0.42);
    buildLand();

    const n = Math.round(Math.min(2400, Math.max(450, (W * H) / 850)));
    particles = [];
    for (let i = 0; i < n; i++) particles.push(spawn({}, true));
  }

  const speed = () => 0.42 * Math.max(0.7, U / 1000);

  function stepParticles(dt) {
    // fade the paint slowly back toward the underpainting: trails become brushstrokes
    pctx.globalAlpha = 0.035 * dt;
    pctx.drawImage(base, 0, 0);
    pctx.globalAlpha = 0.8;
    pctx.lineCap = 'round';
    const sp = speed() * dt;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      pctx.strokeStyle = p.c;
      pctx.lineWidth = p.w;
      pctx.beginPath();
      pctx.moveTo(p.x, p.y);
      for (let k = 0; k < 2; k++) {
        const v = field(p.x, p.y);
        p.x += v.x * sp;
        p.y += v.y * sp;
        pctx.lineTo(p.x, p.y);
      }
      pctx.stroke();
      p.life -= dt;
      if (p.life <= 0 || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) spawn(p, false);
    }
    pctx.globalAlpha = 1;
  }

  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(paint, 0, 0, W, H);

    for (let i = 0; i < STARS.length; i++) {
      const s = STARS[i];
      drawStar(ctx, s.x * W, s.y * H, s.r * U, t, i);
    }
    drawMoon(ctx, MOON.x * W, MOON.y * H, MOON.r * U, t);

    // landscape belongs to the hero, so it scrolls away with it
    if (hero) {
      const heroBottom = hero.offsetTop + hero.offsetHeight - window.scrollY;
      if (heroBottom > 0) {
        const top = heroBottom - landH;
        ctx.drawImage(land, 0, top, W, landH);
        for (const wdw of windows) {
          ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 2.2 + wdw.ph) * Math.sin(t * 0.7 + wdw.ph * 2);
          ctx.fillStyle = '#ffd95e';
          ctx.fillRect(wdw.x, top + wdw.y, wdw.s, wdw.s);
        }
        ctx.globalAlpha = 1;
        const heroH = hero.offsetHeight;
        const cyW = Math.max(70, Math.min(W * 0.11, 190));
        drawCypress(ctx, Math.max(cyW * 0.6, W * 0.09), heroBottom + 6, heroH * 0.7, cyW, t);
      }
    }
  }

  function loop(now) {
    const dt = Math.min(3, (now - lastNow) / 16.667);
    lastNow = now;
    t += dt / 60;
    if (mouse.active && now > mouse.until) mouse.active = false;
    stepParticles(dt);
    render();
    requestAnimationFrame(loop);
  }

  window.addEventListener('pointermove', (e) => {
    mouse.vx = e.clientX - mouse.x;
    mouse.vy = e.clientY - mouse.y;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
    mouse.until = performance.now() + 900;
  }, { passive: true });

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { resize(false); if (reduceMotion) render(); }, 150);
  });

  resize(true);
  if (reduceMotion) {
    for (let i = 0; i < 40; i++) stepParticles(1);
    render();
    window.addEventListener('scroll', render, { passive: true });
  } else {
    requestAnimationFrame((now) => { lastNow = now; requestAnimationFrame(loop); });
  }
})();
