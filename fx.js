'use strict';

(function initLogoBlood() {
  const logoEl = document.getElementById('main-logo');
  const canvas = document.getElementById('blood-canvas');
  if (!logoEl || !canvas) return;
  const ctx = canvas.getContext('2d');

  let dripPoints = [], threads = [], drops = [];
  let w = 0, h = 0;

  function scanLetterTips() {
    const rect = logoEl.getBoundingClientRect();
    w = Math.ceil(rect.width);
    h = Math.ceil(rect.height + 95);
    if (w < 10) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = document.createElement('canvas');
    off.width = w;
    off.height = Math.ceil(rect.height);
    const octx = off.getContext('2d', { willReadFrequently: true });

    const cs = getComputedStyle(logoEl);
    octx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in octx) octx.letterSpacing = cs.letterSpacing;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#ff0000';
    octx.fillText(logoEl.textContent.trim(), w / 2, off.height / 2);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    const bottomMap = new Int16Array(off.width).fill(-1);

    for (let x = 0; x < off.width; x++) {
      for (let y = off.height - 1; y >= 0; y--) {
        if (img[(y * off.width + x) * 4 + 3] > 140) {
          bottomMap[x] = y;
          break;
        }
      }
    }

    dripPoints = [];
    for (let x = 4; x < off.width - 4; x += 3) {
      const y = bottomMap[x];
      if (y < 0) continue;
      if (y >= bottomMap[x - 2] && y >= bottomMap[x + 2]) {
        if (dripPoints.length === 0 || x - dripPoints[dripPoints.length - 1].x > 11) {
          dripPoints.push({ x, y: y - 3 });
        }
      }
    }

    threads = dripPoints.map((pt, i) => ({
      x: pt.x, y: pt.y,
      len: 4 + (i % 5) * 4,
      maxLen: 22 + Math.random() * 44,
      speed: 3.5 + Math.random() * 5.5,
      width: 1.6 + Math.random() * 1.6,
      phase: Math.random() * Math.PI * 2,
      waiting: Math.random() * 3
    }));
  }

  let lastT = performance.now();
  function renderBlood(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (w > 0 && threads.length > 0) {
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < threads.length; i++) {
        const t = threads[i];
        if (t.waiting > 0) {
          t.waiting -= dt;
        } else {
          t.len += t.speed * dt;
          if (t.len >= t.maxLen) {
            drops.push({ x: t.x, y: t.y + t.len, vy: 28 + Math.random() * 25, r: t.width * 0.85, alpha: 0.95 });
            t.len = 3; t.maxLen = 20 + Math.random() * 46;
            t.speed = 3.2 + Math.random() * 5; t.waiting = 0.8 + Math.random() * 3.5;
          }
        }

        const sway = Math.sin(now * 0.0015 + t.phase) * 0.6;
        const tipX = t.x + sway, tipY = t.y + t.len;

        const grad = ctx.createLinearGradient(t.x, t.y, tipX, tipY);
        grad.addColorStop(0, '#590101'); grad.addColorStop(0.65, '#960303'); grad.addColorStop(1, '#cc0808');

        ctx.strokeStyle = grad; ctx.lineWidth = t.width; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(t.x, t.y); ctx.quadraticCurveTo(t.x, t.y + t.len * 0.55, tipX, tipY); ctx.stroke();

        ctx.fillStyle = '#bd0606';
        ctx.beginPath(); ctx.arc(tipX, tipY, t.width * 0.72, 0, Math.PI * 2); ctx.fill();
      }

      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.vy += 120 * dt; d.y += d.vy * dt; d.alpha -= 1.35 * dt;
        if (d.alpha <= 0 || d.y > h) { drops.splice(i, 1); continue; }
        ctx.globalAlpha = d.alpha; ctx.fillStyle = '#b80606';
        ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 0.8, d.r * 1.45, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(renderBlood);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { scanLetterTips(); requestAnimationFrame(renderBlood); });
  } else {
    setTimeout(() => { scanLetterTips(); requestAnimationFrame(renderBlood); }, 400);
  }
})();
(function initLivingForest() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });

  const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const DPR = isMobile ? 1.25 : 1.5;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let width = window.innerWidth;
  let height = Math.max(window.innerHeight, window.screen.height);
  let targetPX = 0, targetPY = 0, curPX = 0, curPY = 0;

  window.addEventListener('mousemove', (e) => {
    targetPX = (e.clientX / width - 0.5) * 2;
    targetPY = (e.clientY / height - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma !== null && e.beta !== null) {
      targetPX = Math.max(-1, Math.min(1, e.gamma / 30));
      targetPY = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    }
  }, { passive: true });

  const SPR_W = 240, SPR_H = 400;
  const Palettes = [
    { trunk: '#263045', p: 46, r: 58, b: 86, jit: 20, alpha: 0.94 },
    { trunk: '#171e2e', p: 26, r: 33, b: 52, jit: 15, alpha: 0.97 },
    { trunk: '#0b0e17', p: 14, r: 18, b: 29, jit: 10, alpha: 1.0 },
    { trunk: '#040509', p: 6,  r: 8,  b: 14, jit: 4,  alpha: 1.0 }
  ];

  function bakeSpruce(seed, pal) {
    const rnd = mulberry32(seed);
    const c = document.createElement('canvas');
    c.width = SPR_W; c.height = SPR_H;
    const r = c.getContext('2d');
    r.lineCap = 'round';

    const cx = SPR_W / 2, base = SPR_H - 2;
    const H = SPR_H * (0.88 + rnd() * 0.12);
    const trunkW = SPR_W * 0.036;

    r.fillStyle = pal.trunk;
    r.beginPath();
    r.moveTo(cx - trunkW / 2, base);
    r.quadraticCurveTo(cx - trunkW * 0.2, base - H * 0.55, cx - 1.4, base - H + 8);
    r.lineTo(cx + 1.4, base - H + 8);
    r.quadraticCurveTo(cx + trunkW * 0.2, base - H * 0.55, cx + trunkW / 2, base);
    r.closePath(); r.fill();

    const tiers = 15 + Math.floor(rnd() * 3);
    const maxHalf = SPR_W * 0.44;

    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = base - H + t * H * 0.985;
      const half = maxHalf * (0.1 + Math.pow(t, 0.8) * 0.95) * (0.88 + rnd() * 0.2);
      const droop = H * (0.03 + 0.055 * t);
      const strands = Math.round(9 + t * 18);

      for (let s = 0; s < strands; s++) {
        const side = rnd() < 0.5 ? -1 : 1;
        const frac = (s + 0.5) / strands;
        const len = half * (0.35 + 0.75 * Math.sqrt(frac)) * (0.8 + rnd() * 0.3);
        const sx = cx + (rnd() - 0.5) * 5;
        const sy = y - rnd() * droop * 0.55;
        const ex = sx + side * len;
        const ey = sy + droop * (0.3 + frac * 0.95);

        const j = (rnd() - 0.5) * pal.jit;
        r.strokeStyle = `rgba(${(pal.p + j) | 0},${(pal.r + j) | 0},${(pal.b + j) | 0},${pal.alpha})`;
        r.lineWidth = (1.5 + t * 2.6) * (0.78 + rnd() * 0.5);
        r.beginPath(); r.moveTo(sx, sy);
        r.quadraticCurveTo(sx + side * len * 0.42, sy + droop * 0.3, ex, ey);
        r.stroke();

        const needles = 2 + Math.floor(rnd() * 3);
        r.lineWidth = 0.75 + rnd() * 1.1;
        for (let q = 0; q < needles; q++) {
          r.beginPath(); r.moveTo(ex, ey);
          r.lineTo(ex + side * (3 + rnd() * 8), ey + (2 + rnd() * 9));
          r.stroke();
        }
      }

      r.strokeStyle = `rgba(0,0,0,${(0.22 + t * 0.25).toFixed(2)})`;
      r.lineWidth = 2 + t * 2;
      r.beginPath();
      r.moveTo(cx - half * 0.8, y + droop * 0.9);
      r.quadraticCurveTo(cx, y + droop * 1.15, cx + half * 0.8, y + droop * 0.9);
      r.stroke();
    }
    return c;
  }

  // Один фиксированный спрайт на каждый вариант — 0 мигания!
  const spruceSet = [];
  for (let layer = 0; layer < 4; layer++) {
    const variants = [];
    for (let v = 0; v < 4; v++) {
      variants.push(bakeSpruce(1000 + layer * 131 + v * 37, Palettes[layer]));
    }
    spruceSet.push(variants);
  }
  function bakeFogBlob(seed, size) {
    const rnd = mulberry32(seed);
    const c = document.createElement('canvas');
    c.width = size; c.height = Math.round(size * 0.55);
    const r = c.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const x = size * (0.15 + rnd() * 0.7), y = c.height * (0.3 + rnd() * 0.4), p = size * (0.12 + rnd() * 0.22);
      const grad = r.createRadialGradient(x, y, 0, x, y, p);
      const a = 0.055 + rnd() * 0.065;
      grad.addColorStop(0, `rgba(74, 88, 126, ${a.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(74, 88, 126, 0)');
      r.fillStyle = grad; r.beginPath(); r.arc(x, y, p, 0, Math.PI * 2); r.fill();
    }
    return c;
  }
  const fogSprites = [bakeFogBlob(11, 360), bakeFogBlob(12, 420), bakeFogBlob(13, 480)];

  function bakeMoon(p) {
    const size = Math.ceil(p * 5.2);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const r = c.getContext('2d');
    const cx = size / 2;

    // Широкое атмосферное лунное свечение по небу и лесу
    const wideGlow = r.createRadialGradient(cx, cx, p * 0.8, cx, cx, p * 2.55);
    wideGlow.addColorStop(0, 'rgba(195, 210, 240, 0.36)');
    wideGlow.addColorStop(0.35, 'rgba(130, 150, 195, 0.14)');
    wideGlow.addColorStop(0.7, 'rgba(80, 98, 140, 0.05)');
    wideGlow.addColorStop(1, 'rgba(80, 98, 140, 0)');
    r.fillStyle = wideGlow; r.fillRect(0, 0, size, size);

    const halo = r.createRadialGradient(cx, cx, p * 0.9, cx, cx, p * 1.45);
    halo.addColorStop(0, 'rgba(225, 234, 250, 0.58)');
    halo.addColorStop(1, 'rgba(160, 175, 210, 0)');
    r.fillStyle = halo; r.fillRect(0, 0, size, size);

    const disc = r.createRadialGradient(cx - p * 0.3, cx - p * 0.3, p * 0.15, cx, cx, p);
    disc.addColorStop(0, '#f2f5fc'); disc.addColorStop(0.7, '#c2cbe0'); disc.addColorStop(1, '#8e98b0');
    r.fillStyle = disc; r.beginPath(); r.arc(cx, cx, p, 0, Math.PI * 2); r.fill();

    const rnd = mulberry32(42);
    r.globalAlpha = 0.16; r.fillStyle = '#4d5568';
    for (let i = 0; i < 13; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * p * 0.75;
      r.beginPath(); r.arc(cx + Math.cos(a) * d, cx + Math.sin(a) * d, p * (0.06 + rnd() * 0.13), 0, Math.PI * 2); r.fill();
    }
    r.globalAlpha = 1;
    return c;
  }
  const moonSprite = bakeMoon(110);

  function bakeGlow(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const r = c.getContext('2d');
    const g = r.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,250,225,1)');
    g.addColorStop(0.28, `rgba(${rgb},0.85)`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    r.fillStyle = g; r.fillRect(0, 0, 64, 64);
    return c;
  }
  const lampGlowSprite = bakeGlow('255, 190, 80');
  const fireflyWarm = bakeGlow('255, 210, 105');
  const fireflyCold = bakeGlow('135, 230, 215');

  const moonWisps = [];
  for (let i = 0; i < 3; i++) {
    moonWisps.push({ sprite: bakeFogBlob(31 + i, 300), y: 0.2 + i * 0.3, speed: 6 + i * 3.5, alpha: 0.35 + i * 0.1 });
  }

  let stars = [], fogItems = [], figures = [], birds = [], fireflies = [];
  let skyCanvas = null, vignette = null;
  let moonX = 0, moonY = 0, moonR = 68;
  let sceneInitialized = false;

  function buildSceneOnce() {
    const rnd = mulberry32(2026);
    stars = [];
    for (let i = 0; i < (isMobile ? 80 : 150); i++) {
      stars.push({ xf: rnd(), yf: rnd() * 0.58, p: 0.6 + rnd() * 1.1, phase: rnd() * Math.PI * 2, speed: 0.5 + rnd() * 1.4 });
    }

    fogItems = [];
    for (let i = 0; i < (isMobile ? 12 : 18); i++) {
      fogItems.push({ x: rnd() * width, yf: 0.34 + rnd() * 0.52, sprite: fogSprites[i % 3], scale: 1.2 + rnd() * 2.2, vx: (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 12), alpha: 0.5 + rnd() * 0.5, band: i % 3 });
    }

    // Путники с фонариками (идут непрерывно и не сбрасываются при скролле)
    figures = [];
    const figCount = isMobile ? 5 : 7;
    for (let i = 0; i < figCount; i++) {
      const deep = i < 2;
      figures.push({
        x: (width / figCount) * i + rnd() * 60,
        dir: i % 2 === 0 ? 1 : -1,
        speed: (deep ? 12 : 18) + rnd() * 8,
        depth: deep ? 0.72 + rnd() * 0.08 : 0.95 + rnd() * 0.18,
        phase: rnd() * Math.PI * 2,
        groundF: deep ? 0.63 + rnd() * 0.04 : 0.72 + rnd() * 0.07,
        lampFlick: rnd() * Math.PI * 2,
        pauseTimer: 3 + rnd() * 7,
        pausedFor: 0
      });
    }

    birds = [];
    for (let i = 0; i < 3; i++) {
      birds.push({ x: rnd() * width, yf: 0.12 + rnd() * 0.15, vx: (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 14), phase: rnd() * Math.PI * 2, flap: 1.8 + rnd() * 1.2, scale: 0.7 + rnd() * 0.5 });
    }

    // Светлячки по всему лесу (от верха до низа)
    fireflies = [];
    const flyCount = isMobile ? 34 : 58;
    for (let i = 0; i < flyCount; i++) {
      fireflies.push({
        x: rnd() * width,
        y: rnd() * height,
        scale: 0.55 + rnd() * 0.85,
        vx: (rnd() - 0.5) * 18,
        vy: -5 - rnd() * 10,
        phase: rnd() * Math.PI * 2,
        speed: 0.7 + rnd() * 1.3,
        sprite: rnd() > 0.3 ? fireflyWarm : fireflyCold
      });
    }
    sceneInitialized = true;
  }
  function updateCanvasSize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * DPR);
    canvas.height = Math.round(height * DPR);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

    moonR = Math.max(54, Math.min(115, Math.min(width, height) * 0.13));
    moonX = width * 0.5;
    moonY = height * 0.19;

    // Небо с мягким лунным градиентом
    skyCanvas = document.createElement('canvas');
    skyCanvas.width = width; skyCanvas.height = height;
    const sctx = skyCanvas.getContext('2d');
    const sky = sctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#04060c');
    sky.addColorStop(0.35, '#0c1122');
    sky.addColorStop(0.7, '#090c18');
    sky.addColorStop(1, '#04050a');
    sctx.fillStyle = sky; sctx.fillRect(0, 0, width, height);

    vignette = document.createElement('canvas');
    vignette.width = width; vignette.height = height;
    const vg = vignette.getContext('2d');
    const grad = vg.createRadialGradient(width / 2, height * 0.42, Math.min(width, height) * 0.28, width / 2, height * 0.5, Math.max(width, height) * 0.78);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.52)');
    vg.fillStyle = grad; vg.fillRect(0, 0, width, height);

    if (!sceneInitialized) buildSceneOnce();
  }

  let lastW = 0;
  window.addEventListener('resize', () => {
    // При скролле на планшете меняется только высота — обновляем холст БЕЗ сброса людей!
    updateCanvasSize();
    lastW = width;
  });
  updateCanvasSize();
  lastW = width;

  function makeTrees(layer, count, rnd) {
    const trees = [];
    for (let i = 0; i < count; i++) {
      let x = (i + rnd()) / count;
      if (Math.abs(x - 0.5) < 0.07 + layer * 0.03) x += (x < 0.5 ? -0.1 : 0.1);
      trees.push({
        xf: Math.min(1.04, Math.max(-0.04, x)),
        groundF: [0.81, 0.86, 0.93, 1.03][layer] + (rnd() - 0.5) * 0.06,
        hF: [0.34, 0.48, 0.62, 0.78][layer] + rnd() * 0.16,
        swaySpeed: 0.55 + rnd() * 1.15,
        swayAmp: 0.009 + rnd() * 0.015,
        phase: rnd() * Math.PI * 2,
        spriteIdx: Math.floor(rnd() * 4)
      });
    }
    return trees;
  }

  let treeLayers = [[], [], [], []];
  {
    const rnd = mulberry32(555);
    treeLayers = [
      makeTrees(0, isMobile ? 14 : 26, rnd),
      makeTrees(1, isMobile ? 9 : 17, rnd),
      makeTrees(2, isMobile ? 6 : 11, rnd),
      makeTrees(3, isMobile ? 3 : 6, rnd)
    ];
  }

  function drawSpruce(tree, layer, time, parallaxX) {
    const x = tree.xf * width + parallaxX;
    const groundY = tree.groundF * height;
    const scale = (tree.hF * height) / SPR_H;

    // У каждого дерева своя фаза, частота и амплитуда — качаются вразнобой
    const sway = Math.sin(time * 0.0007 * tree.swaySpeed + tree.phase) * tree.swayAmp
               + Math.sin(time * 0.0013 * tree.swaySpeed + tree.phase * 1.7) * (tree.swayAmp * 0.35);

    ctx.save();
    ctx.translate(x, groundY);
    ctx.rotate(sway);
    const spr = spruceSet[layer][tree.spriteIdx];
    ctx.drawImage(spr, -SPR_W * scale / 2, -SPR_H * scale, SPR_W * scale, SPR_H * scale);
    ctx.restore();
  }

  function drawMoon(time, px, py) {
    const mx = moonX + px, my = moonY + py, breathe = 0.94 + 0.06 * Math.sin(time * 0.0006);
    ctx.globalAlpha = breathe;
    const scale = moonR / (moonSprite.width / 5.2), size = moonSprite.width * scale;
    ctx.drawImage(moonSprite, mx - size / 2, my - size / 2, size, size);

    ctx.save(); ctx.beginPath(); ctx.arc(mx, my, moonR * 0.98, 0, Math.PI * 2); ctx.clip();
    for (const wisp of moonWisps) {
      const wy = my - moonR + (wisp.y * 2 * moonR) % (moonR * 2.4);
      const wx = ((time * wisp.speed * 0.001 * 18) % (moonR * 4)) - moonR * 2 + mx;
      ctx.globalAlpha = wisp.alpha * breathe;
      ctx.drawImage(wisp.sprite, wx - moonR * 1.6, wy - moonR * 0.8, moonR * 3.2, moonR * 1.6);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  function drawFigure(f, time, px) {
    const c = Math.max(0.7, Math.min(width, height) / 700) * f.depth;
    const baseY = f.groundF * height;
    const isStopped = f.pausedFor > 0;
    const walkCycle = isStopped ? 0 : time * 0.0065 + f.phase;
    const bob = isStopped ? 0 : Math.abs(Math.sin(walkCycle)) * 4.2 * c;
    const tilt = isStopped ? 0.04 * f.dir : Math.sin(walkCycle) * 0.045 * f.dir;
    const legOff = isStopped ? 0 : Math.sin(walkCycle) * 8 * c;

    ctx.save();
    ctx.translate(f.x + px, baseY - bob);
    ctx.rotate(tilt);

    ctx.fillStyle = '#06080f';
    ctx.strokeStyle = 'rgba(155, 175, 215, 0.28)';
    ctx.lineWidth = 1.2 * c;

    ctx.beginPath(); ctx.moveTo(-7 * c, -28 * c); ctx.lineTo(-10 * c, -4 * c + legOff * 0.45); ctx.lineTo(-5 * c, -4 * c + legOff * 0.45); ctx.lineTo(-3 * c, -28 * c); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3 * c, -28 * c); ctx.lineTo(5 * c, -4 * c - legOff * 0.45); ctx.lineTo(10 * c, -4 * c - legOff * 0.45); ctx.lineTo(7 * c, -28 * c); ctx.closePath(); ctx.fill();

    const coatSway = Math.sin(time * 0.0022 + f.phase) * 2.5 * c;
    ctx.beginPath();
    ctx.moveTo(-11 * c, -68 * c); ctx.lineTo(11 * c, -68 * c);
    ctx.lineTo(18 * c + coatSway, -17 * c);
    ctx.quadraticCurveTo(0, -21 * c, -18 * c + coatSway, -17 * c);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath(); ctx.arc(0, -77 * c, 8.5 * c, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9 * c, -74 * c); ctx.quadraticCurveTo(-2 * c * f.dir, -93 * c, 9 * c, -74 * c); ctx.closePath(); ctx.fill(); ctx.stroke();

    // Яркий тёплый фонарь в руке + световое пятно на земле под ногами
    const flick = 0.82 + 0.18 * Math.sin(time * 0.007 + f.lampFlick);
    const lx = (isStopped ? 21 : 16) * c * f.dir;
    const ly = -38 * c + (isStopped ? -14 * c : 0);
    const glowSize = (isStopped ? 105 : 82) * c;

    ctx.globalAlpha = 0.9 * flick;
    ctx.drawImage(lampGlowSprite, lx - glowSize / 2, ly - glowSize / 2, glowSize, glowSize);
    ctx.globalAlpha = 0.35 * flick;
    ctx.drawImage(lampGlowSprite, lx - glowSize * 0.7, -8 * c, glowSize * 1.4, glowSize * 0.45);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#fff0c2';
    ctx.beginPath(); ctx.arc(lx, ly, 2.8 * c, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }
  function drawBird(b, time, px) {
    const wingY = Math.sin(time * 0.004 * b.flap + b.phase) * 5 * b.scale;
    const bx = b.x + px, by = b.yf * height + Math.sin(time * 0.002 + b.phase) * 6;
    ctx.strokeStyle = 'rgba(8, 10, 16, 0.9)'; ctx.lineWidth = 2 * b.scale; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - 9 * b.scale, by + wingY); ctx.quadraticCurveTo(bx - 4 * b.scale, by - wingY * 0.6, bx, by); ctx.quadraticCurveTo(bx + 4 * b.scale, by - wingY * 0.6, bx + 9 * b.scale, by + wingY); ctx.stroke();
  }

  function drawFogBand(band, dt, speedMul, px) {
    for (const f of fogItems) {
      if (f.band !== band) continue;
      f.x += f.vx * speedMul * dt;
      if (f.x - 300 > width + 200) f.x = -300; if (f.x + 300 < -200) f.x = width + 300;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.sprite, f.x + px - f.sprite.width * f.scale / 2, f.yf * height - f.sprite.height * f.scale / 2, f.sprite.width * f.scale, f.sprite.height * f.scale);
    }
    ctx.globalAlpha = 1;
  }

  function updateFigure(f, dt) {
    if (f.pausedFor > 0) {
      f.pausedFor -= dt;
      if (f.pausedFor <= 0) { f.pauseTimer = 6 + Math.random() * 11; if (Math.random() < 0.3) f.dir *= -1; }
    } else {
      f.x += f.dir * f.speed * dt; f.pauseTimer -= dt;
      if (f.pauseTimer <= 0 && f.x > width * 0.15 && f.x < width * 0.85) f.pausedFor = 2.0 + Math.random() * 2.2;
    }
    if (f.x < -60) f.x = width + 60; if (f.x > width + 60) f.x = -60;
  }

  let prev = performance.now(), running = true;

  function animate(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    curPX += (targetPX - curPX) * Math.min(1, dt * 4); curPY += (targetPY - curPY) * Math.min(1, dt * 4);

    ctx.drawImage(skyCanvas, 0, 0);

    ctx.fillStyle = '#dce4f7';
    for (const st of stars) {
      ctx.globalAlpha = 0.25 + ((Math.sin(now * 0.001 * st.speed + st.phase) + 1) / 2) * 0.65;
      ctx.fillRect(st.xf * width + curPX * 4, st.yf * height + curPY * 3, st.p, st.p);
    }
    ctx.globalAlpha = 1;

    drawMoon(now, curPX * 8, curPY * 6);

    // Слой 0 (дальние ели)
    for (const tr of treeLayers[0]) drawSpruce(tr, 0, now, curPX * 14);
    drawFogBand(0, dt, 1, curPX * 16);

    // Слой 1 + дальние путники с фонарями
    for (const tr of treeLayers[1]) drawSpruce(tr, 1, now, curPX * 24);
    for (const f of figures) { if (f.depth <= 0.82) { updateFigure(f, dt); drawFigure(f, now, curPX * 26); } }
    drawFogBand(1, dt, 1.2, curPX * 28);

    // Птицы
    for (const b of birds) {
      b.x += b.vx * dt;
      if (b.x < -30) b.x = width + 30; if (b.x > width + 30) b.x = -30;
      drawBird(b, now, curPX * 12);
    }

    // Слой 2 + ближние путники с фонарями
    for (const tr of treeLayers[2]) drawSpruce(tr, 2, now, curPX * 38);
    for (const f of figures) { if (f.depth > 0.82) { updateFigure(f, dt); drawFigure(f, now, curPX * 42); } }

    // Слой 3 (ближние крупные ели) + туман
    for (const tr of treeLayers[3]) drawSpruce(tr, 3, now, curPX * 55);
    drawFogBand(2, dt, 1.5, curPX * 58);

    // Светлячки по всему лесу
    for (const fl of fireflies) {
      fl.phase += fl.speed * dt;
      fl.x += (fl.vx + Math.sin(fl.phase) * 14) * dt;
      fl.y += fl.vy * dt;
      if (fl.y < -15) { fl.y = height + 15; fl.x = Math.random() * width; }
      if (fl.x < -20) fl.x = width + 20; if (fl.x > width + 20) fl.x = -20;
      ctx.globalAlpha = 0.25 + ((Math.sin(fl.phase * 1.5) + 1) / 2) * 0.75;
      const sz = 22 * fl.scale;
      ctx.drawImage(fl.sprite, fl.x + curPX * 48 - sz / 2, fl.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1;

    if (vignette) ctx.drawImage(vignette, 0, 0);
    requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; prev = performance.now(); requestAnimationFrame(animate); }
  });

  requestAnimationFrame(animate);
})();
