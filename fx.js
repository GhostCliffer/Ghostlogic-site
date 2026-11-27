'use strict';

/* =========================================================
   GHOSTLOGIC — живой фон.
   Лес = детальные спрайты елей (пряди хвои, не конусы),
   качание стволов + колыхание листвы (спрайт-двойник),
   луна с проблесками и сиянием, туман, путники с лампами,
   птицы, светлячки. Всё тяжёлое запечено в спрайты —
   в кадре только дешёвые drawImage.
   ========================================================= */

/* ---------- 1. КРОВЬ: нити из-под всех букв ---------- */
(function blood() {
  const dripsContainer = document.getElementById('drips-container');
  if (!dripsContainer) return;
  const totalDrips = 38;
  for (let i = 0; i < totalDrips; i++) {
    const thread = document.createElement('div');
    thread.classList.add('blood-thread');
    const basePercent = (i / totalDrips) * 96 + 1.5;
    const jitter = (Math.random() - 0.5) * 1.5;
    const leftPos = Math.max(1, Math.min(98, basePercent + jitter));
    const width = 2.5 + Math.random() * 3;
    const maxLen = 18 + Math.random() * 34;
    const duration = 3.2 + Math.random() * 4.5;
    thread.style.left = leftPos + '%';
    thread.style.width = width + 'px';
    thread.style.setProperty('--max-len', maxLen + 'px');
    thread.style.animationDuration = duration + 's';
    thread.style.animationDelay = (-Math.random() * duration) + 's';
    dripsContainer.appendChild(thread);
  }
})();

/* ---------- 2. ФОН ---------- */
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 720;
const DPR_CAP = isMobile ? 1.25 : 1.5;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let width = 0, height = 0;
let quality = isMobile ? 0.75 : 1.0;

/* ---------- Спрайты елей: пряди хвои, не конусы ---------- */
const SPR_W = 240, SPR_H = 400;

const PALETTES = [
  { trunk: '#2a3247', r: 46, g: 56, b: 84,  jit: 26, alpha: 0.92 }, // дальний
  { trunk: '#161c2b', r: 26, g: 32, b: 50,  jit: 18, alpha: 0.95 }, // средний
  { trunk: '#0a0d15', r: 13, g: 16, b: 26,  jit: 10, alpha: 1.0  }, // ближний
  { trunk: '#020306', r: 5,  g: 6,  b: 11,  jit: 4,  alpha: 1.0  }  // передний
];

function bakeSpruce(seed, pal) {
  const rnd = mulberry32(seed);
  const c = document.createElement('canvas');
  c.width = SPR_W; c.height = SPR_H;
  const g = c.getContext('2d');
  g.lineCap = 'round';
  const cx = SPR_W / 2, base = SPR_H - 2;
  const H = SPR_H * (0.88 + rnd() * 0.12);
  const trunkW = SPR_W * 0.035;

  // ствол
  g.fillStyle = pal.trunk;
  g.beginPath();
  g.moveTo(cx - trunkW / 2, base);
  g.quadraticCurveTo(cx - trunkW * 0.2, base - H * 0.55, cx - 1.4, base - H + 8);
  g.lineTo(cx + 1.4, base - H + 8);
  g.quadraticCurveTo(cx + trunkW * 0.22, base - H * 0.55, cx + trunkW / 2, base);
  g.closePath();
  g.fill();

  // крона: ярусы поникших прядей хвои
  const tiers = 13 + Math.floor(rnd() * 4);
  const maxHalf = SPR_W * 0.44;

  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = base - H + t * H * 0.985;
    const half = maxHalf * (0.10 + Math.pow(t, 0.8) * 0.95) * (0.86 + rnd() * 0.28);
    const droop = H * (0.03 + 0.055 * t);
    const strands = Math.round(8 + t * 18);

    for (let s = 0; s < strands; s++) {
      const side = rnd() < 0.5 ? -1 : 1;
      const frac = (s + 0.5) / strands;
      const len = half * (0.35 + 0.75 * Math.sqrt(frac)) * (0.78 + rnd() * 0.44);
      const sx = cx + (rnd() - 0.5) * 5;
      const sy = y - rnd() * droop * 0.55;
      const ex = sx + side * len;
      const ey = sy + droop * (0.3 + frac * 0.95);

      const j = (rnd() - 0.5) * pal.jit;
      g.strokeStyle = 'rgba(' + ((pal.r + j) | 0) + ',' + ((pal.g + j) | 0) + ',' + ((pal.b + j) | 0) + ',' + pal.alpha + ')';
      g.lineWidth = (1.4 + t * 2.6) * (0.75 + rnd() * 0.55);
      g.beginPath();
      g.moveTo(sx, sy);
      g.quadraticCurveTo(sx + side * len * 0.42, sy + droop * 0.3, ex, ey);
      g.stroke();

      // хвоинки-иголки на конце пряди — рваная живая кромка
      const k = 1 + Math.floor(rnd() * 4);
      g.lineWidth = 0.7 + rnd() * 1.1;
      for (let q = 0; q < k; q++) {
        g.beginPath();
        g.moveTo(ex, ey);
        g.lineTo(ex + side * (3 + rnd() * 8), ey + (2 + rnd() * 9));
        g.stroke();
      }
    }

    // тень под ярусом — глубина кроны
    g.strokeStyle = 'rgba(0,0,0,' + (0.22 + t * 0.25) + ')';
    g.lineWidth = 2 + t * 2;
    g.beginPath();
    g.moveTo(cx - half * 0.8, y + droop * 0.9);
    g.quadraticCurveTo(cx, y + droop * 1.15, cx + half * 0.8, y + droop * 0.9);
    g.stroke();
  }
  return c;
}

/* двойники — второй вариант листвы того же дерева: мерцание = колыхание */
const spruceSet = [];
{
  const rnd = mulberry32(777);
  for (let layer = 0; layer < 4; layer++) {
    const variants = [];
    for (let v = 0; v < 3; v++) {
      const seed = 1000 + layer * 131 + v * 37;
      variants.push({
        a: bakeSpruce(seed, PALETTES[layer]),
        b: bakeSpruce(seed + 913, PALETTES[layer])
      });
    }
    spruceSet.push(variants);
  }
}

/* ---------- Спрайты тумана ---------- */
function bakeFogBlob(seed, size) {
  const rnd = mulberry32(seed);
  const c = document.createElement('canvas');
  c.width = size; c.height = Math.round(size * 0.55);
  const g = c.getContext('2d');
  for (let i = 0; i < 14; i++) {
    const x = size * (0.15 + rnd() * 0.7);
    const y = c.height * (0.3 + rnd() * 0.4);
    const r = size * (0.12 + rnd() * 0.22);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.05 + rnd() * 0.06;
    grad.addColorStop(0, 'rgba(58, 66, 92, ' + a + ')');
    grad.addColorStop(1, 'rgba(58, 66, 92, 0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}
const fogSprites = [bakeFogBlob(11, 360), bakeFogBlob(12, 420), bakeFogBlob(13, 480)];

/* ---------- Спрайт луны ---------- */
function bakeMoon(r) {
  const size = Math.ceil(r * 3);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const cx = size / 2;

  const halo = g.createRadialGradient(cx, cx, r * 0.85, cx, cx, r * 1.6);
  halo.addColorStop(0, 'rgba(200, 208, 226, 0.5)');
  halo.addColorStop(0.45, 'rgba(150, 162, 190, 0.16)');
  halo.addColorStop(1, 'rgba(150, 162, 190, 0)');
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);

  const disc = g.createRadialGradient(cx - r * 0.3, cx - r * 0.3, r * 0.15, cx, cx, r);
  disc.addColorStop(0, '#e9ecf3');
  disc.addColorStop(0.7, '#b7bfd0');
  disc.addColorStop(1, '#8992a6');
  g.fillStyle = disc;
  g.beginPath(); g.arc(cx, cx, r, 0, Math.PI * 2); g.fill();

  const rnd = mulberry32(42);
  g.globalAlpha = 0.16;
  g.fillStyle = '#4d5568';
  for (let i = 0; i < 13; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * r * 0.75;
    const mx = cx + Math.cos(a) * d, my = cx + Math.sin(a) * d;
    const mr = r * (0.06 + rnd() * 0.13);
    g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  return c;
}
const moonSprite = bakeMoon(110);

/* полосы-проблески по диску луны */
const moonWisps = [];
for (let i = 0; i < 3; i++) {
  moonWisps.push({
    sprite: bakeFogBlob(31 + i, 300),
    y: 0.2 + i * 0.3,
    speed: 5 + i * 3,
    alpha: 0.35 + i * 0.1
  });
}

/* ---------- Состояние сцены ---------- */
let stars = [], fogItems = [], figures = [], birds = [], fireflies = [];
let vignette = null;
let moonX = 0, moonY = 0, moonR = 70;

function buildScene() {
  const rnd = mulberry32(2024);
  const counts = isMobile ? [14, 9, 6, 3] : [26, 17, 11, 6];

  stars = [];
  const starCount = isMobile ? 70 : 150;
  for (let i = 0; i < starCount; i++) {
    stars.push({
      x: rnd() * width, y: rnd() * height * 0.6,
      r: 0.4 + rnd() * 1.1,
      phase: rnd() * Math.PI * 2,
      speed: 0.4 + rnd() * 1.2
    });
  }

  fogItems = [];
  const fogCount = isMobile ? 10 : 20;
  for (let i = 0; i < fogCount; i++) {
    fogItems.push({
      x: rnd() * width,
      y: height * (0.3 + rnd() * 0.55),
      sprite: fogSprites[i % 3],
      scale: 1.2 + rnd() * 2.2,
      vx: (rnd() < 0.5 ? -1 : 1) * (4 + rnd() * 10),
      alpha: 0.5 + rnd() * 0.5,
      band: i % 3 // в какой туманный проход попадает
    });
  }

  figures = [];
  const figDefs = isMobile ? 4 : 6;
  for (let i = 0; i < figDefs; i++) {
    const deep = i < 2;
    figures.push({
      x: rnd() * width,
      dir: rnd() < 0.5 ? -1 : 1,
      speed: (deep ? 6 : 12) + rnd() * 10,
      depth: deep ? 0.5 + rnd() * 0.1 : 0.85 + rnd() * 0.15,
      phase: rnd() * Math.PI * 2,
      groundF: deep ? 0.8 : 0.88 + rnd() * 0.1,
      lampFlick: rnd() * Math.PI * 2
    });
  }

  birds = [];
  for (let i = 0; i < 2; i++) {
    birds.push({
      x: rnd() * width, y: height * (0.12 + rnd() * 0.15),
      vx: (rnd() < 0.5 ? -1 : 1) * (14 + rnd() * 12),
      vy: (rnd() - 0.5) * 4,
      phase: rnd() * Math.PI * 2,
      flap: 1.6 + rnd() * 1.2,
      scale: 0.7 + rnd() * 0.5
    });
  }

  fireflies = [];
  const flyCount = isMobile ? 16 : 34;
  for (let i = 0; i < flyCount; i++) {
    fireflies.push({
      x: rnd() * width, y: height * (0.45 + rnd() * 0.5),
      radius: 1 + rnd() * 1.6,
      vx: (rnd() - 0.5) * 0.4,
      vy: -0.1 - rnd() * 0.3,
      phase: rnd() * Math.PI * 2,
      speed: 0.4 + rnd() * 0.8,
      color: rnd() > 0.35 ? '255, 205, 105' : '120, 215, 205'
    });
  }

  // виньетка запекается один раз на размер
  vignette = document.createElement('canvas');
  vignette.width = width; vignette.height = height;
  const vg = vignette.getContext('2d');
  const grad = vg.createRadialGradient(width / 2, height * 0.45, Math.min(width, height) * 0.35, width / 2, height * 0.5, Math.max(width, height) * 0.75);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.55)');
  vg.fillStyle = grad;
  vg.fillRect(0, 0, width, height);
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP) * quality;
  width = window.innerWidth; height = window.innerHeight;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  canvas.style.width = width + 'px';
  canvas.style.height = height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  moonR = Math.max(58, Math.min(125, Math.min(width, height) * 0.11));
  moonX = width / 2;
  moonY = height * 0.2;
  buildScene();
}
window.addEventListener('resize', resize);
resize();

/* ---------- Отрисовка ели ---------- */
function drawSpruce(tree, layer, time) {
  const x = tree.xf * width;
  const groundY = tree.groundF * height;
  const scale = tree.h / SPR_H;
  const sway = Math.sin(time * 0.00045 * tree.swaySpeed + tree.phase) * 0.0045 * (1 + layer * 0.6);

  ctx.save();
  ctx.translate(x, groundY);
  ctx.rotate(sway);
  const spr = spruceSet[layer][tree.spriteIdx];
  ctx.drawImage(spr.a, -SPR_W * scale / 2, -SPR_H * scale, SPR_W * scale, SPR_H * scale);
  // колыхание листвы: двойник с колеблющейся прозрачностью
  ctx.globalAlpha = 0.22 + 0.22 * Math.sin(time * 0.0009 + tree.phase * 3);
  ctx.drawImage(spr.b, -SPR_W * scale / 2, -SPR_H * scale, SPR_W * scale, SPR_H * scale);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function makeTrees(layer, count, rnd) {
  const trees = [];
  for (let i = 0; i < count; i++) {
    const xf = (i + rnd()) / count;
    let x = xf;
    const distFromCenter = Math.abs(x - 0.5);
    if (distFromCenter < 0.07 + layer * 0.03) x += (x < 0.5 ? -0.1 : 0.1);
    trees.push({
      xf: Math.min(1.02, Math.max(-0.02, x)),
      groundF: [0.8, 0.85, 0.92, 1.02][layer] + (rnd() - 0.5) * 0.06,
      h: height * ([0.34, 0.48, 0.62, 0.78][layer] + rnd() * 0.16),
      swaySpeed: 0.8 + rnd() * 0.9,
      phase: rnd() * Math.PI * 2,
      spriteIdx: Math.floor(rnd() * 3)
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

/* ---------- Луна ---------- */
function drawMoon(time) {
  const breathe = 0.9 + 0.1 * Math.sin(time * 0.0006);
  ctx.globalAlpha = breathe;
  const s = moonSprite.width / 3; // радиус в спрайте
  const scale = moonR / s;
  const size = moonSprite.width * scale;
  ctx.drawImage(moonSprite, moonX - size / 2, moonY - size / 2, size, size);

  // проблески: туман, ползущий по диску
  ctx.save();
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR * 0.98, 0, Math.PI * 2);
  ctx.clip();
  for (const wisp of moonWisps) {
    const wy = moonY - moonR + (wisp.y * 2 * moonR) % (moonR * 2.4);
    const wx = ((time * wisp.speed) % (moonR * 4)) - moonR * 2;
    ctx.globalAlpha = wisp.alpha * breathe;
    const ws = moonR * 1.6;
    ctx.drawImage(wisp.sprite, wx - ws, wy - ws * 0.5, ws * 2, ws);
  }
  ctx.restore();
  ctx.globalAlpha = 1;

  // пульсирующее кольцо-сияние
  const ringT = (time % 11000) / 11000;
  const rr = moonR * (1.15 + ringT * 1.4);
  const ra = 0.28 * (1 - ringT) * breathe;
  ctx.strokeStyle = 'rgba(190, 200, 224, ' + ra.toFixed(3) + ')';
  ctx.lineWidth = 1.5 + ringT * 3;
  ctx.beginPath();
  ctx.arc(moonX, moonY, rr, 0, Math.PI * 2);
  ctx.stroke();
}

/* ---------- Путники с лампами ---------- */
function drawFigure(f, time) {
  const s = Math.min(width, height) / 900 * f.depth;
  const baseY = f.groundF * height;
  const walkCycle = time * 0.006 + f.phase;
  const bob = Math.abs(Math.sin(walkCycle)) * 4 * s;
  const tilt = Math.sin(walkCycle) * 0.04 * f.dir;
  const legOff = Math.sin(walkCycle) * 7 * s;

  ctx.save();
  ctx.translate(f.x, baseY - bob);
  ctx.rotate(tilt);

  // свечение вокруг
  const glow = ctx.createRadialGradient(0, -45 * s, 5, 0, -45 * s, 110 * s);
  glow.addColorStop(0, 'rgba(65, 78, 105, 0.2)');
  glow.addColorStop(1, 'rgba(5, 5, 8, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, -45 * s, 110 * s, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#05060a';
  // ноги
  ctx.beginPath();
  ctx.moveTo(-7 * s, -28 * s); ctx.lineTo(-10 * s, -5 * s + legOff * 0.4);
  ctx.lineTo(-5 * s, -5 * s + legOff * 0.4); ctx.lineTo(-3 * s, -28 * s);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(3 * s, -28 * s); ctx.lineTo(5 * s, -5 * s - legOff * 0.4);
  ctx.lineTo(10 * s, -5 * s - legOff * 0.4); ctx.lineTo(7 * s, -28 * s);
  ctx.closePath(); ctx.fill();
  // плащ
  const coatSway = Math.sin(walkCycle * 2) * 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(-11 * s, -68 * s); ctx.lineTo(11 * s, -68 * s);
  ctx.lineTo(17 * s + coatSway, -18 * s);
  ctx.quadraticCurveTo(0, -22 * s, -17 * s + coatSway, -18 * s);
  ctx.closePath(); ctx.fill();
  // голова и капюшон
  ctx.beginPath(); ctx.arc(0, -77 * s, 8.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8 * s, -75 * s);
  ctx.quadraticCurveTo(0, -91 * s, 8 * s, -75 * s);
  ctx.closePath(); ctx.fill();

  // лампа с живым пламенем
  const flick = 0.75 + 0.25 * Math.sin(time * 0.004 + f.lampFlick) * Math.sin(time * 0.0017 + f.lampFlick * 2);
  const lx = 15 * s * f.dir, ly = -36 * s;
  const lampGlow = ctx.createRadialGradient(lx, ly, 0, lx, ly, 30 * s);
  lampGlow.addColorStop(0, 'rgba(255, 195, 95, ' + (0.6 * flick).toFixed(3) + ')');
  lampGlow.addColorStop(0.4, 'rgba(220, 130, 50, ' + (0.18 * flick).toFixed(3) + ')');
  lampGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath(); ctx.arc(lx, ly, 30 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255, 210, 120, ' + (0.9 * flick).toFixed(3) + ')';
  ctx.beginPath(); ctx.arc(lx, ly, 2.2 * s, 0, Math.PI * 2); ctx.fill();
  // пул света на земле
  const pool = ctx.createRadialGradient(lx, baseY - bob + 2, 2, lx, baseY - bob + 2, 42 * s);
  pool.addColorStop(0, 'rgba(255, 190, 100, ' + (0.1 * flick).toFixed(3) + ')');
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.beginPath(); ctx.ellipse(lx, baseY - bob + 2, 42 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

/* ---------- Птицы ---------- */
function drawBird(b, time) {
  const flap = Math.sin(time * 0.001 * b.flap + b.phase);
  const wingY = flap * 5 * b.scale;
  ctx.strokeStyle = 'rgba(8, 10, 16, 0.9)';
  ctx.lineWidth = 2 * b.scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - 9 * b.scale, b.y + wingY);
  ctx.quadraticCurveTo(b.x - 4 * b.scale, b.y - wingY * 0.6, b.x, b.y);
  ctx.quadraticCurveTo(b.x + 4 * b.scale, b.y - wingY * 0.6, b.x + 9 * b.scale, b.y + wingY);
  ctx.stroke();
}

/* ---------- Туман ---------- */
function drawFogBand(band, time, speedMul) {
  for (const f of fogItems) {
    if (f.band !== band) continue;
    f.x += f.vx * speedMul * 0.016;
    if (f.x - 300 > width + 200) f.x = -300;
    if (f.x + 300 < -200) f.x = width + 300;
    const s = f.scale;
    ctx.globalAlpha = f.alpha;
    ctx.drawImage(f.sprite, f.x - f.sprite.width * s / 2, f.y - f.sprite.height * s / 2, f.sprite.width * s, f.sprite.height * s);
  }
  ctx.globalAlpha = 1;
}

/* ---------- Главный цикл + стражник FPS ---------- */
let prev = performance.now();
let fpsAcc = 0, fpsFrames = 0;
let running = true;

function animate(now) {
  if (!running) return;
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  const time = now;

  // стражник FPS: просело — тихо снижаем качество, запас — поднимаем
  fpsAcc += dt; fpsFrames++;
  if (fpsFrames >= 50) {
    const avg = (fpsAcc / fpsFrames) * 1000;
    fpsAcc = 0; fpsFrames = 0;
    if (avg > 26 && quality > 0.55) { quality = Math.max(0.55, quality - 0.1); resize(); }
    else if (avg < 13 && quality < 1) { quality = Math.min(1, quality + 0.05); resize(); }
  }

  // небо
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#04050a');
  sky.addColorStop(0.55, '#0a0d18');
  sky.addColorStop(1, '#05060c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // звёзды
  for (const st of stars) {
    const a = 0.25 + ((Math.sin(time * 0.001 * st.speed + st.phase) + 1) / 2) * 0.6;
    ctx.fillStyle = 'rgba(220, 226, 240, ' + a.toFixed(3) + ')';
    ctx.fillRect(st.x, st.y, st.r, st.r);
  }

  drawMoon(time);

  // слой 0 — дальний
  for (const tr of treeLayers[0]) drawSpruce(tr, 0, time);
  drawFogBand(0, time, 1);

  // слой 1
  for (const tr of treeLayers[1]) drawSpruce(tr, 1, time);

  // дальние путники
  for (const f of figures) {
    if (f.depth <= 0.6) {
      f.x += f.dir * f.speed * dt;
      if (f.x < -60) f.x = width + 60;
      if (f.x > width + 60) f.x = -60;
      drawFigure(f, time);
    }
  }
  drawFogBand(1, time, 1);

  // птицы
  for (const b of birds) {
    b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(time * 0.002 + b.phase) * 0.2;
    if (b.x < -30) b.x = width + 30;
    if (b.x > width + 30) b.x = -30;
    if (b.y < height * 0.06 || b.y > height * 0.34) b.vy *= -1;
    drawBird(b, time);
  }

  // слой 2
  for (const tr of treeLayers[2]) drawSpruce(tr, 2, time);

  // ближние путники
  for (const f of figures) {
    if (f.depth > 0.6) {
      f.x += f.dir * f.speed * dt;
      if (f.x < -60) f.x = width + 60;
      if (f.x > width + 60) f.x = -60;
      drawFigure(f, time);
    }
  }

  // слой 3 — передний, редкий и крупный
  for (const tr of treeLayers[3]) drawSpruce(tr, 3, time);

  // стелющийся туман у земли
  drawFogBand(2, time, 1.6);

  // светлячки
  for (const fly of fireflies) {
    fly.phase += fly.speed * dt;
    fly.x += fly.vx + Math.sin(fly.phase) * 0.3;
    fly.y += fly.vy;
    if (fly.y < height * 0.35) { fly.y = height + 10; fly.x = Math.random() * width; }
    if (fly.x < -20) fly.x = width + 20;
    if (fly.x > width + 20) fly.x = -20;
    const a = 0.25 + ((Math.sin(fly.phase) + 1) / 2) * 0.7;
    const gl = ctx.createRadialGradient(fly.x, fly.y, 0, fly.x, fly.y, fly.radius * 6);
    gl.addColorStop(0, 'rgba(' + fly.color + ',' + (a * 0.7).toFixed(3) + ')');
    gl.addColorStop(1, 'rgba(' + fly.color + ',0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(fly.x, fly.y, fly.radius * 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(fly.x, fly.y, fly.radius * 0.55, 0, Math.PI * 2); ctx.fill();
  }

  // виньетка
  if (vignette) ctx.drawImage(vignette, 0, 0);

  requestAnimationFrame(animate);
}

document.addEventListener('visibilitychange', function () {
  if (document.hidden) { running = false; }
  else if (!running) { running = true; prev = performance.now(); requestAnimationFrame(animate); }
});

requestAnimationFrame(animate);
