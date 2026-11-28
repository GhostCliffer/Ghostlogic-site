/* ============================================================
   GHOSTLOGIC • fx.js
   Живой фон (звёзды, лес-силуэты, светлячки) + UI-мелочи.
   Никаких внешних картинок — всё рисуется процедурно.
   ============================================================ */

(function () {
  'use strict';

  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, DPR = 1;
  let stars = [], fireflies = [], treesFar = [], treesNear = [];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildScene();
  }

  function rand(a, b) { return a + Math.random() * (b - a); }

  function buildScene() {
    // Звёзды — только верхняя часть неба
    stars = [];
    const starCount = Math.floor(W / 9);
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: rand(0, W),
        y: rand(0, H * 0.7),
        r: rand(0.4, 1.4),
        base: rand(0.25, 0.8),
        speed: rand(0.0006, 0.002),
        phase: rand(0, Math.PI * 2)
      });
    }

    // Светлячки — тёплые точки в нижней трети
    fireflies = [];
    const ffCount = Math.floor(W / 60);
    for (let i = 0; i < ffCount; i++) {
      fireflies.push({
        x: rand(0, W),
        y: rand(H * 0.55, H),
        r: rand(1, 2.2),
        vx: rand(-0.08, 0.08),
        vy: rand(-0.05, 0.05),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.008, 0.02)
      });
    }

    // Два слоя елей-силуэтов (параллакс по глубине)
    treesFar = buildTreeRow(H * 0.62, H * 0.78, 0.55, 90, 150);
    treesNear = buildTreeRow(H * 0.78, H * 0.95, 1.0, 70, 130);
  }

  function buildTreeRow(minTop, maxTop, alpha, minW, maxH) {
    const row = [];
    let x = -40;
    while (x < W + 40) {
      const w = rand(minW, minW * 1.8);
      const h = rand(maxH * 0.7, maxH);
      row.push({ x, w, h, top: rand(minTop, maxTop), alpha });
      x += w * rand(0.55, 0.9);
    }
    return row;
  }

  function drawTree(t, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    const cx = t.x + t.w / 2;
    const baseY = t.top + t.h;
    // Ствол
    ctx.fillRect(cx - t.w * 0.04, baseY - t.h * 0.12, t.w * 0.08, t.h * 0.12);
    // Крона из трёх ярусов
    for (let i = 0; i < 3; i++) {
      const layerH = t.h * (0.42 - i * 0.08);
      const layerW = t.w * (1 - i * 0.22);
      const layerTop = t.top + t.h * (i * 0.22);
      ctx.beginPath();
      ctx.moveTo(cx, layerTop);
      ctx.lineTo(cx + layerW / 2, layerTop + layerH);
      ctx.lineTo(cx - layerW / 2, layerTop + layerH);
      ctx.closePath();
      ctx.fill();
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);

    // Небо: вертикальный градиент
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#04040a');
    sky.addColorStop(0.55, '#070710');
    sky.addColorStop(1, '#0a0a12');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Звёзды
    for (const s of stars) {
      const tw = reduceMotion ? s.base : s.base + Math.sin(time * s.speed + s.phase) * 0.25;
      ctx.globalAlpha = Math.max(0.05, tw);
      ctx.fillStyle = '#cdd6ea';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Дальний лес
    for (const t of treesFar) drawTree(t, 'rgba(10,14,26,0.9)');
    // Туман между слоями
    const fog = ctx.createLinearGradient(0, H * 0.6, 0, H * 0.85);
    fog.addColorStop(0, 'rgba(40,50,80,0)');
    fog.addColorStop(0.5, 'rgba(40,50,80,0.10)');
    fog.addColorStop(1, 'rgba(40,50,80,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, H * 0.6, W, H * 0.25);

    // Ближний лес
    for (const t of treesNear) drawTree(t, 'rgba(4,5,9,0.97)');

    // Светлячки
    for (const f of fireflies) {
      if (!reduceMotion) {
        f.x += f.vx; f.y += f.vy;
        if (f.x < -10) f.x = W + 10;
        if (f.x > W + 10) f.x = -10;
        if (f.y < H * 0.5) f.vy = Math.abs(f.vy);
        if (f.y > H + 10) f.vy = -Math.abs(f.vy);
      }
      const glow = reduceMotion ? 0.6 : 0.35 + Math.sin(time * f.speed + f.phase) * 0.35;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 6);
      g.addColorStop(0, `rgba(255,190,90,${Math.max(0, glow)})`);
      g.addColorStop(1, 'rgba(255,190,90,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Виньетка для читаемости текста
    const vig = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.2, W / 2, H * 0.42, H * 0.95);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  // ---------- Цикл ----------
  let running = true;
  function loop(time) {
    if (!running) return;
    draw(time);
    if (reduceMotion) return; // один кадр — и стоп
    requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { running = false; }
    else if (!running && !reduceMotion) { running = true; requestAnimationFrame(loop); }
  });

  window.addEventListener('resize', () => {
    resize();
    if (reduceMotion) draw(0);
  });

  resize();
  requestAnimationFrame(loop);

  // ---------- Reveal карточек при скролле ----------
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  // ---------- Wishlist: локальный счётчик (прогрев по плану релиза) ----------
  const wishBtn = document.querySelector('.btn-wish');
  if (wishBtn) {
    const KEY = 'ghostlogic_wishlist';
    const saved = parseInt(localStorage.getItem(KEY) || '0', 10);
    if (saved > 0) {
      wishBtn.textContent = `В желаемом ✓ (${saved})`;
      wishBtn.classList.add('is-wished');
    }
    wishBtn.addEventListener('click', () => {
      const n = (parseInt(localStorage.getItem(KEY) || '0', 10) || 0) + 1;
      localStorage.setItem(KEY, String(n));
      wishBtn.textContent = `В желаемом ✓ (${n})`;
      wishBtn.classList.add('is-wished');
    });
  }

  // ---------- Модалка «Войти по ключу» ----------
  const modal = document.getElementById('key-modal');
  const openBtn = document.getElementById('open-key');
  const closeBtn = document.getElementById('close-key');
  if (modal && openBtn && closeBtn) {
    const open = () => { modal.classList.add('open'); modal.setAttribute('aria-hidden', 'false'); };
    const close = () => { modal.classList.remove('open'); modal.setAttribute('aria-hidden', 'true'); };
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }
})();