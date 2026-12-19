(function(){
  if (!window.scene || !window.THREE || !window.camera) return;
  var oldCvs = document.getElementById('energy-line');
  if (oldCvs) oldCvs.style.opacity = '0';

  var c = document.createElement('canvas'); c.width = c.height = 64;
  var g = c.getContext('2d'), gr = g.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.32, 'rgba(215,238,255,0.72)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0,0,64,64);
  var pTex = new THREE.CanvasTexture(c); pTex.needsUpdate = true;

  var rodGroup = new THREE.Group();
  window.camera.add(rodGroup); if (!rodGroup.parent) window.scene.add(rodGroup);
  function fitRodToScreen(){
    var asp = (window.innerWidth || 360) / Math.max(1, window.innerHeight || 800);
    var fovRad = (window.camera.fov || 50) * Math.PI / 180;
    var visH = 2.0 * 3.55 * Math.tan(fovRad * 0.5);
    var visW = visH * asp;
    var s = Math.min(1.0, (visW * 0.38) / 2.15);
    rodGroup.scale.set(s, s, s);
    rodGroup.position.set(0, -visH * 0.415, -3.55);
  }
  fitRodToScreen();
  window.addEventListener('resize', fitRodToScreen);
  setTimeout(fitRodToScreen, 250);

  var halfLen = 2.15;

  /* 1. Чёрная дыра класса Гаргантюа: наклонный диск аккреции, гравитационная арка линзирования и релятивистские джеты при агрессии */
  var miniGroup = new THREE.Group();
  rodGroup.add(miniGroup);

  var lensShader = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uAgg: { value: 0 }, uSpk: { value: 0 } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'varying vec2 vUv; uniform float uT; uniform float uAgg; uniform float uSpk;',
      'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
      'float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }',
      'void main(){',
      '  float r = length(vUv);',
      '  if (r > 1.0) discard;',
      '  float a = atan(vUv.y, vUv.x);',
      '  /* Чёрная тень горизонта событий */',
      '  if (r < 0.24) discard;',
      '  /* Острое фотонное кольцо на границе тени */',
      '  float photon = exp(-pow((r - 0.255) * 32.0, 2.0)) * 1.45;',
      '  /* Гравитационная арка линзирования (свет диска, загнутый над и под чёрной дырой как в Интерстелларе) */',
      '  vec2 warpUv = vec2(vUv.x * 1.15, (vUv.y - sign(vUv.y) * 0.04) * 1.65);',
      '  float wr = length(warpUv);',
      '  float haloArc = exp(-pow((wr - 0.36) * 14.0, 2.0)) * smoothstep(0.04, 0.28, abs(vUv.y)) * (0.65 + 0.35 * noise(vec2(a * 5.0 + uT * 2.2, wr * 18.0)));',
      '  /* Горизонтальный спиральный вихрь аккреционного диска */',
      '  vec2 diskUv = vec2(vUv.x * 0.85, vUv.y * 3.6);',
      '  float dr = length(diskUv);',
      '  float da = atan(diskUv.y, diskUv.x);',
      '  float turb = noise(vec2(da * 4.0 + dr * 12.0 - uT * 3.5, dr * 22.0 + uT * 1.8));',
      '  float disk = exp(-pow((dr - 0.42) * 5.5, 2.0)) * smoothstep(0.22, 0.32, r) * (0.55 + 0.75 * turb);',
      '  /* Полярные релятивистские джеты и ударная волна при агрессии */',
      '  float jet = exp(-abs(vUv.x) * 28.0) * exp(-abs(vUv.y) * 2.2) * (0.25 + uAgg * 1.35 + uSpk * 0.4);',
      '  float wave = exp(-pow((r - fract(uT * 0.45) * 0.88) * 24.0, 2.0)) * (1.0 - fract(uT * 0.45)) * uAgg * 1.1;',
      '  vec3 cCalm = mix(vec3(0.75, 0.86, 0.98), vec3(1.0, 0.84, 0.58), smoothstep(0.55, 0.25, r));',
      '  vec3 cAgg  = mix(vec3(0.88, 0.03, 0.10), vec3(1.0, 0.45, 0.35), photon);',
      '  vec3 col = mix(cCalm, cAgg, uAgg) * (photon + haloArc * 0.85 + disk * 1.15 + jet + wave);',
      '  float al = clamp(photon + haloArc + disk + jet + wave, 0.0, 1.0);',
      '  gl_FragColor = vec4(col, al);',
      '}'
    ].join('\n')
  });
  var bhQuad = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.56), lensShader);
  bhQuad.position.z = 0.025;
  miniGroup.add(bhQuad);

  var eventHorizon = new THREE.Mesh(new THREE.SphereGeometry(0.068, 32, 32), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  eventHorizon.position.z = 0.03;
  miniGroup.add(eventHorizon);

  var bhDebrisCnt = 460, bhPos = new Float32Array(bhDebrisCnt * 3), bhMeta = new Float32Array(bhDebrisCnt * 3);
  for (var b = 0; b < bhDebrisCnt; b++){
    var br = 0.08 + Math.pow(Math.random(), 1.2) * 0.16;
    var ba = Math.random() * Math.PI * 2;
    var bs = (1.1 + Math.random() * 1.4);
    bhMeta[b*3] = br; bhMeta[b*3+1] = ba; bhMeta[b*3+2] = bs;
  }
  var bhGeo = new THREE.BufferGeometry(); bhGeo.setAttribute('position', new THREE.BufferAttribute(bhPos, 3));
  var bhMat = new THREE.PointsMaterial({ map: pTex, color: 0xd8e6f5, size: 0.009, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
  miniGroup.add(new THREE.Points(bhGeo, bhMat));
  /* 2. Объёмная прозрачная труба-жезл из частиц с острыми сужающимися краями */
  var CNT = 14000, pos = new Float32Array(CNT * 3), col = new Float32Array(CNT * 3), meta = new Float32Array(CNT * 4);
  for (var i = 0; i < CNT; i++){
    var u = Math.random() * 2 - 1;
    /* Плавное острое схождение в иглу к краям (1 - |u|)^1.35 и разрыв под центральную мини-сферу */
    var tipTaper = Math.pow(Math.max(0.0, 1.0 - Math.abs(u)), 1.35);
    var shell = (i % 5 === 0) ? Math.pow(Math.random(), 0.5) * 0.85 : (0.94 + Math.random() * 0.06);
    var r = 0.148 * tipTaper * shell;
    var ang = Math.random() * Math.PI * 2;
    var spd = 2.2 + Math.random() * 1.3;

    meta[i*4] = u; meta[i*4+1] = r; meta[i*4+2] = ang; meta[i*4+3] = spd;

    var envBoost = 0.68 + 0.95 * tipTaper; var wallRim = (0.65 + 0.75 * Math.pow(Math.abs(Math.sin(ang)), 1.5)) * envBoost;
    var fadeCenter = Math.pow(Math.max(0.0, Math.min(1.0, (Math.abs(u) - 0.105) * 16.0)), 1.6);
    var isGold = (i % 7 === 0);
    col[i*3]   = (isGold ? 1.0 : 0.72) * wallRim * fadeCenter;
    col[i*3+1] = (isGold ? 0.80 : 0.86) * wallRim * fadeCenter;
    col[i*3+2] = (isGold ? 0.48 : 1.0) * wallRim * fadeCenter;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var mat = new THREE.PointsMaterial({ map: pTex, size: 0.021, vertexColors: true, transparent: true, opacity: 0.68, blending: THREE.AdditiveBlending, depthWrite: false });
  rodGroup.add(new THREE.Points(geo, mat));

  /* 3. Длинные шелковистые локоны-нити, вытекающие из краёв и впитывающиеся в центральную мини-сферу */
  var STRANDS = 14, SEGS = 100, strands = [];
  for (var s = 0; s < STRANDS; s++){
    var side = (s % 2 === 0) ? -1 : 1;
    var isGold = (s >= 9);
    var sPos = new Float32Array(SEGS * 3);
    var sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    var sMat = new THREE.LineBasicMaterial({
      color: isGold ? 0xffcf7a : 0xd8e2eb,
      transparent: true,
      opacity: isGold ? 0.38 : 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    var line = new THREE.Line(sGeo, sMat);
    rodGroup.add(line);
    strands.push({
      geo: sGeo, mat: sMat, side: side, isGold: isGold,
      ph: s * 0.95, speed: 1.55 + (s % 4) * 0.28,
      turns: 1.15 + (s % 3) * 0.28, // длинные плавные локоны вместо мелкой пилы
      amp: 0.152 + (s % 4) * 0.022
    });
  }

  /* 4. Две золотые спиральные галактики в ракурсе 3/4 на краях трубы (1 в 1 с референсом) */
  var flareC = document.createElement('canvas'); flareC.width = 128; flareC.height = 64;
  var fg = flareC.getContext('2d');
  var fgr = fg.createRadialGradient(64,32,0,64,32,30);
  fgr.addColorStop(0,'rgba(255,252,240,1)'); fgr.addColorStop(0.28,'rgba(255,205,120,0.85)'); fgr.addColorStop(0.7,'rgba(210,130,50,0.2)'); fgr.addColorStop(1,'rgba(0,0,0,0)');
  fg.fillStyle = fgr; fg.fillRect(0,0,128,64);
  var hGrad = fg.createLinearGradient(0,32,128,32);
  hGrad.addColorStop(0,'rgba(255,200,110,0)'); hGrad.addColorStop(0.5,'rgba(255,245,215,0.95)'); hGrad.addColorStop(1,'rgba(255,200,110,0)');
  fg.fillStyle = hGrad; fg.fillRect(0,30,128,4);
  var goldFlareTex = new THREE.CanvasTexture(flareC); goldFlareTex.needsUpdate = true;

  var capVortices = [-1, 1].map(function(side){
    var gHolder = new THREE.Group();
    gHolder.position.set(side * (halfLen + 0.04), 0, 0.04);
    /* Ракурс 3/4 как на референсе: раскрытый наклонённый овал лицом к зрителю */
    gHolder.rotation.set(0.26, side * 0.78, side * -0.34);
    rodGroup.add(gHolder);

    /* Ослепительное бело-золотое ядро + анаморфный луч */
    var coreSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: goldFlareTex, color: 0xffdf9e, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    coreSp.scale.set(0.46, 0.22, 1);
    gHolder.add(coreSp);

    /* Звёздная пыль спиральных рукавов (3200 частиц) */
    var vCnt = 3200, vPos = new Float32Array(vCnt * 3), vCol = new Float32Array(vCnt * 3), vMeta = new Float32Array(vCnt * 4);
    for (var j = 0; j < vCnt; j++){
      var arm = j % 3;
      var rNorm = Math.pow(Math.random(), 1.15);
      var r = 0.02 + rNorm * 0.27;
      var ang = arm * (Math.PI * 2 / 3) + rNorm * 4.8 + (Math.random() - 0.5) * 0.45;
      var spd = (2.1 - rNorm * 0.9) * (0.85 + Math.random() * 0.3);
      var zOff = (Math.random() - 0.5) * 0.025 * (1.0 - rNorm);
      vMeta[j*4] = r; vMeta[j*4+1] = ang; vMeta[j*4+2] = spd; vMeta[j*4+3] = zOff;

      var heat = Math.pow(1.0 - rNorm, 0.65);
      vCol[j*3]   = 1.0 * (0.55 + 0.45 * heat);
      vCol[j*3+1] = (0.58 + 0.36 * heat) * (0.5 + 0.5 * heat);
      vCol[j*3+2] = (0.22 + 0.65 * Math.pow(heat, 2.2)) * heat;
    }
    var vg = new THREE.BufferGeometry();
    vg.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
    vg.setAttribute('color', new THREE.BufferAttribute(vCol, 3));
    var vm = new THREE.PointsMaterial({ map: pTex, size: 0.015, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
    gHolder.add(new THREE.Points(vg, vm));

    /* Газовые золотые ленты-дуги в рукавах (как на фото) */
    var arcs = [];
    for (var aIdx = 0; aIdx < 6; aIdx++){
      var aSegs = 48, aPos = new Float32Array(aSegs * 3);
      var aGeo = new THREE.BufferGeometry(); aGeo.setAttribute('position', new THREE.BufferAttribute(aPos, 3));
      var aMat = new THREE.LineBasicMaterial({ color: aIdx % 2 === 0 ? 0xffcf7a : 0xd98a36, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false });
      gHolder.add(new THREE.Line(aGeo, aMat));
      arcs.push({ geo: aGeo, mat: aMat, rBase: 0.06 + aIdx * 0.036, aStart: aIdx * 1.05, spd: 1.4 - aIdx * 0.12 });
    }

    /* 4 яркие звёздные вспышки с горизонтальными бликами внутри рукавов */
    var knots = [0,1,2,3].map(function(kIdx){
      var ks = new THREE.Sprite(new THREE.SpriteMaterial({ map: goldFlareTex, color: 0xffe6b3, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      ks.scale.set(0.18, 0.08, 1);
      gHolder.add(ks);
      return { sp: ks, r: 0.08 + kIdx * 0.045, ang: kIdx * 1.65, spd: 1.5 - kIdx * 0.15 };
    });

    return { holder: gHolder, geo: vg, mat: vm, meta: vMeta, cnt: vCnt, side: side, arcs: arcs, knots: knots, core: coreSp };
  });
  var prevT = performance.now() * 0.001;
  function animRod(){
    requestAnimationFrame(animRod);
    var t = performance.now() * 0.001, dt = Math.min(t - prevT, 0.05); prevT = t;

    var loreOpen = document.getElementById('lore-card'); rodGroup.visible = !window._isWarping && !(loreOpen && loreOpen.style.display === 'flex'); var dot = document.getElementById('dot');
    var agg = (dot && dot.className === 'busy') ? 1.0 : 0.0;
    var spk = (dot && dot.className === 'answer') ? 1.0 : 0.0;
    var radMult = 1.0 + spk * 0.42 + agg * 0.72;
    var spinMult = 1.0 + spk * 1.2 + agg * 3.6;

    /* Чёрная дыра в центре: вращение аккреции, разрыв пространства и поглощение света */
    window._bhSpin = (window._bhSpin || 0) + dt * (1.0 + spk * 1.4 + agg * 4.8); lensShader.uniforms.uT.value = window._bhSpin;
    lensShader.uniforms.uAgg.value = agg; lensShader.uniforms.uSpk.value = spk;
    var bhScale = 1.52;
    miniGroup.scale.set(bhScale, bhScale, 1);

    var bha = bhGeo.attributes.position.array;
    for (var b = 0; b < bhDebrisCnt; b++){
      bhMeta[b*3+1] += dt * bhMeta[b*3+2] * spinMult;
      bha[b*3]   = Math.cos(bhMeta[b*3+1]) * bhMeta[b*3];
      bha[b*3+1] = Math.sin(bhMeta[b*3+1]) * bhMeta[b*3] * 0.42;
      bha[b*3+2] = 0.015;
    }
    bhGeo.attributes.position.needsUpdate = true;
    bhMat.color.setHex(agg > 0.2 ? 0xc80818 : 0xb8cde4);
    /* Частицы стенки трубы */
    var arr = geo.attributes.position.array;
    for (var i = 0; i < CNT; i++){
      var u = meta[i*4], r = meta[i*4+1] * radMult;
      var a = meta[i*4+2] + dt * meta[i*4+3] * spinMult;
      meta[i*4+2] = a;
      arr[i*3] = u * halfLen; arr[i*3+1] = Math.sin(a) * r; arr[i*3+2] = Math.cos(a) * r;
    }
    geo.attributes.position.needsUpdate = true;
    mat.color.setRGB(1.0, 1.0, 1.0);

    /* Локоны-нити: вытекают с острых краёв, плавно огибают трубу и впитываются прямо в мини-сферу в центре */
    strands.forEach(function(st){
      var pa = st.geo.attributes.position.array;
      for (var k = 0; k < SEGS; k++){
        var p = k / (SEGS - 1); // 0 у острого края -> 1 внутри оболочки мини-сферы
        var uPos = st.side * (0.96 * (1.0 - p) + 0.042 * p);
        var tipStart = Math.pow(p, 0.55); // плавный выход из острой иглы края
        var absorbEnd = Math.pow(Math.max(0.0, 1.0 - Math.pow(p, 4.2)), 0.85); // втягивание в радиус мини-сферы (0.12)
        var r = (0.01 + st.amp * tipStart * absorbEnd) * radMult;
        var theta = p * Math.PI * 2 * st.turns - t * st.speed * spinMult + st.ph;

        pa[k*3] = uPos * halfLen;
        pa[k*3+1] = Math.sin(theta) * r;
        pa[k*3+2] = Math.cos(theta) * r;
      }
      st.geo.attributes.position.needsUpdate = true;
      st.mat.color.setHex(agg > 0.2 ? (st.isGold ? 0xff2a3c : 0xb80614) : (st.isGold ? 0xffcf7a : 0xd8e2eb));
      st.mat.opacity = (st.isGold ? 0.40 : 0.38) * (1.0 + spk * 0.45);
    });
    capVortices.forEach(function(cv){
      var va = cv.geo.attributes.position.array;
      var pulse = 1.0;
      for (var j = 0; j < cv.cnt; j++){
        var r = cv.meta[j*4] * pulse;
        var a = cv.meta[j*4+1] - dt * cv.meta[j*4+2] * spinMult * cv.side;
        cv.meta[j*4+1] = a;
        va[j*3]   = Math.cos(a) * r;
        va[j*3+1] = Math.sin(a) * r;
        va[j*3+2] = cv.meta[j*4+3];
      }
      cv.geo.attributes.position.needsUpdate = true;

      cv.arcs.forEach(function(arc){
        arc.aStart -= dt * arc.spd * spinMult * cv.side;
        var ap = arc.geo.attributes.position.array;
        for (var k = 0; k < 48; k++){
          var f = k / 47;
          var ang = arc.aStart + f * 2.4;
          var rad = (arc.rBase + f * 0.045) * pulse;
          ap[k*3] = Math.cos(ang) * rad;
          ap[k*3+1] = Math.sin(ang) * rad;
          ap[k*3+2] = 0;
        }
        arc.geo.attributes.position.needsUpdate = true;
        arc.mat.color.setHex(0xffcf7a);
      });

      cv.knots.forEach(function(kn){
        kn.ang -= dt * kn.spd * spinMult * cv.side;
        kn.sp.position.set(Math.cos(kn.ang) * kn.r * pulse, Math.sin(kn.ang) * kn.r * pulse, 0.005);
      });

      cv.mat.color.setRGB(1.0, 1.0, 1.0);
      cv.core.material.color.setHex(0xffdf9e);
    });
  }
  animRod();

})();















