/* ============================================================
   GHOSTLOGIC • fx.js
   Два canvas: WebGL-луна (процедурные кратеры) + 2D-лес
   Каждое дерево колышется по-своему, ветер порывистый
   ============================================================ */

(function () {
  'use strict';

  const moonCanvas = document.getElementById('moon-canvas');
  const bgCanvas = document.getElementById('bg-canvas');
  const gl = moonCanvas.getContext('webgl') || moonCanvas.getContext('experimental-webgl');
  const ctx = bgCanvas.getContext('2d');

  let W = 0, H = 0, DPR = 1;
  let time = 0;

  const stars = [];
  const fireflies = [];
  const trees = [];
  const TREE_LAYERS = 3;

  // ========== WebGL: Луна с кратерами ==========
  const moonVertSrc = `
    attribute vec2 a_position;
    void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
  `;

  const moonFragSrc = `
    precision mediump float;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_moonCenter;   // в пикселях
    uniform float u_moonRadius;  // в пикселях

    // Simplex 2D noise
    vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec2 mod289(vec2 x){return x-floor(x*(1.0/289.0))*289.0;}
    vec3 permute(vec3 x){return mod289(((x*34.0)+1.0)*x);}
    float snoise(vec2 v){
      const vec4 C=vec4(0.211324865405187,0.366025403784439,
                       -0.577350269189626,0.024390243902439);
      vec2 i=floor(v+dot(v,C.yy));
      vec2 x0=v-i+dot(i,C.xx);
      vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
      vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1;
      i=mod289(i);
      vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
      vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
      m=m*m; m=m*m;
      vec3 x=2.0*fract(p*C.www)-1.0;
      vec3 h=abs(x)-0.5;
      vec3 ox=floor(x+0.5);
      vec3 a0=x-ox;
      m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
      vec3 g;
      g.x=a0.x*x0.x+h.x*x0.y;
      g.yz=a0.yz*x12.xz+h.yz*x12.yw;
      return 130.0*dot(m,g);
    }

    void main(){
      vec2 uv = gl_FragCoord.xy;
      vec2 d = uv - u_moonCenter;
      float dist = length(d);

      if(dist > u_moonRadius + 2.0) discard;

      // Нормализованные координаты внутри луны
      vec2 mUV = d / u_moonRadius;

      // Кратеры — несколько октав noise
      float n1 = snoise(mUV * 3.0);
      float n2 = snoise(mUV * 6.0 + 10.0);
      float n3 = snoise(mUV * 12.0 + 20.0);
      float n4 = snoise(mUV * 24.0 + 30.0);
      float craters = n1*0.5 + n2*0.25 + n3*0.125 + n4*0.0625;

      // Моря (тёмные большие пятна)
      float maria = snoise(mUV * 1.8 + 5.0);

      // Базовые цвета
      vec3 highland = vec3(0.82, 0.84, 0.88);
      vec3 lowland  = vec3(0.55, 0.58, 0.64);
      vec3 craterD  = vec3(0.45, 0.48, 0.54);

      vec3 col = mix(highland, lowland, smoothstep(-0.1, 0.3, maria));
      col = mix(col, craterD, smoothstep(0.15, 0.5, craters) * 0.55);

      // Освещение (свет слева-сверху)
      vec3 lightDir = normalize(vec3(-0.6, 0.5, 0.8));
      vec3 normal = vec3(mUV, sqrt(max(0.0, 1.0 - dot(mUV,mUV))));
      float diff = max(dot(normal, lightDir), 0.0);
      float ambient = 0.25;
      col *= (ambient + diff * 0.85);

      // Свечение по краям (атмосфера)
      float edge = 1.0 - smoothstep(0.85, 1.0, dist / u_moonRadius);
      col += vec3(0.15, 0.18, 0.25) * edge * 0.5;

      // Мягкий край луны
      float alpha = 1.0 - smoothstep(u_moonRadius - 1.5, u_moonRadius + 1.5, dist);

      gl_FragColor = vec4(col, alpha);
    }
  `;

  let moonProg, moonPosBuf;
  let uMoonCenter, uMoonRadius, uMoonTime, uMoonRes;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }

  function initMoon() {
    if (!gl) return;
    const vs = compileShader(gl.VERTEX_SHADER, moonVertSrc);
    const fs = compileShader(gl.FRAGMENT_SHADER, moonFragSrc);
    moonProg = gl.createProgram();
    gl.attachShader(moonProg, vs);
    gl.attachShader(moonProg, fs);
    gl.linkProgram(moonProg);

    moonPosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, moonPosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(moonProg, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    uMoonCenter = gl.getUniformLocation(moonProg, 'u_moonCenter');
    uMoonRadius = gl.getUniformLocation(moonProg, 'u_moonRadius');
    uMoonTime = gl.getUniformLocation(moonProg, 'u_time');
    uMoonRes = gl.getUniformLocation(moonProg, 'u_resolution');
  }

  function drawMoon() {
    if (!gl || !moonProg) return;
    gl.viewport(0, 0, moonCanvas.width, moonCanvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    gl.useProgram(moonProg);

    // Луна в верхней части, но выше логотипа
    const moonX = W * 0.5;
    const moonY = H * 0.28;
    const moonR = Math.min(W, H) * 0.14;

    gl.uniform2f(uMoonCenter, moonX * DPR, moonY * DPR);
    gl.uniform1f(uMoonRadius, moonR * DPR);
    gl.uniform1f(uMoonTime, time * 0.001);
    gl.uniform2f(uMoonRes, W * DPR, H * DPR);

    gl.bindBuffer(gl.ARRAY_BUFFER, moonPosBuf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ========== 2D: Небо, звёзды, деревья, светлячки ==========

  function rand(a, b) { return a + Math.random() * (b - a); }

  // Порывистый ветер — сумма синусов с разными частотами
  function gustWind(t, phase) {
    return Math.sin(t * 0.0008 + phase) * 0.6
         + Math.sin(t * 0.0021 + phase * 1.7) * 0.3
         + Math.sin(t * 0.0053 + phase * 2.3) * 0.1;
  }

  function buildScene() {
    // Звёзды
    stars.length = 0;
    for (let i = 0, n = Math.floor(W / 7); i < n; i++) {
      stars.push({
        x: rand(0, W), y: rand(0, H * 0.65),
        r: rand(0.4, 1.4),
        base: rand(0.3, 0.9),
        speed: rand(0.001, 0.003),
        phase: rand(0, Math.PI * 2)
      });
    }

    // Светлячки
    fireflies.length = 0;
    for (let i = 0, n = Math.floor(W / 55); i < n; i++) {
      fireflies.push({
        x: rand(0, W), y: rand(H * 0.6, H),
        r: rand(1.5, 2.5),
        vx: rand(-0.12, 0.12), vy: rand(-0.08, 0.08),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.01, 0.025)
      });
    }

    // Деревья — 3 слоя, каждое со своей фазой/амплитудой
    trees.length = 0;
    for (let layer = 0; layer < TREE_LAYERS; layer++) {
      const baseY = H * (0.68 + layer * 0.11);
      const spacing = 55 - layer * 10;
      const count = Math.floor(W / spacing) + 2;
      for (let i = 0; i < count; i++) {
        const x = i * spacing + rand(-15, 15);
        const h = rand(90, 150) - layer * 20;
        const w = rand(35, 55) - layer * 6;
        trees.push({
          x, y: baseY + rand(-15, 15),
          w, h, layer,
          windPhase: rand(0, Math.PI * 2),
          windAmp: rand(0.025, 0.07) * (layer + 1) * 0.6,
          alpha: 0.35 + layer * 0.28,
          hue: 200 + layer * 8,
          sat: 15 + layer * 5,
          light: 6 + layer * 2
        });
      }
    }
    trees.sort((a, b) => a.layer - b.layer);
  }

  function drawTree(t) {
    // Порыв ветра для этого дерева
    const wind = gustWind(time, t.windPhase) * t.windAmp * t.h;
    const cx = t.x + t.w / 2;
    const baseY = t.y;

    ctx.save();
    ctx.globalAlpha = t.alpha;

    // Ствол (чуть качается у основания)
    const trunkSway = wind * 0.15;
    ctx.fillStyle = `hsl(${t.hue}, ${t.sat}%, ${t.light}%)`;
    ctx.fillRect(cx - t.w * 0.04 + trunkSway, baseY - t.h * 0.18, t.w * 0.08, t.h * 0.18);

    // Крона — 3 яруса, верхний качается сильнее
    for (let i = 0; i < 3; i++) {
      const layerH = t.h * (0.48 - i * 0.1);
      const layerW = t.w * (1.1 - i * 0.22);
      const layerTop = baseY - t.h + t.h * (i * 0.26);
      // Верхушка качается больше
      const sway = wind * (0.3 + i * 0.35);

      const shade = t.light + 2 + i * 1.5;
      ctx.fillStyle = `hsl(${t.hue}, ${t.sat}%, ${shade}%)`;
      ctx.beginPath();
      ctx.moveTo(cx + sway, layerTop);
      ctx.lineTo(cx + layerW / 2 + sway * 0.6, layerTop + layerH);
      ctx.lineTo(cx - layerW / 2 + sway * 0.6, layerTop + layerH);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawBg() {
    ctx.clearRect(0, 0, W, H);

    // Небо
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#03030a');
    sky.addColorStop(0.5, '#06060f');
    sky.addColorStop(1, '#090914');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Звёзды
    for (const s of stars) {
      const tw = s.base + Math.sin(time * s.speed + s.phase) * 0.3;
      ctx.globalAlpha = Math.max(0.1, tw);
      ctx.fillStyle = '#cdd6ea';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Туман между слоями
    const fog = ctx.createLinearGradient(0, H * 0.62, 0, H * 0.88);
    fog.addColorStop(0, 'rgba(40,50,80,0)');
    fog.addColorStop(0.5, 'rgba(40,50,80,0.09)');
    fog.addColorStop(1, 'rgba(40,50,80,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, H * 0.62, W, H * 0.26);

    // Деревья
    for (const t of trees) drawTree(t);

    // Светлячки
    for (const f of fireflies) {
      f.x += f.vx; f.y += f.vy;
      if (f.x < -10) f.x = W + 10;
      if (f.x > W + 10) f.x = -10;
      if (f.y < H * 0.55) f.vy = Math.abs(f.vy);
      if (f.y > H + 10) f.vy = -Math.abs(f.vy);

      const glow = 0.4 + Math.sin(time * f.speed + f.phase) * 0.4;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 8);
      g.addColorStop(0, `rgba(255,200,100,${Math.max(0, glow)})`);
      g.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Виньетка для читаемости
    const vig = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, H * 0.95);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  // ========== Resize ==========
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    moonCanvas.width = W * DPR;
    moonCanvas.height = H * DPR;
    moonCanvas.style.width = W + 'px';
    moonCanvas.style.height = H + 'px';

    bgCanvas.width = W * DPR;
    bgCanvas.height = H * DPR;
    bgCanvas.style.width = W + 'px';
    bgCanvas.style.height = H + 'px';

    buildScene();
  }

  // ========== Loop ==========
  function loop() {
    time += 16;
    drawMoon();
    drawBg();
    requestAnimationFrame(loop);
  }

  // ========== Init ==========
  window.addEventListener('resize', resize);
  resize();
  initMoon();
  loop();

  // ========== Reveal при скролле ==========
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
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

  // ========== Wishlist ==========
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

  // ========== Модалка ==========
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