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
  window.addEventListener('resize', scanLetterTips);
})();
(function initLivingForest() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });

  const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  const DPR_CAP = isMobile ? 1.25 : 1.5;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let width = 0, height = 0, quality = isMobile ? 0.8 : 1.0;
  let targetPX = 0, targetPY = 0, curPX = 0, curPY = 0;

  window.addEventListener('mousemove', (e) => {
    targetPX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetPY = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('deviceorientation', (e) => {
    if (e.gamma !== null && e.beta !== null) {
      targetPX = Math.max(-1, Math.min(1, e.gamma / 30));
      targetPY = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    }
  }, { passive: true });

  const SPR_W = 240, SPR_H = 400;
  const Palettes = [
    { trunk: '#232b3d', p: 42, r: 52, b: 78, jit: 22, alpha: 0.92 },
    { trunk: '#151b29', p: 24, r: 30, b: 48, jit: 16, alpha: 0.96 },
    { trunk: '#0a0d15', p: 13, r: 16, b: 26, jit: 10, alpha: 1.0 },
    { trunk: '#030408', p: 5,  r: 6,  b: 11, jit: 4,  alpha: 1.0 }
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

    const tiers = 14 + Math.floor(rnd() * 4);
    const maxHalf = SPR_W * 0.44;

    for (let i = 0; i < tiers; i++) {
      const t = i / (tiers - 1);
      const y = base - H + t * H * 0.985;
      const half = maxHalf * (0.1 + Math.pow(t, 0.8) * 0.95) * (0.86 + rnd() * 0.22);
      const droop = H * (0.03 + 0.055 * t);
      const strands = Math.round(8 + t * 18);

      for (let s = 0; s < strands; s++) {
        const side = rnd() < 0.5 ? -1 : 1;
        const frac = (s + 0.5) / strands;
        const len = half * (0.35 + 0.75 * Math.sqrt(frac)) * (0.78 + rnd() * 0.34);
        const sx = cx + (rnd() - 0.5) * 5;
        const sy = y - rnd() * droop * 0.55;
        const ex = sx + side * len;
        const ey = sy + droop * (0.3 + frac * 0.95);

        const j = (rnd() - 0.5) * pal.jit;
        r.strokeStyle = `rgba(${(pal.p + j) | 0},${(pal.r + j) | 0},${(pal.b + j) | 0},${pal.alpha})`;
        r.lineWidth = (1.4 + t * 2.6) * (0.75 + rnd() * 0.55);
        r.beginPath(); r.moveTo(sx, sy);
        r.quadraticCurveTo(sx + side * len * 0.42, sy + droop * 0.3, ex, ey);
        r.stroke();

        const needles = 1 + Math.floor(rnd() * 4);
        r.lineWidth = 0.7 + rnd() * 1.1;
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

  const spruceSet = [];
  for (let layer = 0; layer < 4; layer++) {
    const variants = [];
    for (let v = 0; v < 3; v++) {
      const seed = 1000 + layer * 131 + v * 37;
      variants.push({ a: bakeSpruce(seed, Palettes[layer]), b: bakeSpruce(seed + 913, Palettes[layer]) });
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
      grad.addColorStop(0, `rgba(62, 72, 102, ${a.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(62, 72, 102, 0)');
      r.fillStyle = grad; r.beginPath(); r.arc(x, y, p, 0, Math.PI * 2); r.fill();
    }
    return c;
  }
  const fogSprites = [bakeFogBlob(11, 360), bakeFogBlob(12, 420), bakeFogBlob(13, 480)];

  function bakeMoon(p) {
    const size = Math.ceil(p * 3.2);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const r = c.getContext('2d');
    const cx = size / 2;

    const halo = r.createRadialGradient(cx, cx, p * 0.85, cx, cx, p * 1.6);
    halo.addColorStop(0, 'rgba(200, 208, 226, 0.48)');
    halo.addColorStop(0.45, 'rgba(150, 162, 190, 0.14)');
    halo.addColorStop(1, 'rgba(150, 162, 190, 0)');
    r.fillStyle = halo; r.fillRect(0, 0, size, size);

    const disc = r.createRadialGradient(cx - p * 0.3, cx - p * 0.3, p * 0.15, cx, cx, p);
    disc.addColorStop(0, '#e9ecf3'); disc.addColorStop(0.7, '#b7bfd0'); disc.addColorStop(1, '#8992a6');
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

  function bakeFirefly(rgb) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const r = c.getContext('2d');
    const g = r.createRadialGradient(32, 32, 0, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,245,210,1)'); g.addColorStop(0.25, `rgba(${rgb},0.75)`); g.addColorStop(1, `rgba(${rgb},0)`);
    r.fillStyle = g; r.fillRect(0, 0, 64, 64);
    return c;
  }
  const fireflyWarm = bakeFirefly('255, 195, 95');
  const fireflyCold = bakeFirefly('130, 220, 210');

  const moonWisps = [];
  for (let i = 0; i < 3; i++) {
    moonWisps.push({ sprite: bakeFogBlob(31 + i, 300), y: 0.2 + i * 0.3, speed: 6 + i * 3.5, alpha: 0.35 + i * 0.1 });
  }

  let stars = [], fogItems = [], figures = [], birds = [], fireflies = [];
  let shootingStar = null, nextShootTimer = 4, skyCanvas = null, vignette = null;
  let moonX = 0, moonY = 0, moonR = 68;

  function buildScene() {
    const rnd = mulberry32(2026);
    skyCanvas = document.createElement('canvas');
    skyCanvas.width = width; skyCanvas.height = height;
    const sctx = skyCanvas.getContext('2d');
    const sky = sctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#04050a'); sky.addColorStop(0.55, '#0a0d18'); sky.addColorStop(1, '#05060c');
    sctx.fillStyle = sky; sctx.fillRect(0, 0, width, height);

    stars = [];
    for (let i = 0; i < (isMobile ? 70 : 150); i++) {
      stars.push({ x: rnd() * width, y: rnd() * height * 0.58, p: 0.5 + rnd() * 1.1, phase: rnd() * Math.PI * 2, speed: 0.5 + rnd() * 1.4 });
    }

    fogItems = [];
    for (let i = 0; i < (isMobile ? 10 : 18); i++) {
      fogItems.push({ x: rnd() * width, y: height * (0.32 + rnd() * 0.55), sprite: fogSprites[i % 3], scale: 1.2 + rnd() * 2.2, vx: (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 12), alpha: 0.5 + rnd() * 0.5, band: i % 3 });
    }

    figures = [];
    const figCount = isMobile ? 5 : 7;
    for (let i = 0; i < figCount; i++) {
      const deep = i < 2;
      figures.push({
        x: (width / figCount) * i + rnd() * 80,
        dir: i % 2 === 0 ? 1 : -1,
        speed: (deep ? 10 : 17) + rnd() * 10,
        depth: deep ? 0.68 + rnd() * 0.08 : 0.95 + rnd() * 0.2,
        phase: rnd() * Math.PI * 2,
        groundF: deep ? 0.64 + rnd() * 0.05 : 0.74 + rnd() * 0.08,
        lampFlick: rnd() * Math.PI * 2,
        pauseTimer: 2.5 + rnd() * 6,
        pausedFor: 0
      });
    }

    birds = [];
    for (let i = 0; i < 3; i++) {
      birds.push({ x: rnd() * width, y: height * (0.12 + rnd() * 0.16), vx: (rnd() < 0.5 ? -1 : 1) * (16 + rnd() * 14), vy: (rnd() - 0.5) * 4, phase: rnd() * Math.PI * 2, flap: 1.8 + rnd() * 1.2, scale: 0.7 + rnd() * 0.5 });
    }

    fireflies = [];
    for (let i = 0; i < (isMobile ? 18 : 36); i++) {
      fireflies.push({ x: rnd() * width, y: height * (0.45 + rnd() * 0.52), scale: 0.5 + rnd() * 0.7, vx: (rnd() - 0.5) * 14, vy: -4 - rnd() * 8, phase: rnd() * Math.PI * 2, speed: 0.6 + rnd() * 1.1, sprite: rnd() > 0.35 ? fireflyWarm : fireflyCold });
    }

    vignette = document.createElement('canvas');
    vignette.width = width; vignette.height = height;
    const vg = vignette.getContext('2d');
    const grad = vg.createRadialGradient(width / 2, height * 0.45, Math.min(width, height) * 0.25, width / 2, height * 0.5, Math.max(width, height) * 0.75);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); grad.addColorStop(1, 'rgba(0,0,0,0.58)');
    vg.fillStyle = grad; vg.fillRect(0, 0, width, height);
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP) * quality;
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    moonR = Math.max(54, Math.min(115, Math.min(width, height) * 0.13));
    moonX = width * 0.5; moonY = height * 0.19;
    buildScene();
  }
  window.addEventListener('resize', resize);
  resize();

  function makeTrees(layer, count, rnd) {
    const trees = [];
    for (let i = 0; i < count; i++) {
      let x = (i + rnd()) / count;
      if (Math.abs(x - 0.5) < 0.07 + layer * 0.03) x += (x < 0.5 ? -0.1 : 0.1);
      trees.push({ xf: Math.min(1.04, Math.max(-0.04, x)), groundF: [0.81, 0.86, 0.93, 1.03][layer] + (rnd() - 0.5) * 0.06, h: height * ([0.34, 0.48, 0.62, 0.78][layer] + rnd() * 0.16), swaySpeed: 0.9 + rnd() * 0.8, phase: rnd() * Math.PI * 2, spriteIdx: Math.floor(rnd() * 3) });
    }
    return trees;
  }

  let treeLayers = [[], [], [], []];
  {
    const rnd = mulberry32(555);
    treeLayers = [makeTrees(0, isMobile ? 14 : 26, rnd), makeTrees(1, isMobile ? 9 : 17, rnd), makeTrees(2, isMobile ? 6 : 11, rnd), makeTrees(3, isMobile ? 3 : 6, rnd)];
  }

  function drawSpruce(tree, layer, time, parallaxX) {
    const x = tree.xf * width + parallaxX, groundY = tree.groundF * height, scale = tree.h / SPR_H;
    const windGust = Math.sin(time * 0.00055 - tree.xf * 4.2) * 0.5 + 0.5;
    const sway = Math.sin(time * 0.0006 * tree.swaySpeed + tree.phase) * (0.008 + windGust * 0.016) * (1 + layer * 0.25);

    ctx.save(); ctx.translate(x, groundY); ctx.rotate(sway);
    const spr = spruceSet[layer][tree.spriteIdx];
    ctx.drawImage(spr.a, -SPR_W * scale / 2, -SPR_H * scale, SPR_W * scale, SPR_H * scale);
    ctx.globalAlpha = 0.25 + 0.35 * Math.sin(time * 0.0012 + tree.phase * 3 + windGust * 2);
    ctx.drawImage(spr.b, -SPR_W * scale / 2, -SPR_H * scale, SPR_W * scale, SPR_H * scale);
    ctx.globalAlpha = 1; ctx.restore();
  }

  function drawMoon(time, px, py) {
    const mx = moonX + px, my = moonY + py, breathe = 0.92 + 0.08 * Math.sin(time * 0.0006);
    ctx.globalAlpha = breathe;
    const scale = moonR / (moonSprite.width / 3.2), size = moonSprite.width * scale;
    ctx.drawImage(moonSprite, mx - size / 2, my - size / 2, size, size);

    ctx.save(); ctx.beginPath(); ctx.arc(mx, my, moonR * 0.98, 0, Math.PI * 2); ctx.clip();
    for (const wisp of moonWisps) {
      const wy = my - moonR + (wisp.y * 2 * moonR) % (moonR * 2.4);
      const wx = ((time * wisp.speed * 0.001 * 18) % (moonR * 4)) - moonR * 2 + mx;
      ctx.globalAlpha = wisp.alpha * breathe;
      ctx.drawImage(wisp.sprite, wx - moonR * 1.6, wy - moonR * 0.8, moonR * 3.2, moonR * 1.6);
    }
    ctx.restore(); ctx.globalAlpha = 1;

    const ringT = (time % 11000) / 11000, rr = moonR * (1.15 + ringT * 1.4);
    ctx.strokeStyle = `rgba(190, 200, 224, ${(0.24 * (1 - ringT) * breathe).toFixed(3)})`;
    ctx.lineWidth = 1.5 + ringT * 2.5;
    ctx.beginPath(); ctx.arc(mx, my, rr, 0, Math.PI * 2); ctx.stroke();
  }

  function drawFigure(f, time, px) {
    const c = Math.max(0.65, Math.min(width, height) / 720) * f.depth;
    const baseY = f.groundF * height;
    const isStopped = f.pausedFor > 0;
    const walkCycle = isStopped ? 0 : time * 0.0065 + f.phase;
    const bob = isStopped ? 0 : Math.abs(Math.sin(walkCycle)) * 4.2 * c;
    const tilt = isStopped ? 0.04 * f.dir : Math.sin(walkCycle) * 0.045 * f.dir;
    const legOff = isStopped ? 0 : Math.sin(walkCycle) * 8 * c;

    ctx.save();
    ctx.translate(f.x + px, baseY - bob);
    ctx.rotate(tilt);

    ctx.fillStyle = '#070910';
    ctx.strokeStyle = 'rgba(130, 148, 185, 0.22)';
    ctx.lineWidth = 1.1 * c;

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

    const flick = 0.78 + 0.22 * Math.sin(time * 0.006 + f.lampFlick);
    const lx = (isStopped ? 21 : 16) * c * f.dir;
    const ly = -38 * c + (isStopped ? -14 * c : 0);
    const glowSize = (isStopped ? 92 : 68) * c;

    ctx.globalAlpha = 0.85 * flick;
    ctx.drawImage(fireflyWarm, lx - glowSize / 2, ly - glowSize / 2, glowSize, glowSize);
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath(); ctx.arc(lx, ly, 2.4 * c, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }
  function drawBird(b, time, px) {
    const wingY = Math.sin(time * 0.004 * b.flap + b.phase) * 5 * b.scale, bx = b.x + px;
    ctx.strokeStyle = 'rgba(8, 10, 16, 0.9)'; ctx.lineWidth = 2 * b.scale; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - 9 * b.scale, b.y + wingY); ctx.quadraticCurveTo(bx - 4 * b.scale, b.y - wingY * 0.6, bx, b.y); ctx.quadraticCurveTo(bx + 4 * b.scale, b.y - wingY * 0.6, bx + 9 * b.scale, b.y + wingY); ctx.stroke();
  }

  function drawFogBand(band, dt, speedMul, px) {
    for (const f of fogItems) {
      if (f.band !== band) continue;
      f.x += f.vx * speedMul * dt;
      if (f.x - 300 > width + 200) f.x = -300; if (f.x + 300 < -200) f.x = width + 300;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.sprite, f.x + px - f.sprite.width * f.scale / 2, f.y - f.sprite.height * f.scale / 2, f.sprite.width * f.scale, f.sprite.height * f.scale);
    }
    ctx.globalAlpha = 1;
  }

  function updateFigure(f, dt) {
    if (f.pausedFor > 0) {
      f.pausedFor -= dt;
      if (f.pausedFor <= 0) { f.pauseTimer = 5 + Math.random() * 10; if (Math.random() < 0.35) f.dir *= -1; }
    } else {
      f.x += f.dir * f.speed * dt; f.pauseTimer -= dt;
      if (f.pauseTimer <= 0 && f.x > width * 0.15 && f.x < width * 0.85) f.pausedFor = 2.2 + Math.random() * 2.5;
    }
    if (f.x < -60) f.x = width + 60; if (f.x > width + 60) f.x = -60;
  }

  let prev = performance.now(), fpsAcc = 0, fpsFrames = 0, running = true;

  function animate(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    curPX += (targetPX - curPX) * Math.min(1, dt * 4); curPY += (targetPY - curPY) * Math.min(1, dt * 4);

    fpsAcc += dt; fpsFrames++;
    if (fpsFrames >= 50) {
      const avgMs = (fpsAcc / fpsFrames) * 1000; fpsAcc = 0; fpsFrames = 0;
      if (avgMs > 26 && quality > 0.55) { quality = Math.max(0.55, quality - 0.15); resize(); }
      else if (avgMs < 13 && quality < 1) { quality = Math.min(1, quality + 0.1); resize(); }
    }

    ctx.drawImage(skyCanvas, 0, 0);
    ctx.fillStyle = '#dce2f2';
    for (const st of stars) { ctx.globalAlpha = 0.25 + ((Math.sin(now * 0.001 * st.speed + st.phase) + 1) / 2) * 0.65; ctx.fillRect(st.x + curPX * 4, st.y + curPY * 3, st.p, st.p); }
    ctx.globalAlpha = 1;

    nextShootTimer -= dt;
    if (nextShootTimer <= 0 && !shootingStar) {
      shootingStar = { x: width * (0.15 + Math.random() * 0.7), y: height * (0.04 + Math.random() * 0.2), vx: (Math.random() < 0.5 ? -1 : 1) * (320 + Math.random() * 180), vy: 140 + Math.random() * 90, life: 0.55 };
      nextShootTimer = 7 + Math.random() * 11;
    }
    if (shootingStar) {
      const s = shootingStar; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) shootingStar = null;
      else { ctx.strokeStyle = `rgba(235, 240, 255, ${(s.life * 1.6).toFixed(2)})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.08, s.y - s.vy * 0.08); ctx.stroke(); }
    }

    drawMoon(now, curPX * 8, curPY * 6);
    for (const tr of treeLayers[0]) drawSpruce(tr, 0, now, curPX * 14);
    drawFogBand(0, dt, 1, curPX * 16);

    for (const tr of treeLayers[1]) drawSpruce(tr, 1, now, curPX * 24);
    for (const f of figures) { if (f.depth <= 0.78) { updateFigure(f, dt); drawFigure(f, now, curPX * 26); } }
    drawFogBand(1, dt, 1.2, curPX * 28);

    for (const b of birds) {
      b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(now * 0.002 + b.phase) * 0.2;
      if (b.x < -30) b.x = width + 30; if (b.x > width + 30) b.x = -30;
      if (b.y < height * 0.06 || b.y > height * 0.34) b.vy *= -1;
      drawBird(b, now, curPX * 12);
    }

    for (const tr of treeLayers[2]) drawSpruce(tr, 2, now, curPX * 38);
    for (const f of figures) { if (f.depth > 0.78) { updateFigure(f, dt); drawFigure(f, now, curPX * 42); } }

    for (const tr of treeLayers[3]) drawSpruce(tr, 3, now, curPX * 55);
    drawFogBand(2, dt, 1.5, curPX * 58);

    for (const fl of fireflies) {
      fl.phase += fl.speed * dt; fl.x += (fl.vx + Math.sin(fl.phase) * 12) * dt; fl.y += fl.vy * dt;
      if (fl.y < height * 0.35) { fl.y = height + 10; fl.x = Math.random() * width; }
      if (fl.x < -20) fl.x = width + 20; if (fl.x > width + 20) fl.x = -20;
      ctx.globalAlpha = 0.25 + ((Math.sin(fl.phase * 1.4) + 1) / 2) * 0.7;
      const sz = 20 * fl.scale;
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
