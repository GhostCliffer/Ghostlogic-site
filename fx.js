/* ============================================================
   GHOSTLOGIC • fx.js
   Живые элементы поверх статичного арта: снег, огоньки, параллакс
   ============================================================ */

(function () {
  'use strict';

  const canvas = document.getElementById('overlay-canvas');
  const ctx = canvas.getContext('2d');
  const heroBg = document.getElementById('hero-bg');

  let W = 0, H = 0, DPR = 1;
  let time = 0;

  const snowflakes = [];
  const fireflies = [];

  function rand(a, b) { return a + Math.random() * (b - a); }

  function buildParticles() {
    // Снежинки
    snowflakes.length = 0;
    const snowCount = Math.floor((W * H) / 3000);
    for (let i = 0; i < snowCount; i++) {
      snowflakes.push({
        x: rand(0, W),
        y: rand(-H, H),
        r: rand(1, 3),
        vx: rand(-0.2, 0.2),
        vy: rand(0.8, 2.2),
        wobble: rand(0, Math.PI * 2),
        wobbleSpeed: rand(0.015, 0.035)
      });
    }

    // Огоньки между деревьями
    fireflies.length = 0;
    const ffCount = Math.floor(W / 50);
    for (let i = 0; i < ffCount; i++) {
      fireflies.push({
        x: rand(0, W),
        y: rand(H * 0.5, H * 0.9),
        r: rand(2, 4),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.008, 0.02),
        drift: rand(-0.1, 0.1)
      });
    }
  }

  function drawSnow() {
    for (const s of snowflakes) {
      s.wobble += s.wobbleSpeed;
      s.x += s.vx + Math.sin(s.wobble) * 0.4;
      s.y += s.vy;

      if (s.y > H + 5) { s.y = -5; s.x = rand(0, W); }
      if (s.x < -5) s.x = W + 5;
      if (s.x > W + 5) s.x = -5;

      ctx.globalAlpha = 0.6 + s.r * 0.15;
      ctx.fillStyle = '#f0f4fa';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawFireflies() {
    for (const f of fireflies) {
      f.x += f.drift + Math.sin(time * 0.001 + f.phase) * 0.15;
      const glow = 0.4 + Math.sin(time * f.speed + f.phase) * 0.4;

      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 12);
      g.addColorStop(0, `rgba(255,210,120,${Math.max(0, glow)})`);
      g.addColorStop(0.3, `rgba(255,180,80,${Math.max(0, glow * 0.5)})`);
      g.addColorStop(1, 'rgba(255,180,80,0)');

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawSnow();
    drawFireflies();
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    canvas.width = W * DPR;
    canvas.height = H * DPR;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';

    buildParticles();
  }

  // Параллакс при скролле
  function handleScroll() {
    const scrollY = window.scrollY;
    if (heroBg) {
      heroBg.style.transform = `translateY(${scrollY * 0.3}px)`;
    }
  }

  function loop() {
    time += 16;
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', handleScroll);
  resize();
  loop();

  // Wishlist (пока базовый)
  const wishBtn = document.querySelector('.btn-wish');
  if (wishBtn) {
    wishBtn.addEventListener('click', () => {
      wishBtn.textContent = 'В желаемом ✓';
      wishBtn.style.background = '#3a6b2a';
      wishBtn.style.borderColor = '#4a8b3a';
    });
  }
})();