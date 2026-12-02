/* ==========================================================
   voyage.js — "Row the Rhône"
   Vincent rows a little boat under a starry sky. The boat
   follows the mouse (or a tap); rowing up to a lantern lights
   it and opens a chapter of the portfolio.
   ========================================================== */
(function () {
  'use strict';

  const wrap = document.getElementById('voyage');
  const canvas = document.getElementById('voyage-canvas');
  if (!wrap || !canvas) return;
  const ctx = canvas.getContext('2d');
  const VG = window.VG;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const ui = {
    count: document.getElementById('voyage-count'),
    total: document.getElementById('voyage-total'),
    hint: document.getElementById('voyage-hint'),
    reset: document.getElementById('voyage-reset'),
    card: document.getElementById('voyage-card'),
    meta: document.getElementById('voyage-card-meta'),
    title: document.getElementById('voyage-card-title'),
    body: document.getElementById('voyage-card-body'),
    link: document.getElementById('voyage-card-link'),
  };

  // x: 0..1 across the river, y: 0..1 from the far bank to the near edge
  const LANTERNS = [
    { label: 'Who am I?', meta: 'PhD researcher', title: 'Nafiz Ahmed',
      body: 'I study what happens inside neural networks. Interpretability is my main line of work, after a few years building production ML systems.',
      x: 0.22, y: 0.30 },
    { label: 'INQUIRE Lab', meta: 'Aug 2026 – Present · University of Oklahoma', title: 'PhD Student & GRA · INQUIRE Lab',
      body: 'Graduate Research Assistant at the INQUIRE Lab, University of Oklahoma, working on interpretability.',
      x: 0.40, y: 0.55 },
    { label: 'Periscopelabs', meta: 'Oct 2025 – May 2026', title: 'ML Engineer · Periscopelabs',
      body: 'Early-warning defaulter prediction for DBH Bank (XGBoost, Prophet, Vue.js), a Bengali legal RAG pipeline and multi-agent systems with LangChain, CrewAI and n8n.',
      x: 0.32, y: 0.78 },
    { label: 'ELITE Lab', meta: 'Sep 2025 – May 2026 · New York (remote)', title: 'Researcher · ELITE Lab',
      body: 'Three papers on computer vision + LLMs. 92.72% Dice on retinal vessel segmentation and a custom YOLOv12 at 94.35% mAP@50.',
      x: 0.52, y: 0.24 },
    { label: 'MetroSofts', meta: 'Jan 2024 – Oct 2025 · Stockholm (remote)', title: 'ML Engineer · MetroSofts',
      body: 'A dual-YOLOv5n pipeline at 87% accuracy and 120 FPS, a LLaVA-NeXT UI annotation system and a Rasa digital-twin agent.',
      x: 0.60, y: 0.70 },
    { label: 'Legal RAG', meta: 'Featured project', title: 'Bengali Legal RAG',
      body: '50K+ Bengali legal documents: YOLOv8 layout detection, ChromaDB retrieval and GPT-4 generation.',
      link: 'https://huggingface.co/spaces/Suzera1n/ScoBoba', x: 0.76, y: 0.36 },
    { label: 'Papers', meta: '2 published · 2 under review · 1 ongoing', title: 'Publications',
      body: 'Including Deep Learning-Based NLP in Human-Agent Interaction (Elsevier NLP Journal, 2024).',
      link: '#letters-section', x: 0.88, y: 0.74 },
    { label: 'AIUB', meta: 'B.Sc. in CSE', title: 'American International University-Bangladesh',
      body: 'CGPA 3.93 / 4.00, top 2% of the class, Magna Cum Laude and 4× Dean\'s List.',
      x: 0.26, y: 0.94 },
  ];

  let W = 0, H = 0, DPR = 1, S = 1, HZ = 0;
  let bg = document.createElement('canvas');
  let bgc = bg.getContext('2d');
  let waterStrokes = [], lights = [], dipper = [], ripples = [], sparks = [];
  let t = 0, lastNow = 0, running = false, visible = false;
  let lit = 0, finished = false, activeIdx = -1, started = false;

  const boat = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, phase: 0, tilt: 0 };
  const target = { x: 0, y: 0 };

  ui.total.textContent = LANTERNS.length;

  /* ---------- layout ---------- */
  function waterY(v) { return HZ + (H - HZ) * v; }
  function depth(y) { return 0.62 + 0.38 * clamp((y - HZ) / (H - HZ), 0, 1); }

  function resize() {
    const rect = wrap.getBoundingClientRect();
    W = Math.round(rect.width);
    H = Math.round(clamp(W * 0.56, 440, 720));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.height = H + 'px';
    wrap.style.height = H + 'px';
    S = clamp(Math.min(W / 1000, H / 560), 0.5, 1.35);
    HZ = H * 0.40;
    buildScene();
    if (!started) {
      boat.x = W * 0.07 + 60 * S;
      boat.y = waterY(0.72);
      target.x = boat.x; target.y = boat.y;
    }
    boat.x = clamp(boat.x, 0, W);
    boat.y = clamp(boat.y, minBoatY(), maxBoatY());
    if (!running) draw();
  }
  const minBoatY = () => waterY(0.16);
  const maxBoatY = () => H - 26 * S;

  function buildScene() {
    bg.width = W; bg.height = H;
    const c = bgc;
    // sky
    let g = c.createLinearGradient(0, 0, 0, HZ);
    g.addColorStop(0, '#0b1a47');
    g.addColorStop(0.7, '#1a3e82');
    g.addColorStop(1, '#2a5a94');
    c.fillStyle = g;
    c.fillRect(0, 0, W, HZ);
    c.lineCap = 'round';
    for (let i = 0; i < (W * HZ) / 260; i++) {
      const x = Math.random() * W, y = Math.random() * HZ;
      const a = 0.35 * Math.sin(x / 90 + y / 40) + rand(-0.3, 0.3);
      const len = rand(6, 15);
      c.strokeStyle = pick(['#14306e', '#1d4088', '#28529c', '#3767ad', '#4778b8', '#2f8090']);
      c.globalAlpha = 0.6;
      c.lineWidth = rand(1.5, 3);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      c.stroke();
    }
    c.globalAlpha = 1;
    // a scatter of tiny stars painted in
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * W, y = Math.random() * HZ * 0.85;
      const r = rand(1, 2.4) * S;
      c.fillStyle = 'rgba(255,240,180,0.18)';
      c.beginPath(); c.arc(x, y, r * 3, 0, TAU); c.fill();
      c.fillStyle = '#fff3c4';
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    // far bank: a strip of land and the town
    c.fillStyle = '#152a5c';
    c.fillRect(0, HZ - 10 * S, W, 14 * S);
    let x = 0;
    while (x < W) {
      const bw = rand(18, 46) * S, bh = rand(10, 34) * S;
      c.fillStyle = pick(['#0b1636', '#0e1b40', '#101f48']);
      c.fillRect(x, HZ - 6 * S - bh, bw, bh + 6 * S);
      if (Math.random() < 0.18) c.fillRect(x + bw * 0.4, HZ - 6 * S - bh - 18 * S, 5 * S, 18 * S);
      x += bw + rand(0, 10) * S;
    }
    // water base
    g = c.createLinearGradient(0, HZ, 0, H);
    g.addColorStop(0, '#24508f');
    g.addColorStop(0.35, '#1b3f7c');
    g.addColorStop(1, '#0d2253');
    c.fillStyle = g;
    c.fillRect(0, HZ, W, H - HZ);

    // gas lights along the far bank
    lights = [];
    const nl = Math.max(8, Math.round(W / 70));
    for (let i = 0; i < nl; i++) {
      lights.push({ x: (i + rand(0.15, 0.85)) * (W / nl), y: HZ - rand(4, 14) * S, col: pick(['#f7c548', '#f39a3a', '#ffd86b']), ph: rand(0, TAU) });
    }
    for (const l of lights) {
      const gl = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, 14 * S);
      gl.addColorStop(0, 'rgba(255,220,120,0.9)');
      gl.addColorStop(1, 'rgba(255,190,80,0)');
      c.fillStyle = gl;
      c.beginPath(); c.arc(l.x, l.y, 14 * S, 0, TAU); c.fill();
      c.fillStyle = '#fff2b0';
      c.beginPath(); c.arc(l.x, l.y, 2.2 * S, 0, TAU); c.fill();
    }

    // the Big Dipper, as in Starry Night Over the Rhône
    const D = [[0.30, 0.16], [0.37, 0.12], [0.44, 0.15], [0.51, 0.20], [0.55, 0.36], [0.65, 0.38], [0.68, 0.22]];
    dipper = D.map(([u, v], i) => ({ x: u * W, y: v * HZ, r: (i === 3 ? 9 : 11) * S }));

    // animated water strokes
    waterStrokes = [];
    const n = Math.round((W * (H - HZ)) / 1500);
    for (let i = 0; i < n; i++) {
      const v = Math.pow(Math.random(), 0.8);
      waterStrokes.push({
        x: Math.random() * W, v,
        len: rand(14, 42) * S * (0.4 + v),
        w: rand(1.5, 3.6) * S * (0.5 + v * 0.7),
        sp: rand(4, 14) * (0.4 + v),
        ph: rand(0, TAU),
        col: Math.random() < 0.06 ? '#9cc6e6' : pick(['#2a5aa0', '#3b72b8', '#18396f', '#4c88c8', '#2b6a8a', '#204b8c']),
      });
    }
  }

  /* ---------- Vincent and his boat (local units, waterline at y=0) ---------- */
  function strokes(c, list, w) {
    c.lineCap = 'round';
    c.lineWidth = w;
    for (const [col, x1, y1, x2, y2] of list) {
      c.strokeStyle = col;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
  }

  const HULL_STROKES = [
    ['#b86a30', -60, -6, -20, -4], ['#b86a30', 0, -5, 50, -8], ['#6b3517', -50, 8, 10, 10],
    ['#c27a3a', 20, 3, 66, -2], ['#6b3517', -30, 16, 30, 17],
  ];
  const SMOCK_STROKES = [
    ['#4f86cf', -24, -52, -22, -20], ['#1e447f', -14, -54, -12, -18], ['#5f95d8', -4, -54, -2, -22],
    ['#24508f', 6, -50, 8, -18], ['#7aa9e0', -18, -40, -8, -38],
  ];
  const BEARD_STROKES = [
    ['#e8893a', -24, -78, -20, -64], ['#a8431c', -16, -66, -12, -56], ['#f09a48', -8, -64, -6, -56],
    ['#c4521f', 0, -72, -2, -60], ['#e8893a', 4, -80, 2, -68],
  ];

  function drawVincentBoat(c, phase, speed, time) {
    const row = Math.sin(phase);

    // the oar (behind the hull)
    const P = { x: 22, y: -14 };
    const th = 2.25 + 0.42 * row;
    const blade = { x: P.x + Math.cos(th) * 84, y: P.y + Math.sin(th) * 84 };
    const handle = { x: P.x - Math.cos(th) * 30, y: P.y - Math.sin(th) * 30 };
    c.strokeStyle = '#9a6430';
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.beginPath(); c.moveTo(handle.x, handle.y); c.lineTo(blade.x, blade.y); c.stroke();
    c.save();
    c.translate(blade.x, blade.y);
    c.rotate(th);
    c.fillStyle = '#c08040';
    c.beginPath(); c.ellipse(-6, 0, 14, 5.5, 0, 0, TAU); c.fill();
    c.restore();

    // hull
    const hg = c.createLinearGradient(0, -20, 0, 26);
    hg.addColorStop(0, '#a85d2a');
    hg.addColorStop(1, '#5a2c12');
    c.fillStyle = hg;
    c.beginPath();
    c.moveTo(-84, -16);
    c.quadraticCurveTo(-74, 22, -32, 26);
    c.lineTo(36, 26);
    c.quadraticCurveTo(78, 20, 92, -20);
    c.quadraticCurveTo(4, -12, -84, -16);
    c.closePath();
    c.fill();
    strokes(c, HULL_STROKES, 2.6);
    c.strokeStyle = '#e0a052';
    c.lineWidth = 4;
    c.beginPath(); c.moveTo(-84, -16); c.quadraticCurveTo(4, -12, 92, -20); c.stroke();

    // a little easel at the stern with tonight's painting
    c.strokeStyle = '#7a4a20';
    c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(-66, -16); c.lineTo(-60, -58); c.moveTo(-50, -16); c.lineTo(-58, -58); c.stroke();
    c.fillStyle = '#e9dcb4';
    c.fillRect(-74, -60, 28, 24);
    c.fillStyle = '#1f3f8f';
    c.fillRect(-72, -58, 24, 20);
    c.strokeStyle = '#9cc4e4';
    c.lineWidth = 1.6;
    c.beginPath(); c.arc(-62, -50, 5, 0.5, 5.2); c.stroke();
    c.fillStyle = '#f6d65a';
    c.beginPath(); c.arc(-52, -54, 2.6, 0, TAU); c.fill();
    c.fillStyle = '#2a1a10';
    c.beginPath(); c.moveTo(-70, -38); c.quadraticCurveTo(-68, -50, -66, -38); c.fill();

    // Vincent: body in his blue smock
    const lean = row * 2.5;
    c.save();
    c.translate(lean, 0);
    c.fillStyle = '#2d5ea8';
    c.beginPath();
    c.moveTo(-32, -15);
    c.quadraticCurveTo(-34, -46, -24, -58);
    c.quadraticCurveTo(-10, -64, 4, -58);
    c.quadraticCurveTo(12, -40, 12, -15);
    c.closePath();
    c.fill();
    strokes(c, SMOCK_STROKES, 2.4);

    // head
    c.fillStyle = '#eab48a';
    c.fillRect(-14, -66, 9, 8);
    c.beginPath(); c.ellipse(-9, -80, 15, 17, 0, 0, TAU); c.fill();
    c.fillStyle = '#d9996e';
    c.beginPath(); c.ellipse(4, -78, 3, 4, 0, 0, TAU); c.fill(); // nose
    // ear
    c.fillStyle = '#e2a57c';
    c.beginPath(); c.ellipse(-22, -79, 3, 5, 0, 0, TAU); c.fill();
    // beard & hair
    c.fillStyle = '#cf5f28';
    c.beginPath();
    c.moveTo(-24, -82);
    c.quadraticCurveTo(-26, -60, -10, -55);
    c.quadraticCurveTo(4, -56, 7, -72);
    c.quadraticCurveTo(-2, -66, -8, -68);
    c.quadraticCurveTo(-16, -68, -20, -80);
    c.closePath();
    c.fill();
    strokes(c, BEARD_STROKES, 2);
    c.fillStyle = '#d8692c';
    c.beginPath(); c.ellipse(-20, -86, 6, 7, -0.3, 0, TAU); c.fill();
    // eyes and brow
    c.fillStyle = '#1d3a3a';
    c.beginPath(); c.arc(-6, -83, 1.9, 0, TAU); c.arc(2.5, -83, 1.7, 0, TAU); c.fill();
    c.strokeStyle = '#b8521f';
    c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(-9, -87.5); c.lineTo(-3, -88); c.moveTo(0, -88); c.lineTo(5, -87.5); c.stroke();

    // pipe and drifting smoke
    c.strokeStyle = '#4a2a14';
    c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(2, -66); c.lineTo(13, -63); c.stroke();
    c.fillStyle = '#5a3418';
    c.fillRect(12, -70, 5, 7);
    for (let i = 0; i < 3; i++) {
      const k = (time * 0.45 + i / 3) % 1;
      c.fillStyle = 'rgba(220,228,240,' + (0.45 * (1 - k)).toFixed(3) + ')';
      c.beginPath();
      c.arc(15 + Math.sin(k * 5 + i) * 5 - k * 8, -74 - k * 34, 2.5 + k * 6, 0, TAU);
      c.fill();
    }

    // straw hat
    c.save();
    c.translate(-9, -94);
    c.rotate(-0.06 + row * 0.03);
    c.fillStyle = '#e3b93e';
    c.beginPath(); c.ellipse(0, 0, 30, 7, 0, 0, TAU); c.fill();
    c.fillStyle = '#f0cf5a';
    c.beginPath();
    c.moveTo(-15, 0);
    c.quadraticCurveTo(-16, -18, 0, -18);
    c.quadraticCurveTo(16, -18, 15, 0);
    c.closePath();
    c.fill();
    c.fillStyle = '#2f4f8f';
    c.fillRect(-15, -5, 30, 4);
    strokes(c, [['#c99a2a', -24, 2, -10, 1], ['#c99a2a', 8, 1, 24, 2], ['#f8e08a', -8, -14, -4, -6], ['#c99a2a', 4, -15, 7, -7]], 1.6);
    c.restore();

    // arm reaching for the oar
    const sh = { x: -4, y: -52 };
    const hx = handle.x - lean, hy = handle.y;
    const ex = (sh.x + hx) / 2 + 2, ey = Math.max(sh.y, hy) + 9;
    c.strokeStyle = '#2a5598';
    c.lineWidth = 8;
    c.beginPath(); c.moveTo(sh.x, sh.y); c.quadraticCurveTo(ex, ey, hx, hy); c.stroke();
    c.fillStyle = '#eab48a';
    c.beginPath(); c.arc(hx, hy, 4.6, 0, TAU); c.fill();
    c.restore();
  }

  /* ---------- the lanterns ---------- */
  function lanternPos(L) {
    return { x: L.x * W, y: waterY(L.y) + Math.sin(t * 1.4 + L.x * 9) * 3 * S };
  }

  function drawLantern(c, L, i) {
    const p = lanternPos(L);
    const d = depth(p.y) * S;
    const glowR = (L.lit ? 70 : 34) * d * (1 + 0.08 * Math.sin(t * 3 + i));

    // reflection streak
    c.lineCap = 'round';
    for (let j = 0; j < 6; j++) {
      c.strokeStyle = L.lit ? 'rgba(250,205,90,' + (0.5 - j * 0.07) + ')' : 'rgba(240,170,80,' + (0.22 - j * 0.03) + ')';
      c.lineWidth = 3 * d;
      const yy = p.y + (14 + j * 9) * d;
      const ww = (12 - j) * d;
      const off = Math.sin(t * 2 + j + i) * 3 * d;
      c.beginPath(); c.moveTo(p.x - ww + off, yy); c.lineTo(p.x + ww + off, yy); c.stroke();
    }

    const g = c.createRadialGradient(p.x, p.y - 22 * d, 0, p.x, p.y - 22 * d, glowR);
    g.addColorStop(0, L.lit ? 'rgba(255,230,140,0.75)' : 'rgba(255,190,90,0.45)');
    g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(p.x, p.y - 22 * d, glowR, 0, TAU); c.fill();

    // float, pole and lantern
    c.fillStyle = '#5e3216';
    c.beginPath(); c.ellipse(p.x, p.y, 15 * d, 5 * d, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3a220f';
    c.lineWidth = 2.5 * d;
    c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x, p.y - 30 * d); c.stroke();
    c.fillStyle = '#2a1a10';
    c.fillRect(p.x - 7 * d, p.y - 34 * d, 14 * d, 3 * d);
    c.fillStyle = L.lit ? '#ffe27a' : '#a8742e';
    c.fillRect(p.x - 6 * d, p.y - 31 * d, 12 * d, 15 * d);
    c.strokeStyle = '#2a1a10';
    c.lineWidth = 1.5 * d;
    c.strokeRect(p.x - 6 * d, p.y - 31 * d, 12 * d, 15 * d);

    if (L.lit) VG.drawStar(c, p.x, p.y - 24 * d, 6 * d, t, i);

    // label
    c.font = 'bold ' + Math.round(clamp(20 * d, 14, 26)) + 'px Caveat, cursive';
    c.textAlign = 'center';
    c.fillStyle = 'rgba(8,16,40,0.55)';
    c.fillText(L.label, p.x + 1, p.y - 42 * d + 1);
    c.fillStyle = L.lit ? '#ffe9a6' : '#e8eefc';
    c.fillText(L.label, p.x, p.y - 42 * d);
  }

  /* ---------- frame ---------- */
  function update(dt) {
    // steer toward the target
    const dx = target.x - boat.x, dy = target.y - boat.y;
    const dist = Math.hypot(dx, dy);
    const maxSp = 240 * S;
    let dvx = 0, dvy = 0;
    if (dist > 6) {
      const sp = Math.min(maxSp, dist * 2.2);
      dvx = (dx / dist) * sp;
      dvy = (dy / dist) * sp * 0.7;
    }
    const k = Math.min(1, dt * 2.6);
    boat.vx += (dvx - boat.vx) * k;
    boat.vy += (dvy - boat.vy) * k;
    boat.x = clamp(boat.x + boat.vx * dt, 20 * S, W - 20 * S);
    boat.y = clamp(boat.y + boat.vy * dt, minBoatY(), maxBoatY());
    const speed = Math.hypot(boat.vx, boat.vy);
    if (Math.abs(boat.vx) > 10) boat.dir = boat.vx > 0 ? 1 : -1;
    boat.phase += dt * (1.2 + speed / 38);
    boat.tilt += ((boat.vx / maxSp) * 0.06 * boat.dir - boat.tilt) * k;

    // wake
    if (speed > 20 && Math.random() < dt * (4 + speed / 30)) {
      ripples.push({ x: boat.x - boat.dir * 60 * S * depth(boat.y), y: boat.y + 4 * S, r: 6 * S, life: 1 });
    }
    if (Math.random() < dt * 0.8) ripples.push({ x: boat.x + rand(-30, 30) * S, y: boat.y + 6 * S, r: 4 * S, life: 0.8 });
    for (const r of ripples) { r.r += dt * 26 * S; r.life -= dt * 0.7; }
    ripples = ripples.filter((r) => r.life > 0);
    for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt; s.life -= dt * 0.8; }
    sparks = sparks.filter((s) => s.life > 0);

    // lanterns
    let near = -1, best = Infinity;
    LANTERNS.forEach((L, i) => {
      const p = lanternPos(L);
      const d = Math.hypot(p.x - boat.x, p.y - boat.y);
      if (d < best) { best = d; near = i; }
    });
    const reach = 70 * S;
    if (near >= 0 && best < reach) {
      const L = LANTERNS[near];
      if (!L.lit) {
        L.lit = true;
        lit++;
        ui.count.textContent = lit;
        const p = lanternPos(L);
        for (let i = 0; i < 26; i++) {
          const a = rand(0, TAU), v = rand(40, 160) * S;
          sparks.push({ x: p.x, y: p.y - 24 * S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * S, life: 1, c: pick(['#ffe27a', '#f6d65a', '#fff2b8', '#9cc4e4']) });
        }
        if (lit === LANTERNS.length) finished = true;
      }
      if (activeIdx !== near) showCard(near);
    } else if (activeIdx >= 0 && best > reach * 1.7) {
      hideCard();
    }
  }

  function draw() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.drawImage(bg, 0, 0, W, H);

    dipper.forEach((s, i) => VG.drawStar(ctx, s.x, s.y, s.r, t, i + 3));

    // reflections of the gas lights, trembling on the water
    ctx.lineCap = 'round';
    for (const l of lights) {
      for (let j = 0; j < 12; j++) {
        const yy = HZ + 6 * S + j * (H - HZ) * 0.04;
        const len = (16 - j * 0.8) * S;
        const off = Math.sin(t * 1.6 + j * 0.9 + l.ph) * (3 + j * 1.3) * S;
        ctx.strokeStyle = j % 2 ? l.col : '#ffe9a0';
        ctx.globalAlpha = (1 - j / 12) * 0.8;
        ctx.lineWidth = 3.2 * S;
        ctx.beginPath(); ctx.moveTo(l.x - len / 2 + off, yy); ctx.lineTo(l.x + len / 2 + off, yy); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // moving brushstrokes on the river
    for (const s of waterStrokes) {
      const span = W + s.len * 2;
      const x = ((s.x + t * s.sp) % span + span) % span - s.len;
      const y = waterY(0.03 + s.v * 0.97) + Math.sin(t * 1.2 + s.ph) * 2 * S;
      ctx.strokeStyle = s.col;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = s.w;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s.len, y + Math.sin(s.ph) * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // ripples
    for (const r of ripples) {
      ctx.strokeStyle = 'rgba(190,220,245,' + (r.life * 0.45).toFixed(3) + ')';
      ctx.lineWidth = 2 * S;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, TAU); ctx.stroke();
    }

    // lanterns and the boat, back-to-front so nearer things overlap
    const things = LANTERNS.map((L, i) => ({ y: lanternPos(L).y, fn: () => drawLantern(ctx, L, i) }));
    things.push({ y: boat.y, fn: drawBoat });
    things.sort((a, b) => a.y - b.y).forEach((o) => o.fn());

    // sparks
    for (const s of sparks) {
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.fillStyle = s.c;
      ctx.beginPath(); ctx.arc(s.x, s.y, 2.4 * S, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawBoat() {
    const d = depth(boat.y) * S * 0.95;
    const bob = Math.sin(t * 2.1) * 2.5 * S;
    const speed = Math.hypot(boat.vx, boat.vy);

    // reflection
    ctx.save();
    ctx.translate(boat.x, boat.y + 6 * d);
    ctx.scale(boat.dir * d, -0.4 * d);
    ctx.globalAlpha = 0.18;
    ctx.beginPath(); ctx.rect(-130, -200, 260, 200); ctx.clip();
    drawVincentBoat(ctx, boat.phase, speed, t);
    ctx.restore();
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(boat.x, boat.y + bob);
    ctx.rotate(boat.tilt + Math.sin(t * 1.7) * 0.02);
    ctx.scale(boat.dir * d, d);
    ctx.beginPath(); ctx.rect(-140, -220, 280, 226); ctx.clip(); // hide what is under the water
    drawVincentBoat(ctx, boat.phase, speed, t);
    ctx.restore();

    // waterline foam
    ctx.strokeStyle = 'rgba(200,225,245,0.55)';
    ctx.lineWidth = 2.5 * S;
    ctx.lineCap = 'round';
    for (let i = -3; i <= 3; i++) {
      const x = boat.x + i * 22 * d + Math.sin(t * 3 + i) * 3;
      ctx.beginPath(); ctx.moveTo(x - 7 * d, boat.y + bob + 7 * d); ctx.lineTo(x + 7 * d, boat.y + bob + 7 * d); ctx.stroke();
    }
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - lastNow) / 1000);
    lastNow = now;
    t += dt;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  function start() {
    if (running) return;
    running = true;
    lastNow = performance.now();
    requestAnimationFrame(loop);
  }
  function stop() { running = false; }

  /* ---------- the card ---------- */
  function showCard(i) {
    activeIdx = i;
    const L = LANTERNS[i];
    ui.meta.textContent = finished ? 'Every lantern on the river is lit ✦' : L.meta;
    ui.title.textContent = L.title;
    ui.body.textContent = L.body;
    if (L.link) {
      ui.link.hidden = false;
      ui.link.href = L.link;
      ui.link.target = L.link.startsWith('#') ? '_self' : '_blank';
    } else {
      ui.link.hidden = true;
    }
    ui.card.hidden = false;
    ui.card.classList.remove('show');
    void ui.card.offsetWidth;
    ui.card.classList.add('show');
  }
  function hideCard() {
    activeIdx = -1;
    ui.card.classList.remove('show');
    ui.card.hidden = true;
  }

  /* ---------- input ---------- */
  function setTarget(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    target.x = clamp(clientX - r.left, 20 * S, W - 20 * S);
    target.y = clamp(clientY - r.top, minBoatY(), maxBoatY());
    if (!started) {
      started = true;
      ui.hint.classList.add('gone');
    }
  }
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') setTarget(e.clientX, e.clientY); });
  canvas.addEventListener('pointerdown', (e) => setTarget(e.clientX, e.clientY));
  canvas.addEventListener('keydown', (e) => {
    const step = 50 * S;
    const map = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    const m = map[e.key];
    if (!m) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    setTarget(r.left + target.x + m[0], r.top + target.y + m[1]);
  });

  ui.reset.addEventListener('click', () => {
    LANTERNS.forEach((L) => { L.lit = false; });
    lit = 0;
    finished = false;
    ui.count.textContent = '0';
    hideCard();
  });

  /* ---------- lifecycle ---------- */
  const io = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    if (visible) start(); else stop();
  }, { threshold: 0.05 });
  io.observe(wrap);

  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!running) draw(); });

  resize();
})();
