/* ============================================================
   GHOSTLOGIC • fx.js
   Три слоя: WebGL-луна → Canvas-лес со снегом → Canvas-снег/огоньки
   ============================================================ */

(function () {
  'use strict';

  const moonCanvas = document.getElementById('moon-canvas');
  const forestCanvas = document.getElementById('forest-canvas');
  const snowCanvas = document.getElementById('snow-canvas');

  const gl = moonCanvas.getContext('webgl') || moonCanvas.getContext('experimental-webgl');
  const fctx = forestCanvas.getContext('2d');
  const sctx = snowCanvas.getContext('2d');

  let W = 0, H = 0, DPR = 1;
  let time = 0;

  const snowflakes = [];
  const fireflies = [];
  const trees = [];

  // ========== WebGL: Луна ==========
  const moonVertSrc = `
    attribute vec2 a_position;
    void main() { gl_Position = vec4(a_position, 0.0, 1.0); }
  `;

  const moonFragSrc = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform vec2 u_moonCenter;
    uniform float u_moonRadius;
    uniform float u_time;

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

      if(dist > u_moonRadius * 2.5) discard;

      // Свечение вокруг луны (атмосфера)
      float glow = 1.0 - smoothstep(u_moonRadius * 0.9, u_moonRadius * 2.5, dist);
      vec3 glowCol = vec3(0.75, 0.82, 0.95) * glow * 0.35;

      vec2 mUV = d / u_moonRadius;
      float inside = 1.0 - smoothstep(0.98, 1.02, dist / u_moonRadius);

      // Кратеры
      float n1 = snoise(mUV * 3.0);
      float n2 = snoise(mUV * 6.0 + 10.0);
      float n3 = snoise(mUV * 12.0 + 20.0);
      float n4 = snoise(mUV * 24.0 + 30.0);
      float craters = n1*0.5 + n2*0.25 + n3*0.125 + n4*0.0625;

      float maria = snoise(mUV * 1.8 + 5.0);

      vec3 highland = vec3(0.88, 0.90, 0.95);
      vec3 lowland  = vec3(0.60, 0.64, 0.72);
      vec3 craterD  = vec3(0.48, 0.52, 0.60);

      vec3 col = mix(highland, lowland, smoothstep(-0.1, 0.3, maria));
      col = mix(col, craterD, smoothstep(0.15, 0.5, craters) * 0.6);

      // Освещение (свет слева-сверху)
      vec3 lightDir = normalize(vec3(-0.6, 0.5, 0.8));
      vec3 normal = vec3(mUV, sqrt(max(0.0, 1.0 - dot(mUV,mUV))));
      float diff = max(dot(normal, lightDir), 0.0);
      col *= (0.3 + diff * 0.85);

      // Мягкий край
      col = mix(col, glowCol, 1.0 - inside);
      float alpha = max(glow * 0.6, inside);

      gl_FragColor = vec4(col + glowCol, alpha);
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

    // Луна по центру верхней трети — БОЛЬШАЯ
    const moonX = W * 0.5;
    const moonY = H * 0.22;
    const moonR = Math.min(W, H) * 0.18;

    gl.uniform2f(uMoonCenter, moonX * DPR, moonY * DPR);
    gl.uniform1f(uMoonRadius, moonR * DPR);
    gl.uniform1f(uMoonTime, time * 0.001);
    gl.uniform2f(uMoonRes, W * DPR, H * DPR);

    gl.bindBuffer(gl.ARRAY_BUFFER, moonPosBuf);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // ========== 2D: Лес ==========

  function rand(a, b) { return a + Math.random() * (b - a); }

  function gustWind(t, phase) {
    return Math.sin(t * 0.0007 + phase) * 0.6
         + Math.sin(t * 0.0019 + phase * 1.7) * 0.3
         + Math.sin(t * 0.0047 + phase * 2.3) * 0.1;
  }

  function buildScene() {
    // Огоньки между деревьями
    fireflies.length = 0;
    for (let i = 0, n = Math.floor(W / 45); i < n; i++) {
      fireflies.push({
        x: rand(0, W), y: rand(H * 0.55, H * 0.95),
        r: rand(1.5, 3),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.008, 0.02),
        drift: rand(-0.15, 0.15)
      });
    }

    // Деревья — 4 слоя для глубины
    trees.length = 0;
    const LAYERS = 4;
    for (let layer = 0; layer < LAYERS; layer++) {
      const baseY = H * (0.55 + layer * 0.12);
      const spacing = 70 - layer * 12;
      const count = Math.floor(W / spacing) + 3;
      for (let i = 0; i < count; i++) {
        const x = i * spacing + rand(-20, 20) + (layer % 2 ? spacing * 0.5 : 0);
        const h = rand(140, 260) - layer * 25;
        const w = rand(50, 90) - layer * 8;
        const lean = rand(-0.06, 0.06);
        const hue = 200 + layer * 6 + rand(-8, 8);
        const sat = 18 + layer * 4 + rand(-5, 5);
        const light = 5 + layer * 2 + rand(-2, 2);

        trees.push({
          x, y: baseY + rand(-10, 10),
          w, h, layer, lean,
          windPhase: rand(0, Math.PI * 2),
          windAmp: rand(0.02, 0.055) * (layer + 1) * 0.5,
          alpha: 0.45 + layer * 0.15,
          hue, sat, light,
          snowAmount: rand(0.6, 1.0) // сколько снега на ветках
        });
      }
    }
    trees.sort((a, b) => a.layer - b.layer);

    // Снежинки
    snowflakes.length = 0;
    const snowCount = Math.floor(W * H / 2500);
    for (let i = 0; i < snowCount; i++) {
      snowflakes.push({
        x: rand(0, W),
        y: rand(-H, H),
        r: rand(0.8, 2.5),
        vx: rand(-0.3, 0.3),
        vy: rand(0.5, 1.8),
        wobble: rand(0, Math.PI * 2),
        wobbleSpeed: rand(0.01, 0.03)
      });
    }
  }

  function drawTree(t) {
    const wind = gustWind(time, t.windPhase) * t.windAmp * t.h;
    const cx = t.x + t.w / 2;
    const baseY = t.y;

    fctx.save();
    fctx.globalAlpha = t.alpha;

    // Ствол
    const trunkSway = wind * 0.1;
    fctx.fillStyle = `hsl(${t.hue - 10}, ${t.sat - 5}%, ${t.light + 2}%)`;
    fctx.fillRect(cx - t.w * 0.05 + trunkSway * 0.3, baseY - t.h * 0.15, t.w * 0.1, t.h * 0.15);

    // Крона — 5 ярусов веток (более детально)
    const tiers = 5;
    for (let i = 0; i < tiers; i++) {
      const tierH = t.h * (0.22 - i * 0.015);
      const tierW = t.w * (1.3 - i * 0.18);
      const tierTop = baseY - t.h * 0.95 + t.h * (i * 0.18);
      const sway = wind * (0.2 + i * 0.2);
      const lean = t.lean * (1 + i * 0.25);

      const shade = t.light + 1 + i * 1.2;
      fctx.fillStyle = `hsl(${t.hue}, ${t.sat}%, ${shade}%)`;

      // Треугольник яруса
      fctx.beginPath();
      fctx.moveTo(cx + lean * t.h + sway, tierTop);
      fctx.lineTo(cx + tierW / 2 + lean * t.h * 0.5 + sway * 0.6, tierTop + tierH);
      fctx.lineTo(cx - tierW / 2 + lean * t.h * 0.5 + sway * 0.6, tierTop + tierH);
      fctx.closePath();
      fctx.fill();

      // Снег на верхней кромке яруса
      if (t.snowAmount > 0.3) {
        fctx.fillStyle = `rgba(220, 230, 245, ${0.5 * t.snowAmount * (1 - i / tiers)})`;
        fctx.beginPath();
        fctx.moveTo(cx + lean * t.h + sway - tierW * 0.3, tierTop + tierH * 0.15);
        fctx.quadraticCurveTo(cx + lean * t.h + sway, tierTop - tierH * 0.05, cx + lean * t.h + sway + tierW * 0.3, tierTop + tierH * 0.15);
        fctx.quadraticCurveTo(cx + lean * t.h + sway, tierTop + tierH * 0.1, cx + lean * t.h + sway - tierW * 0.3, tierTop + tierH * 0.15);
        fctx.fill();
      }
    }

    fctx.restore();
  }

  function drawForest() {
    fctx.clearRect(0, 0, W, H);

    // Небо — холодный синий градиент
    const sky = fctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a0e1a');
    sky.addColorStop(0.3, '#0d1220');
    sky.addColorStop(0.6, '#101828');
    sky.addColorStop(1, '#0a0f18');
    fctx.fillStyle = sky;
    fctx.fillRect(0, 0, W, H);

    // Туман между слоями
    for (let layer = 0; layer < 3; layer++) {
      const fogY = H * (0.6 + layer * 0.12);
      const fog = fctx.createLinearGradient(0, fogY - 30, 0, fogY + 50);
      fog.addColorStop(0, 'rgba(80,100,140,0)');
      fog.addColorStop(0.5, `rgba(80,100,140,${0.06 - layer * 0.015})`);
      fog.addColorStop(1, 'rgba(80,100,140,0)');
      fctx.fillStyle = fog;
      fctx.fillRect(0, fogY - 30, W, 80);
    }

    // Деревья
    for (const t of trees) drawTree(t);

    // Огоньки
    for (const f of fireflies) {
      f.x += f.drift + Math.sin(time * 0.001 + f.phase) * 0.1;
      const glow = 0.35 + Math.sin(time * f.speed + f.phase) * 0.35;
      const g = fctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 10);
      g.addColorStop(0, `rgba(255,210,120,${Math.max(0, glow)})`);
      g.addColorStop(0.3, `rgba(255,180,80,${Math.max(0, glow * 0.4)})`);
      g.addColorStop(1, 'rgba(255,180,80,0)');
      fctx.fillStyle = g;
      fctx.beginPath();
      fctx.arc(f.x, f.y, f.r * 10, 0, Math.PI * 2);
      fctx.fill();
    }

    // Виньетка
    const vig = fctx.createRadialGradient(W / 2, H * 0.5, H * 0.3, W / 2, H * 0.5, H * 0.9);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.55)');
    fctx.fillStyle = vig;
    fctx.fillRect(0, 0, W, H);
  }

  // ========== 2D: Снег ==========
  function drawSnow() {
    sctx.clearRect(0, 0, W, H);

    for (const s of snowflakes) {
      s.wobble += s.wobbleSpeed;
      s.x += s.vx + Math.sin(s.wobble) * 0.3;
      s.y += s.vy;

      if (s.y > H + 5) { s.y = -5; s.x = rand(0, W); }
      if (s.x < -5) s.x = W + 5;
      if (s.x > W + 5) s.x = -5;

      sctx.globalAlpha = 0.5 + s.r * 0.2;
      sctx.fillStyle = '#e8eef5';
      sctx.beginPath();
      sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      sctx.fill();
    }
    sctx.globalAlpha = 1;
  }

  // ========== Resize ==========
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;

    [moonCanvas, forestCanvas, snowCanvas].forEach(c => {
      c.width = W * DPR;
      c.height = H * DPR;
      c.style.width = W + 'px';
      c.style.height = H + 'px';
    });

    buildScene();
  }

  // ========== Loop ==========
  function loop() {
    time += 16;
    drawMoon();
    drawForest();
    drawSnow();
    requestAnimationFrame(loop);
  }

  // ========== Init ==========
  window.addEventListener('resize', resize);
  resize();
  initMoon();
  loop();

  // Reveal
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('visible'));
  }

  // Wishlist
  const wishBtn = document.querySelector('.btn-wish');
  if (wishBtn) {
    const KEY = 'ghostlogic_wishlist';
    const saved = parseInt(localStorage.getItem(KEY) || '0', 10);
    if (saved > 0) { wishBtn.textContent = `В желаемом ✓ (${saved})`; wishBtn.classList.add('is-wished'); }
    wishBtn.addEventListener('click', () => {
      const n = (parseInt(localStorage.getItem(KEY) || '0', 10) || 0) + 1;
      localStorage.setItem(KEY, String(n));
      wishBtn.textContent = `В желаемом ✓ (${n})`;
      wishBtn.classList.add('is-wished');
    });
  }

  // Модалка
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