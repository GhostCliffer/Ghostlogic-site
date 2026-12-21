(function(){
  if (window._hyperUniverseV2) return; window._hyperUniverseV2 = true;
  if (!window.scene || !window.camera) return;

  var lookYaw = 0, lookPitch = 0, curYaw = 0, curPitch = 0;
  var uniGroup = new THREE.Group();
  window.scene.add(uniGroup);

  var bz = 4.5;
  var camT = new THREE.Vector3(0, 0, bz), camC = new THREE.Vector3(0, 0, bz);
  var drag = false, mx = 0, my = 0, coreVis = true, sCore = [], sCam = [];
  var bodies = [], lockedBody = null, orbYaw = 0.4, orbPitch = 0.18, orbDist = 18.0;

  var tl = document.getElementById('top-left');
  var oldNav = document.getElementById('real-nav-hud'); if (oldNav) oldNav.remove();
  var nav = document.createElement('div');
  nav.id = 'real-nav-hud';
  nav.style.cssText = 'display:inline-flex;align-items:center;gap:4px;margin-left:6px;padding:2px 6px;border:1px solid rgba(135,195,255,0.35);background:rgba(8,15,28,0.86);font-size:8px;letter-spacing:0.8px;color:#d6ecff;pointer-events:auto;';
  var locLbl = document.createElement('span'); locLbl.textContent = 'СОЛНЕЧНАЯ СИСТЕМА • 1.0 А.Е.';
  var btnCore = document.createElement('button'); btnCore.textContent = 'СКРЫТЬ HUD';
  btnCore.style.cssText = 'pointer-events:auto;background:rgba(255,212,121,0.2);border:1px solid rgba(255,212,121,0.55);color:#fff;font-family:inherit;font-size:9px;padding:2px 6px;cursor:pointer;';
  nav.appendChild(locLbl); nav.appendChild(btnCore);

  [{ id:'core', label:'ЯДРО' }, { id:'earth', label:'ЗЕМЛЯ' }, { id:'moon', label:'ЛУНА' }, { id:'mars', label:'МАРС' }, { id:'saturn', label:'САТУРН' }, { id:'sun', label:'СОЛНЦЕ' }, { id:'galaxy', label:'МЛЕЧНЫЙ ПУТЬ' }, { id:'TON618', label:'TON 618' }, { id:'QUASAR', label:'3C 273' }, { id:'RIGEL', label:'РИГЕЛЬ' }, { id:'ATTRACTOR', label:'OJ 287' }].forEach(function(nt){
    var b = document.createElement('button');
    b.textContent = nt.label;
    b.style.cssText = 'pointer-events:auto;background:rgba(65,130,210,0.22);border:1px solid rgba(140,195,255,0.4);color:#dff0ff;font-family:inherit;font-size:8px;padding:2px 4px;cursor:pointer;';
    b.onclick = function(e){ if(e) e.stopPropagation(); window.flyToTarget(nt.id); };
    nav.appendChild(b);
  });
  if (tl) tl.appendChild(nav);
  var ctrlHint = document.createElement('div');
  ctrlHint.style.cssText = 'position:fixed;bottom:14px;left:16px;pointer-events:none;z-index:15;padding:6px 12px;border:1px solid rgba(135,195,255,0.28);background:rgba(6,12,24,0.75);backdrop-filter:blur(4px);font-size:9px;letter-spacing:1.3px;color:#9bc4eb;line-height:1.6;display:none;';
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  ctrlHint.innerHTML = isTouch
    ? 'ЛЕВАЯ ЗОНА — СТИК ПОЛЁТА • ПРАВАЯ ЗОНА — ОБЗОР / ОРБИТА<br>ДВА ПАЛЬЦА — ПРИБЛИЖЕНИЕ • ДВОЙНОЙ ТАП — ДОМОЙ'
    : 'W / S — ВПЕРЁД / НАЗАД • A / D — ПОВОРОТ ВЛЕВО / ВПРАВО • E / Q — ВВЕРХ / ВНИЗ<br>SHIFT — УСКОРЕНИЕ • СКРОЛЛ — ШАГ • 2xЛКМ — ДОМОЙ • H / TAB — HUD';
  document.body.appendChild(ctrlHint);
  var loreBanner = document.createElement('div');
  loreBanner.style.cssText = 'position:fixed;top:44px;left:50%;transform:translateX(-50%);max-width:740px;width:90vw;pointer-events:none;z-index:25;padding:10px 18px;border:1px solid rgba(135,205,255,0.42);background:linear-gradient(180deg,rgba(8,16,32,0.88),rgba(4,9,18,0.82));backdrop-filter:blur(8px);clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);opacity:0;transition:opacity 0.5s ease;';
  var loreHead = document.createElement('div');
  loreHead.style.cssText = 'font-size:11px;font-weight:700;letter-spacing:2.4px;color:#ffd98e;margin-bottom:4px;';
  var loreBody = document.createElement('div');
  loreBody.style.cssText = 'font-size:11px;letter-spacing:0.6px;color:#dceeff;line-height:1.5;';
  loreBanner.appendChild(loreHead); loreBanner.appendChild(loreBody);
  document.body.appendChild(loreBanner);

  var twTimer = null, twFade = null;
  function typeLore(title, text){
    clearInterval(twTimer); clearTimeout(twFade);
    loreHead.textContent = title;
    loreBody.textContent = '';
    loreBanner.style.opacity = '1';
    var idx = 0;
    twTimer = setInterval(function(){
      idx += 2;
      loreBody.textContent = text.slice(0, idx);
      if (idx >= text.length) clearInterval(twTimer);
    }, 18);
    twFade = setTimeout(function(){ loreBanner.style.opacity = '0'; }, 16000);
  }

  var coreGroup = new THREE.Group();
  var coreGrouped = false;
  function collectCoreWorld(){
    if (coreGrouped || !window.scene) return;
    var toMove = [];
    window.scene.children.forEach(function(ch){
      if (ch === uniGroup || ch === coreGroup || ch === window.camera) return;
      if (ch.type === 'Points' && ch.geometry) {
        if (!ch.geometry.boundingSphere) ch.geometry.computeBoundingSphere();
        if (ch.geometry.boundingSphere && ch.geometry.boundingSphere.radius > 10.0) return;
      }
      toMove.push(ch);
    });
    if (toMove.length > 0) {
      window.scene.add(coreGroup);
      for (var i = 0; i < toMove.length; i++) { coreGroup.add(toMove[i]); }
      var cb = bodies.find(function(x){ return x.id === 'core_shield'; });
      if (cb) { cb.grp = coreGroup; cb.r = 1.0; cb.minMult = 1.38; cb.noOrbitLock = false; }
      coreGrouped = true;
    }
  }
  function setCoreVis(v){
    if (sCam.length === 0 && window.camera) {
      window.camera.children.forEach(function(k){ sCam.push(k); });
    }
    coreVis = v;
    btnCore.textContent = v ? 'СКРЫТЬ HUD' : 'ПОКАЗАТЬ HUD';
    for (var j = 0; j < sCam.length; j++) sCam[j].visible = v;
    var ez = document.getElementById('top-ether-zone');
    if (ez) ez.style.display = v ? 'flex' : 'none';
    if (ctrlHint) ctrlHint.style.display = v ? 'none' : 'block';
  }
  btnCore.onclick = function(e){ if(e) e.stopPropagation(); setCoreVis(!coreVis); };
  (async function loadHyg(){
    try {
      var r = await fetch('cosmos_assets/stars_hyg.bin'); if (!r.ok) return;
      var f32 = new Float32Array(await r.arrayBuffer()), cnt = Math.floor(f32.length / 5);
      var pos = new Float32Array(cnt * 3), col = new Float32Array(cnt * 3), siz = new Float32Array(cnt);
      for (var i = 0; i < cnt; i++) {
        pos[i*3] = f32[i*5]*42.0; pos[i*3+1] = f32[i*5+2]*42.0; pos[i*3+2] = -f32[i*5+1]*42.0;
        var mag = f32[i*5+3], ci = f32[i*5+4];
        siz[i] = Math.max(0.4, Math.min(3.6, (7.5 - mag) * 0.4));
        col[i*3] = ci < 0.2 ? 0.72 : 1.0; col[i*3+1] = ci < 0.2 ? 0.86 : (ci < 0.8 ? 0.95 : 0.72); col[i*3+2] = ci < 0.2 ? 1.0 : (ci < 0.8 ? 0.85 : 0.48);
      }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos,3)); g.setAttribute('aCol', new THREE.BufferAttribute(col,3)); g.setAttribute('aSiz', new THREE.BufferAttribute(siz,1));
      var m = new THREE.ShaderMaterial({
        uniforms: { uPR: { value: Math.min(window.devicePixelRatio||1,2) } },
        vertexShader: 'attribute vec3 aCol; attribute float aSiz; uniform float uPR; varying vec3 vC; void main(){ vC=aCol; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv; gl_PointSize=clamp((aSiz*13.0*uPR)/max(1.5,-mv.z*0.04),1.0,9.0); }',
        fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-vec2(0.5)); if(d>0.5)discard; gl_FragColor=vec4(vC,smoothstep(0.5,0.04,d)*0.94); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      });
      var pts = new THREE.Points(g, m); pts.frustumCulled = false; uniGroup.add(pts);
    } catch(e){}
  })();

  var tl = new THREE.TextureLoader();
  function hiTex(path){ var t = tl.load(path); t.anisotropy = 8; return t; }

  function addAtmo(parent, r, colHex, powVal){
    var m = new THREE.ShaderMaterial({
      uniforms: { uCol: { value: new THREE.Color(colHex) }, uPow: { value: powVal || 3.8 } },
      vertexShader: 'varying vec3 vN, vV; void main(){ vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vN, vV; uniform vec3 uCol; uniform float uPow; void main(){ float rim=1.0-max(0.0,dot(vN,vV)); gl_FragColor=vec4(uCol,clamp(pow(rim,uPow)*1.3,0.0,0.9)); }',
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide
    });
    parent.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.032, 48, 48), m));
  }

  // 1. ЗЕМЛЯ (гипердетализированный 128x128 шейдер: континенты, спекулярный блик океана, тень облаков, ночные огни, микрорельеф вблизи)
  var earthGrp = new THREE.Group(); earthGrp.position.set(420, -25, -680);
  var eMat = new THREE.ShaderMaterial({
    uniforms: {
      uDay: { value: hiTex('cosmos_assets/earth_day.jpg') },
      uNight: { value: hiTex('cosmos_assets/earth_lights.jpg') },
      uCloud: { value: hiTex('cosmos_assets/earth_clouds.png') },
      uBump: { value: hiTex('cosmos_assets/earth_normal.jpg') },
      uSun: { value: new THREE.Vector3(-0.75, 0.22, 0.62).normalize() },
      uShift: { value: 0.0 }
    },
    vertexShader: 'varying vec2 vUv; varying vec3 vWP, vWN; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vWP=wp.xyz; vWN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }',
    fragmentShader: [
      'varying vec2 vUv; varying vec3 vWP, vWN; uniform sampler2D uDay, uNight, uCloud, uBump; uniform vec3 uSun; uniform float uShift;',
      'float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }',
      'void main(){',
      '  vec3 N = normalize(vWN); vec3 V = normalize(cameraPosition - vWP); float dist = length(cameraPosition - vWP);',
      '  float ndl = dot(N, uSun); float dayMix = smoothstep(-0.16, 0.22, ndl);',
      '  vec3 day = texture2D(uDay, vUv).rgb;',
      '  float micro = (noise(vUv * 420.0) - 0.5) * 0.09 * smoothstep(35.0, 12.0, dist);',
      '  day = clamp(day + micro, 0.0, 1.0);',
      '  float isWater = smoothstep(0.18, 0.05, day.r - day.b * 0.55);',
      '  vec3 H = normalize(uSun + V);',
      '  float spec = pow(max(0.0, dot(N, H)), 48.0) * isWater * max(0.0, ndl) * 0.85;',
      '  vec2 cUv = vec2(fract(vUv.x + uShift), vUv.y);',
      '  float cl = smoothstep(0.22, 0.78, texture2D(uCloud, cUv).r);',
      '  float clShadow = smoothstep(0.22, 0.78, texture2D(uCloud, vec2(fract(cUv.x + 0.0035), cUv.y - 0.002)).r) * 0.42;',
      '  vec3 night = texture2D(uNight, vUv).rgb * vec3(1.5, 1.1, 0.65) * (1.0 - cl * 0.75);',
      '  vec3 surf = mix(night, day * (1.0 - clShadow) * (0.15 + 0.98 * max(0.0, ndl)) + vec3(1.0, 0.96, 0.88) * spec, dayMix);',
      '  surf = mix(surf, vec3(0.97, 0.99, 1.0) * (0.08 + 0.96 * dayMix), cl * 0.78);',
      '  float fres = pow(1.0 - max(0.0, dot(N, V)), 3.6);',
      '  vec3 atmo = vec3(0.32, 0.68, 1.0) * fres * (0.28 + 0.85 * dayMix);',
      '  gl_FragColor = vec4(surf + atmo, 1.0);',
      '}'
    ].join('\n')
  });
  earthGrp.add(new THREE.Mesh(new THREE.SphereGeometry(12.0, 64, 64), eMat)); addAtmo(earthGrp, 12.0, 0x4ca8ff, 4.0);
  uniGroup.add(earthGrp); bodies.push({ id:'earth', name:'ЗЕМЛЯ', grp:earthGrp, r:12.0, realKm:6371, mat:eMat });

  // Луна
  var moonGrp = new THREE.Group(); moonGrp.position.set(485, -18, -710);
  moonGrp.add(new THREE.Mesh(new THREE.SphereGeometry(3.2, 64, 64), new THREE.MeshBasicMaterial({ map: hiTex('cosmos_assets/moon.jpg') })));
  uniGroup.add(moonGrp); bodies.push({ id:'moon', name:'ЛУНА', grp:moonGrp, r:3.2, realKm:1737 });

  // 2. МАРС (настоящая дистанция: не виден рядом с Землёй)
  var marsGrp = new THREE.Group(); marsGrp.position.set(-620, 45, -780);
  marsGrp.add(new THREE.Mesh(new THREE.SphereGeometry(7.5, 48, 48), new THREE.MeshBasicMaterial({ map: hiTex('cosmos_assets/mars.jpg') })));
  addAtmo(marsGrp, 7.5, 0xff8c52, 4.2); uniGroup.add(marsGrp); bodies.push({ id:'mars', name:'МАРС', grp:marsGrp, r:7.5, realKm:3389 });

  // 3. САТУРН С КОЛЬЦАМИ
  var satGrp = new THREE.Group(); satGrp.position.set(1450, -90, -1850); satGrp.rotation.set(0.38, 0.2, -0.25);
  satGrp.add(new THREE.Mesh(new THREE.SphereGeometry(18.0, 48, 48), new THREE.MeshBasicMaterial({ map: hiTex('cosmos_assets/saturn.jpg') })));
  var rGeo = new THREE.RingGeometry(23.0, 42.0, 128), rP = rGeo.attributes.position, rU = rGeo.attributes.uv;
  for (var ri = 0; ri < rP.count; ri++) { var rad = Math.hypot(rP.getX(ri), rP.getY(ri)); rU.setXY(ri, (rad - 23.0) / 19.0, 0.5); }
  var rMesh = new THREE.Mesh(rGeo, new THREE.MeshBasicMaterial({ map: hiTex('cosmos_assets/saturn_ring.png'), side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  rMesh.rotation.x = Math.PI * 0.5; satGrp.add(rMesh); uniGroup.add(satGrp); bodies.push({ id:'saturn', name:'САТУРН', grp:satGrp, r:18.0, realKm:58232 });

  // 4. СОЛНЦЕ (с кипящей грануляцией фотосферы)
  var sunGrp = new THREE.Group(); sunGrp.position.set(-1600, 80, -1950);
  var sunMat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: hiTex('cosmos_assets/sun.jpg') }, uT: { value: 0.0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: [
      'varying vec2 vUv; varying vec3 vN, vV; uniform sampler2D uMap; uniform float uT;',
      'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
      'void main(){',
      '  float gran = n(vUv*65.0 + vec2(uT*0.18, -uT*0.12))*0.5 + n(vUv*140.0 - uT*0.25)*0.5;',
      '  vec3 tex = texture2D(uMap, vUv + (gran - 0.5)*0.012).rgb;',
      '  float limb = pow(max(0.0, dot(vN, vV)), 0.55);',
      '  vec3 col = mix(vec3(0.95, 0.28, 0.04), vec3(1.0, 0.92, 0.65), limb) * (0.65 + tex.r * 0.75 + gran * 0.35);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n')
  });
  sunGrp.add(new THREE.Mesh(new THREE.SphereGeometry(48.0, 64, 64), sunMat));
  addAtmo(sunGrp, 51.0, 0xff9429, 2.4); uniGroup.add(sunGrp); bodies.push({ id:'sun', name:'СОЛНЦЕ', grp:sunGrp, r:48.0, realKm:696340, minMult:1.48, sunMat:sunMat });

  // 5. ГАЛАКТИКА МЛЕЧНЫЙ ПУТЬ (проявляется только за пределами звёздных скоплений > 2400)
  var mwMat = new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0.0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv*2.0-1.0; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform float uOp; void main(){ float r=length(vUv); if(r>1.0||uOp<=0.01)discard; float a=atan(vUv.y,vUv.x); float arm=0.5+0.5*cos(a*2.0-log(max(0.05,r))*6.8); float disk=smoothstep(1.0,0.06,r)*pow(arm,1.6); float bulge=exp(-r*6.0)*1.3; vec3 c=mix(vec3(0.45,0.75,1.0),vec3(1.0,0.84,0.55),clamp(bulge+smoothstep(0.45,0.0,r)*0.7,0.0,1.0)); gl_FragColor=vec4(c,(disk*0.85+bulge)*uOp); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });
  var mwMesh = new THREE.Mesh(new THREE.PlaneGeometry(5200, 5200), mwMat);
  mwMesh.position.set(1200, -800, -4800); mwMesh.rotation.set(1.15, 0.25, 0.3); uniGroup.add(mwMesh);
  window.flyToTarget = function(id){
    var easterLore = {
      TON618: { t: 'TON 618 • УЛЬТРАМАССИВНАЯ ЧЁРНАЯ ДЫРА (10.4 МЛРД СВ. ЛЕТ)', d: 'Одна из самых массивных известных чёрных дыр во Вселенной (66 миллиардов масс Солнца). Диаметр её тени настолько огромен, что внутри неё поместились бы одиннадцать Солнечных систем в ряд.' },
      QUASAR: { t: 'КВАЗАР 3C 273 • АКТИВНОЕ ГАЛАКТИЧЕСКОЕ ЯДРО (2.4 МЛРД СВ. ЛЕТ)', d: 'Первый открытый квазар и самый яркий квазар земного неба, излучающий в 4 триллиона раз больше света, чем Солнце. Сверхмассивная дыра в центре выбрасывает релятивистские плазменные джеты длиной 200 000 световых лет.' },
      RIGEL:  { t: 'РИГЕЛЬ • БЕТА ОРИОНА (860 СВ. ЛЕТ)', d: 'Голубой сверхгигант спектрального класса B8, излучающий в 120 000 раз больше энергии, чем Солнце. Мощнейший звёздный ветер Ригеля подсвечивает окружающую отражательную туманность Голова Ведьмы.' },
      ATTRACTOR: { t: 'OJ 287 • ДВОЙНАЯ СВЕРХМАССИВНАЯ ЧЁРНАЯ ДЫРА (3.5 МЛРД СВ. ЛЕТ)', d: 'Реальная двойная система сверхмассивных чёрных дыр в созвездии Рака: вторичная дыра массой 150 млн Солнц каждые 12 лет пробивает аккреционный диск первичной дыры в 18 млрд масс Солнца, порождая релятивистские вспышки.' }
    };
    if (easterLore[id]) {
      lockedBody = null; camT.set(0, 0, bz); camC.set(0, 0, bz); lookYaw = 0; lookPitch = 0; curYaw = 0; curPitch = 0; window.camera.rotation.set(0,0,0); uniGroup.position.set(0,0,0); uniGroup.visible = false;
      if (!coreVis) setCoreVis(true);
      // typeLore(easterLore[id].t, easterLore[id].d);
      if (window.spaceGroup && window.camera && window.renderer) {
        var targetObj = null;
        window.spaceGroup.children.forEach(function(ch){ if (ch.userData && ch.userData.id === id) targetObj = ch; });
        if (targetObj) {
          if (id === 'ATTRACTOR') {
            targetObj.userData.title = 'OJ 287 (ДВОЙНАЯ ЧЁРНАЯ ДЫРА)';
            targetObj.userData.tag = 'СЛИЯНИЕ СВЕРХМАССИВНЫХ ЧЁРНЫХ ДЫР • 3.5 МЛРД СВ. ЛЕТ';
            targetObj.userData.text = easterLore.ATTRACTOR.d;
          }
          window._allowEasterJump = true;
          requestAnimationFrame(function(){
            window.camera.updateMatrixWorld();
            var p = targetObj.position.clone().project(window.camera);
            var cx = (p.x * 0.5 + 0.5) * innerWidth, cy = (-p.y * 0.5 + 0.5) * innerHeight;
            var cvs = window.renderer.domElement;
            cvs.dispatchEvent(new MouseEvent('pointerdown', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
            cvs.dispatchEvent(new MouseEvent('pointerup', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
            cvs.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, button: 0, bubbles: true }));
            setTimeout(function(){ window._allowEasterJump = false; }, 120);
          });
        }
      }
      return;
    }
    if (id === 'core') { lockedBody = null; camT.set(0, 0, bz); camC.set(0, 0, bz); lookYaw = 0; lookPitch = 0; curYaw = 0; curPitch = 0; window.camera.rotation.set(0,0,0); uniGroup.position.set(0,0,0); uniGroup.visible = false; return; }
    if (id === 'galaxy') {
      lockedBody = null;
      camT.set(1200, -800, 1200);
      return;
    }
    var b = bodies.find(function(x){ return x.id === id; });
    if (!b) return;
    lockedBody = null; lookYaw = 0; lookPitch = 0; curYaw = 0; curPitch = 0;
    var distStop = b.r * (b.minMult ? b.minMult + 0.65 : 2.1);
    camT.set(b.grp.position.x, b.grp.position.y, b.grp.position.z + distStop + bz);
  };

  function updateOrbitTarget(){
    if (!lockedBody) return;
    var r = Math.max(lockedBody.r * (lockedBody.minMult || 1.018), orbDist);
    var ox = r * Math.cos(orbPitch) * Math.sin(orbYaw);
    var oy = r * Math.sin(orbPitch);
    var oz = r * Math.cos(orbPitch) * Math.cos(orbYaw);
    camT.set(lockedBody.grp.position.x + ox, lockedBody.grp.position.y + oy, lockedBody.grp.position.z + oz + bz);
  }

  function enforceBarrier(pos){
    var wCam = new THREE.Vector3(pos.x, pos.y, pos.z - bz);
    var closest = null, minSurf = 999999;
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i], d = wCam.distanceTo(b.grp.position), minR = b.r * 1.015;
      if (d < minR && d > 0.0001) {
        wCam.copy(b.grp.position).add(wCam.clone().sub(b.grp.position).normalize().multiplyScalar(minR));
        pos.set(wCam.x, wCam.y, wCam.z + bz);
      }
      var sd = d - b.r;
      if (sd < minSurf) { minSurf = sd; closest = b; }
    }
    return { body: closest, surfDist: minSurf };
  }

  window.addEventListener('wheel', function(e){
    if (window._isWarping) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var dir = (e.deltaY < 0) ? 1 : -1;
    var step = 0.45 * dir;
    var fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(window.camera.quaternion);
    camT.addScaledVector(fwd, step);
    enforceBarrier(camT);
  }, { capture: true, passive: false });

  window.addEventListener('mousedown', function(e){
    if (false && (e.button === 0 || e.button === 2) && !window._isWarping && e.target && e.target.tagName === 'CANVAS') { e.stopImmediatePropagation(); drag = true; mx = e.clientX; my = e.clientY; }
  }, true);
  window.addEventListener('mousemove', function(e){
    if (!drag || window._isWarping) return;
    var dx = e.clientX - mx, dy = e.clientY - my; mx = e.clientX; my = e.clientY;
    if (lockedBody) {
      // Орбитальный облёт спутником вдоль кривизны планеты (чувствительность тем тоньше, чем ближе к поверхности)
      var sens = 0.004 * Math.max(0.12, Math.min(1.2, (orbDist - lockedBody.r) / (lockedBody.r * 0.5)));
      orbYaw -= dx * sens;
      orbPitch = Math.max(-1.42, Math.min(1.42, orbPitch + dy * sens));
      updateOrbitTarget();
    } else {
      lookYaw -= dx * 0.0032;
      lookPitch = Math.max(-1.48, Math.min(1.48, lookPitch - dy * 0.0032));
    }
  });
  window.addEventListener('mouseup', function(){ drag = false; }, true);

  window.addEventListener('dblclick', function(e){
    if (e.target && e.target.tagName === 'CANVAS' && !window._isWarping) { lockedBody = null; camT.set(0, 0, bz); camC.set(0, 0, bz); lookYaw = 0; lookPitch = 0; curYaw = 0; curPitch = 0; window.camera.rotation.set(0,0,0); uniGroup.position.set(0,0,0); uniGroup.visible = false; if (!coreVis) setCoreVis(true); }
  });


  // --- УПРАВЛЕНИЕ ПОЛЁТОМ: WASD + Shift (ПК) И НЕВИДИМЫЙ ПЛАВАЮЩИЙ СТИК (ТЕЛЕФОН) ---
  var keys = {};
  window.addEventListener('keydown', function(e){
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.code === 'KeyH' || e.code === 'Tab') {
      e.preventDefault();
      setCoreVis(!coreVis);
      return;
    }
    if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'KeyE' || e.code === 'KeyQ') {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    keys[e.code] = true;
  }, true);
  window.addEventListener('keyup', function(e){ keys[e.code] = false; });

  // Невидимый плавающий виртуальный стик в левой половине экрана для тач-устройств
  var joyActive = false, joyId = null, joyOx = 0, joyOy = 0, joyVx = 0, joyVy = 0;
  var joyRing = document.createElement('div');
  joyRing.style.cssText = 'position:fixed;width:96px;height:96px;border-radius:50%;border:1px solid rgba(135,205,255,0.45);background:rgba(10,22,42,0.22);pointer-events:none;z-index:90;display:none;transform:translate(-50%,-50%);';
  var joyKnob = document.createElement('div');
  joyKnob.style.cssText = 'position:absolute;left:50%;top:50%;width:34px;height:34px;border-radius:50%;border:1px solid rgba(175,230,255,0.75);background:rgba(110,220,255,0.28);transform:translate(-50%,-50%);';
  joyRing.appendChild(joyKnob);
  document.body.appendChild(joyRing);

  window.addEventListener('touchstart', function(e){
    if (window._isWarping || !e.changedTouches) return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.target && t.target.tagName === 'CANVAS' && t.clientX < innerWidth * 0.48 && !joyActive) {
        joyActive = true; joyId = t.identifier; joyOx = t.clientX; joyOy = t.clientY; joyVx = 0; joyVy = 0;
        joyRing.style.left = joyOx + 'px'; joyRing.style.top = joyOy + 'px'; joyRing.style.display = 'block';
        joyKnob.style.transform = 'translate(-50%,-50%)';
      }
    }
  }, { passive: true });

  window.addEventListener('touchmove', function(e){
    if (!joyActive || !e.changedTouches) return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === joyId) {
        var dx = t.clientX - joyOx, dy = t.clientY - joyOy;
        var maxR = 44, dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        joyVx = dx / maxR; joyVy = dy / maxR;
        joyKnob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      }
    }
  }, { passive: true });

  function endJoy(e){
    if (!joyActive || !e.changedTouches) return;
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyId) {
        joyActive = false; joyId = null; joyVx = 0; joyVy = 0; joyRing.style.display = 'none';
      }
    }
  }
  window.addEventListener('touchend', endJoy, { passive: true });
  window.addEventListener('touchcancel', endJoy, { passive: true });
  window.addEventListener('contextmenu', function(e){ if (!coreVis || drag) e.preventDefault(); });

  var curMouseNx = 0, curMouseNy = 0;
  window.addEventListener('mousemove', function(e){
    curMouseNx = (e.clientX / Math.max(1, innerWidth)) * 2 - 1;
    curMouseNy = (e.clientY / Math.max(1, innerHeight)) * 2 - 1;
  }, true);


  window.addEventListener('keypress', function(e){
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'KeyE' || e.code === 'KeyQ')) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
  var prevT = performance.now();
  function tickHyper(){
    var now = performance.now(), dt = Math.min(0.05, (now - prevT) * 0.001); prevT = now;
    if (window.camera && window.camera.far < 40000) { window.camera.far = 50000; window.camera.updateProjectionMatrix(); }
    collectCoreWorld();
    if (!coreVis) {
      for (var kj = 0; kj < sCam.length; kj++) sCam[kj].visible = false;
    }
    for (var bi = 0; bi < bodies.length; bi++) {
      bodies[bi].grp.rotation.y += dt * 0.012;
      if (bodies[bi].mat) bodies[bi].mat.uniforms.uShift.value += dt * 0.0018; if (bodies[bi].sunMat) bodies[bi].sunMat.uniforms.uT.value += dt;
    }
    if (!window._isWarping) { if (!uniGroup.visible) uniGroup.visible = true;
      // Тяга WASD / Q-E / Shift и плавающего тач-стика с авто-масштабом скорости от высоты над планетой
      var moveFwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - joyVy;
      var moveStrafe = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) + joyVx;
      var moveUp = (keys['KeyE'] ? 1 : 0) - (keys['KeyQ'] || keys['KeyC'] ? 1 : 0);
      if (Math.abs(moveFwd) > 0.01 || Math.abs(moveStrafe) > 0.01 || Math.abs(moveUp) > 0.01) {
        var wTmp = new THREE.Vector3(camC.x, camC.y, camC.z - bz), minSpd = 120.0;
        for (var si = 0; si < bodies.length; si++) {
          var sd = wTmp.distanceTo(bodies[si].grp.position) - bodies[si].r;
          if (sd < minSpd) minSpd = Math.max(0.18, sd);
        }
        var boost = (keys['ShiftLeft'] || keys['ShiftRight']) ? 3.8 : 1.0;
        var spd = Math.max(0.35, Math.min(480.0, minSpd * 1.45)) * boost * dt;
        if (lockedBody) {
          orbDist = Math.max(lockedBody.r * 1.015, orbDist - moveFwd * spd * 0.65);
          orbYaw += moveStrafe * dt * 0.85 * boost;
          orbPitch = Math.max(-1.42, Math.min(1.42, orbPitch + moveUp * dt * 0.75 * boost));
          if (orbDist > lockedBody.r * 8.0) lockedBody = null;
          else updateOrbitTarget();
        } else {
          var fwd = new THREE.Vector3();
          window.camera.getWorldDirection(fwd);
          var rgt = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
          camT.addScaledVector(fwd, moveFwd * spd);
          camT.addScaledVector(rgt, moveStrafe * spd);
          camT.y += moveUp * spd;
          enforceBarrier(camT);
        }
      }
      camC.lerp(camT, Math.min(1, dt * 3.8));
      var info = enforceBarrier(camC);
      
      curYaw += (lookYaw - curYaw)*Math.min(1,dt*10); curPitch += (lookPitch - curPitch)*Math.min(1,dt*10); uniGroup.position.set(-camC.x, -camC.y, -(camC.z - bz)); coreGroup.position.set(-camC.x, -camC.y, -(camC.z - bz)); window.camera.rotation.order = 'YXZ'; window.camera.rotation.set(curPitch, curYaw, 0);
      var distSun = Math.hypot(camC.x, camC.y, camC.z - bz);
      mwMat.uniforms.uOp.value = Math.max(0, Math.min(0.95, (distSun - 2100) / 1400));

      if (info.body && info.surfDist < info.body.r * 5.0) {
        if (!lockedBody && info.surfDist < info.body.r * 2.2) {
          lockedBody = info.body;
          var rel = new THREE.Vector3(camC.x - lockedBody.grp.position.x, camC.y - lockedBody.grp.position.y, (camC.z - bz) - lockedBody.grp.position.z);
          orbDist = rel.length();
          orbPitch = Math.asin(Math.max(-0.99, Math.min(0.99, rel.y / Math.max(0.01, orbDist))));
          orbYaw = Math.atan2(rel.x, rel.z);
        }
        var altKm = Math.max(95, Math.round((info.surfDist / info.body.r) * info.body.realKm));
        locLbl.textContent = info.body.name + ' • ОРБИТА ' + altKm.toLocaleString('ru-RU') + ' КМ';
      } else if (distSun > 2200) {
        locLbl.textContent = 'МЛЕЧНЫЙ ПУТЬ • ' + Math.round(distSun * 0.025) + ' ТЫС. СВ. ЛЕТ';
      } else {
        locLbl.textContent = 'СОЛНЕЧНАЯ СИСТЕМА • ' + (Math.round((distSun / 180) * 10) / 10) + ' А.Е.';
      }
    }
    requestAnimationFrame(tickHyper);
  }
  requestAnimationFrame(tickHyper);
})();