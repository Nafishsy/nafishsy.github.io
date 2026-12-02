/* ==========================================================
   ui.js — nav, music, counters, demo tabs, scroll reveals
   and the little procedural paintings in the gallery.
   ========================================================== */
(function () {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* --- nav: solid background after scrolling, active link, mobile menu --- */
  const nav = document.getElementById('site-nav');
  const links = document.querySelectorAll('.nav-link');
  const burger = document.getElementById('nav-burger');
  const sections = [...links].map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);

  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 40);
    let current = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top < window.innerHeight * 0.35) current = s;
    links.forEach((a) => a.classList.toggle('active', current && a.getAttribute('href') === '#' + current.id));
    const hint = document.getElementById('hero-scroll');
    if (hint) hint.style.opacity = window.scrollY > 80 ? '0' : '';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  links.forEach((a) => a.addEventListener('click', () => {
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded', 'false');
  }));

  /* --- reveal on scroll --- */
  const reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('in'));
  } else {
    const ro = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => ro.observe(el));
  }

  /* --- hero counters --- */
  const counters = document.querySelectorAll('[data-count]');
  const countUp = (el) => {
    const target = parseFloat(el.dataset.count);
    const dec = el.dataset.decimal === 'true';
    if (reduceMotion) { el.textContent = dec ? target.toFixed(2) : target; return; }
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min((now - t0) / 1500, 1);
      const v = target * (1 - Math.pow(1 - p, 3));
      el.textContent = dec ? v.toFixed(2) : Math.round(v);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const co = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } });
  }, { threshold: 0.5 });
  counters.forEach((el) => co.observe(el));

  /* --- demo tabs --- */
  const demoUrls = {
    'few-shot': 'https://suzera1n-few-shot.hf.space',
    'passported': 'https://suzera1n-passported.hf.space',
    'scoboba': 'https://suzera1n-scoboba.hf.space',
  };
  const frame = document.getElementById('demo-frame');
  const tabs = document.querySelectorAll('.demo-tab');
  if (frame) {
    frame.addEventListener('load', () => frame.classList.add('loaded'));
    tabs.forEach((tab) => tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      frame.classList.remove('loaded');
      frame.src = demoUrls[tab.dataset.demo];
    }));
  }

  /* --- gallery: a small swirling painting per project --- */
  const PALETTES = {
    cafe: { bg: '#1f3f8f', c: ['#f2c641', '#e8902c', '#2d5fb3', '#f6e39a', '#14295e', '#3f6fc4'] },
    irises: { bg: '#2e4f8f', c: ['#5b4fa3', '#3f6fc4', '#7d6cc0', '#2f7d5f', '#e2d36b', '#4d9a6a'] },
    almond: { bg: '#5fa9b5', c: ['#8fcbd0', '#f4f1e4', '#e9d9df', '#3d7f8f', '#2f5f5a', '#bfe3e0'] },
    wheatfield: { bg: '#c79a35', c: ['#e8c24f', '#a8781f', '#3b5fa8', '#f2dc8a', '#2a3f80', '#1a1a2a'] },
    sunflowers: { bg: '#d9a52b', c: ['#f2c641', '#e89a2c', '#b8741d', '#f6dd7a', '#7a8a2e', '#5a3a1a'] },
    bedroom: { bg: '#6a8fc4', c: ['#e6c254', '#d4763a', '#8fb0d9', '#3e6aa8', '#c94a2a', '#f1e2a8'] },
  };
  function paintThumb(cv) {
    const pal = PALETTES[cv.dataset.palette] || PALETTES.cafe;
    const w = cv.clientWidth || 400, h = cv.clientHeight || 260;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = pal.bg;
    c.fillRect(0, 0, w, h);
    const swirls = [
      { x: Math.random() * w, y: Math.random() * h * 0.6, s: Math.random() < 0.5 ? 1 : -1 },
      { x: Math.random() * w, y: h * (0.4 + Math.random() * 0.5), s: Math.random() < 0.5 ? 1 : -1 },
    ];
    const R = Math.min(w, h) * 0.45;
    c.lineCap = 'round';
    const n = Math.round((w * h) / 70);
    for (let i = 0; i < n; i++) {
      let x = Math.random() * w, y = Math.random() * h;
      c.strokeStyle = pal.c[(Math.random() * pal.c.length) | 0];
      c.globalAlpha = 0.85;
      c.lineWidth = 1.5 + Math.random() * 2.8;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        let vx = 1, vy = 0.3 * Math.sin(x / 40 + y / 60);
        for (const s of swirls) {
          const dx = x - s.x, dy = y - s.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2) + 0.01;
          const f = Math.exp(-d2 / (R * R)) * 2.4 * s.s;
          vx += (-dy / d) * f; vy += (dx / d) * f;
        }
        const m = Math.hypot(vx, vy) + 0.01;
        x += (vx / m) * 3; y += (vy / m) * 3;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  const thumbs = document.querySelectorAll('.painting-art');
  const paintAll = () => thumbs.forEach(paintThumb);
  paintAll();
  let rt = 0;
  let lastW = window.innerWidth;
  window.addEventListener('resize', () => {
    if (window.innerWidth === lastW) return;
    lastW = window.innerWidth;
    clearTimeout(rt);
    rt = setTimeout(paintAll, 200);
  });

  /* --- music (lofi), starts on the first interaction like before --- */
  const audio = document.getElementById('lofi-audio');
  const btn = document.getElementById('music-toggle');
  if (!audio || !btn) return;
  audio.volume = 0.3;
  const setPlaying = (on) => btn.classList.toggle('playing', on);
  const play = () => audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));

  const startOnce = (e) => {
    if (e.target.closest && e.target.closest('#music-toggle')) return;
    document.removeEventListener('pointerdown', startOnce);
    document.removeEventListener('keydown', startOnce);
    if (audio.paused) play();
  };
  document.addEventListener('pointerdown', startOnce);
  document.addEventListener('keydown', startOnce);

  btn.addEventListener('click', () => {
    document.removeEventListener('pointerdown', startOnce);
    document.removeEventListener('keydown', startOnce);
    if (audio.paused) play();
    else { audio.pause(); setPlaying(false); }
  });
})();
