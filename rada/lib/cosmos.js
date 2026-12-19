(function(){
  if (!window.scene || !window.THREE || !window.camera) return;
  var spaceGroup = window.spaceGroup = new THREE.Group(); window.scene.add(spaceGroup);

  function softTex(stops, sz){
    var c = document.createElement('canvas'); c.width = c.height = sz;
    var g = c.getContext('2d'), gr = g.createRadialGradient(sz/2, sz/2, 0, sz/2, sz/2, sz/2);
    for (var k=0; k<stops.length; k++) gr.addColorStop(stops[k][0], stops[k][1]);
    g.fillStyle = gr; g.fillRect(0,0,sz,sz); var tx = new THREE.CanvasTexture(c); tx.needsUpdate = true; return tx;
  }
  var starDotTex = softTex([[0,'rgba(255,255,255,1)'],[0.18,'rgba(245,246,250,0.85)'],[0.45,'rgba(210,215,225,0.12)'],[1,'rgba(0,0,0,0)']], 64);

  /* 1. Живая ползучая волокнистая туманность (тусклый реалистичный глубокий космос) */
  function makeTileNebula(seedShift, freqScale){
    var bScene = new THREE.Scene(), bCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var bRT = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    var bMat = new THREE.ShaderMaterial({
      uniforms: { uSeed: { value: seedShift }, uFreq: { value: freqScale } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position,1.0); }',
      fragmentShader: [
        'varying vec2 vUv; uniform float uSeed; uniform float uFreq;',
        'float pnoise(vec2 p, float per){',
        '  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);',
        '  vec2 i0 = mod(i, per), i1 = mod(i + 1.0, per);',
        '  float a = fract(sin(dot(i0 + uSeed, vec2(127.1,311.7)))*43758.5453);',
        '  float b = fract(sin(dot(vec2(i1.x,i0.y) + uSeed, vec2(127.1,311.7)))*43758.5453);',
        '  float c = fract(sin(dot(vec2(i0.x,i1.y) + uSeed, vec2(127.1,311.7)))*43758.5453);',
        '  float d = fract(sin(dot(i1 + uSeed, vec2(127.1,311.7)))*43758.5453);',
        '  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y);',
        '}',
        'float pfbm(vec2 uv, float basePer){ float v = 0.0, a = 0.5, per = basePer; for(int i=0; i<5; i++){ v += a * pnoise(uv * per, per); per *= 2.0; a *= 0.5; } return v; }',
        'void main(){ vec2 q = vec2(pfbm(vUv, 4.0), pfbm(vUv + 0.37, 4.0)); vec2 r = vec2(pfbm(vUv + q * 0.25, 6.0), pfbm(vUv + q * 0.25 + 0.61, 6.0)); float f = pfbm(vUv + r * 0.22, 6.0); float fil = pow(1.0 - abs(f * 2.0 - 1.0), 3.6); gl_FragColor = vec4(smoothstep(0.28, 0.85, f), fil, q.x, 1.0); }'
      ].join('\n')
    });
    bScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bMat));
    if (window.renderer){ var oldRT = window.renderer.getRenderTarget(); window.renderer.setRenderTarget(bRT); window.renderer.render(bScene, bCam); window.renderer.setRenderTarget(oldRT); }
    return bRT.texture;
  }
  var nebTexA = makeTileNebula(11.3, 4.0), nebTexB = makeTileNebula(47.9, 6.0);
  var veilLiveMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uTexA: { value: nebTexA }, uTexB: { value: nebTexB } },
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'varying vec2 vUv; uniform float uT; uniform sampler2D uTexA; uniform sampler2D uTexB;',
      'void main(){ vec2 p = (vUv * 2.0 - 1.0) * vec2(1.65, 1.0); vec3 totalCol = vec3(0.0);',
      '  for (int i = 0; i < 2; i++){ float fi = float(i); float z = fract(uT * 0.036 + fi * 0.50); float scale = mix(2.8, 0.28, pow(z, 0.85)); float depthFade = smoothstep(0.0, 0.28, z) * smoothstep(1.0, 0.62, z);',
      '    vec2 drift = vec2(fi * 0.31 + uT * 0.004 * (fi - 1.5), fi * 0.23 - uT * 0.003);',
      '    vec3 n1 = texture2D(uTexA, p * scale * 0.42 + drift).rgb; vec3 n2 = texture2D(uTexB, p * scale * 0.68 - drift * 1.3 + vec2(0.17, 0.43)).rgb;',
      '    float density = smoothstep(0.46, 0.88, n1.r * 0.62 + n2.r * 0.52); float filament = pow(n1.g * 0.6 + n2.g * 0.6, 1.4) * density; float warmDust = smoothstep(0.52, 0.90, n2.b * (1.0 - n1.r * 0.4)) * density;',
      '    totalCol += (vec3(0.018, 0.042, 0.075) * density * 0.14 + vec3(0.065, 0.12, 0.19) * filament * 0.12 + vec3(0.075, 0.035, 0.035) * warmDust * 0.11) * depthFade; }',
      '  gl_FragColor = vec4(totalCol + vec3(0.06, 0.14, 0.24) * exp(-length(p) * 2.8) * 0.025, 1.0); }'
    ].join('\n')
  });
  var veilPlane = new THREE.Mesh(new THREE.PlaneGeometry(210, 125), veilLiveMat); veilPlane.position.set(0, 0, -86); veilPlane.renderOrder = -10; spaceGroup.add(veilPlane);

  /* 2. Поток звёзд + гиперпространственные световые линии (варп-треки при перелёте) */
  var stCnt = 6000, stPos = new Float32Array(stCnt*3), stCol = new Float32Array(stCnt*3);
  var pal = [[0.92,0.94,0.97],[0.98,0.98,0.99],[0.82,0.86,0.92],[1.0,0.88,0.72]];
  for (var i=0; i<stCnt; i++){
    var isB = (i < 3500), z = -22 - Math.random()*75, x, y;
    if (isB){ var tb = (Math.random()*2 - 1)*60, sp = (Math.random()+Math.random()-1)*11; x = tb; y = tb*0.42 + sp; }
    else { x = (Math.random()*2 - 1)*68; y = (Math.random()*2 - 1)*42; }
    stPos[i*3] = x; stPos[i*3+1] = y; stPos[i*3+2] = z;
    var c = pal[i % pal.length], br = isB ? (0.35 + Math.random()*0.65) : (0.25 + Math.random()*0.55);
    stCol[i*3] = c[0]*br; stCol[i*3+1] = c[1]*br; stCol[i*3+2] = c[2]*br;
  }
  var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(stPos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(stCol, 3));
  spaceGroup.add(new THREE.Points(sg, new THREE.PointsMaterial({map:starDotTex, size:0.20, vertexColors:true, transparent:true, opacity:0.95, blending:THREE.AdditiveBlending, depthWrite:false})));

  var warpCnt = 900, warpPos = new Float32Array(warpCnt * 6), warpBase = new Float32Array(warpCnt * 3);
  for (var w=0; w<warpCnt; w++){
    var ang = Math.random()*Math.PI*2, rad = 1.4 + Math.pow(Math.random(), 0.85) * 18.0;
    warpBase[w*3] = Math.cos(ang)*rad; warpBase[w*3+1] = Math.sin(ang)*rad; warpBase[w*3+2] = -Math.random()*95;
  }
  var warpGeo = new THREE.BufferGeometry(); warpGeo.setAttribute('position', new THREE.BufferAttribute(warpPos, 3));
  var warpMat = new THREE.LineBasicMaterial({ color: 0xd8ecff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
  var warpLines = new THREE.LineSegments(warpGeo, warpMat); window.scene.add(warpLines);

  /* 3. 4 летящие звезды-маяка (исчезают при клике, чтобы не было плюсика при перелёте) */
  var fCvs = document.createElement('canvas'); fCvs.width = fCvs.height = 128; var fg = fCvs.getContext('2d'), fgr = fg.createRadialGradient(64,64,0,64,64,64);
  fgr.addColorStop(0,'rgba(255,255,255,1)'); fgr.addColorStop(0.14,'rgba(210,235,255,0.85)'); fgr.addColorStop(0.38,'rgba(120,175,255,0.22)'); fgr.addColorStop(1,'rgba(0,0,0,0)');
  fg.fillStyle = fgr; fg.fillRect(0,0,128,128); fg.strokeStyle = 'rgba(220,240,255,0.85)'; fg.lineWidth = 1.4;
  fg.beginPath(); fg.moveTo(64,18); fg.lineTo(64,110); fg.moveTo(18,64); fg.lineTo(110,64); fg.stroke();
  var fTex = new THREE.CanvasTexture(fCvs); fTex.needsUpdate = true;

  var loreData = [
    {id:'QUASAR', tag:'КВАЗАР 3C 273 • 2.4 МЛРД СВ. ЛЕТ', title:'КВАЗАР 3C 273 (СВЕРХМАССИВНОЕ ЯДРО)', text:'Самый яркий квазар земного неба, излучающий в 4 триллиона раз больше света, чем Солнце. Сверхмассивная чёрная дыра в его центре пожирает материю и выбрасывает релятивистские плазменные джеты длиной 200 000 световых лет.', col:0xffd89e, base:1.35, sp:2.2, ph:0.0},
    {id:'ATTRACTOR', tag:'СЛИЯНИЕ СВЕРХМАССИВНЫХ ЧЁРНЫХ ДЫР • 1.3 МЛРД СВ. ЛЕТ', title:'ДВОЙНАЯ СИНГУЛЯРНОСТЬ • GW150914', text:'Орбитирующая пара сверхмассивных чёрных дыр в момент гравитационного захвата. Раскалённая огненная корона и ледяные релятивистские стримеры сплетаются в приливной плазменный мост.', col:0xffcf88, base:1.35, sp:1.8, ph:1.6},
    {id:'RIGEL', tag:'СОЗВЕЗДИЕ ОРИОНА • 860 СВ. ЛЕТ', title:'РИГЕЛЬ (БЕТА ОРИОНА)', text:'Голубой сверхгигант, излучающий в 120 000 раз больше энергии, чем Солнце. Мощнейший звёздный ветер Ригеля подсвечивает окружающую отражательную туманность Голова Ведьмы.', col:0xbad8ff, base:1.30, sp:2.5, ph:3.2},
    {id:'TON618', tag:'УЛЬТРАМАССИВНАЯ ЧЁРНАЯ ДЫРА • 10.4 МЛРД СВ. ЛЕТ', title:'TON 618 (66 МИЛЛИАРДОВ МАСС СОЛНЦА)', text:'Одна из самых массивных известных чёрных дыр во Вселенной. Диаметр её тени настолько огромен, что внутри неё поместились бы одиннадцать Солнечных систем в ряд.', col:0xe6c8ff, base:1.35, sp:2.0, ph:4.7}
  ];
  var beacons = loreData.map(function(b, idx){
    var s = new THREE.Sprite(new THREE.SpriteMaterial({map:fTex, color:b.col, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false}));
    s.position.set((idx%2===0?-1:1)*(12 + Math.random()*14), (idx<2?1:-1)*(6 + Math.random()*8), -32 - idx*11);
    s.userData = b; spaceGroup.add(s); return s;
  });

  var constGroup = new THREE.Group(); constGroup.visible = false; scene.traverse(function(o){ if (o.userData && o.userData._wasVis !== undefined) { o.visible = o.userData._wasVis; delete o.userData._wasVis; } }); window.scene.add(constGroup);
  var flyTarget = null, baseCamPos = window.camera.position.clone(), baseLook = new THREE.Vector3(0,0,0), curLook = new THREE.Vector3(0,0,0), baseFov = window.camera.fov;
  var loreCard = document.getElementById('lore-card'), uiMain = document.getElementById('ui');
  var easterAnim = null;
  function showConstellation(b){
    while(constGroup.children.length) constGroup.remove(constGroup.children[0]); scene.traverse(function(o){ if (o.userData && o.userData._wasVis !== undefined) { o.visible = o.userData._wasVis; delete o.userData._wasVis; } });
    easterAnim = null;
    var gCore = softTex([[0,'rgba(255,255,255,0.95)'],[0.18,'rgba(255,235,195,0.65)'],[0.45,'rgba(195,125,55,0.22)'],[1,'rgba(0,0,0,0)']], 256);

    function makePlasmaStar(rad, cCool, cHot, speed){
      var mat = new THREE.ShaderMaterial({
        uniforms: { uT: {value: 0}, uCool: {value: new THREE.Color(cCool)}, uHot: {value: new THREE.Color(cHot)} },
        transparent: true, depthWrite: false,
        vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vN = normalize(normalMatrix * normal); vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'varying vec3 vN; varying vec3 vP; uniform float uT; uniform vec3 uCool; uniform vec3 uHot; float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); } float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); } float pl(vec3 p){ float v=0.0, a=0.55; for(int i=0;i<4;i++){ v+=a*n3(p); p*=2.15; a*=0.5; } return v; } void main(){ vec3 q = vP * 5.2 + vec3(uT*0.25, -uT*0.2, uT*0.16); float cell = smoothstep(0.2, 0.86, pl(q)*0.65 + pl(q*2.3 - vec3(uT*0.35))*0.35); float limb = pow(max(0.0, vN.z), 0.52); vec3 col = mix(uCool, uHot, cell) * (0.48 + 0.85 * limb); gl_FragColor = vec4(col, smoothstep(0.0, 0.14, vN.z)); }'
      });
      var mesh = new THREE.Mesh(new THREE.SphereGeometry(rad, 72, 72), mat);
      mesh.userData = { mat: mat, spd: speed };
      return mesh;
    }

    if (b.id === 'QUASAR'){
      /* 1. КВАЗАР 3C 273: высокий контраст, глубокая огненно-терракотовая плазма без жёлтого пересвета и живое кипение огня */
      var qRig = new THREE.Group(); qRig.position.set(0, 0.24, 0); qRig.rotation.z = 0.25; constGroup.add(qRig);

      var diskTilt = new THREE.Group(); diskTilt.rotation.set(0.36, 0.0, 0.0); qRig.add(diskTilt);

      var qGasMat = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec2 vUv; uniform float uT;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
          'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<3;i++){ v+=a*n(p); p*=2.08; a*=0.5; } return v; }',
          'void main(){',
          '  float r = length(vUv); if (r > 1.0) discard;',
          '  float tw = log(max(r, 0.012)) * 4.2 - uT * 2.4;',
          '  vec2 d = normalize(vUv + 1e-5) * mat2(cos(tw), -sin(tw), sin(tw), cos(tw));',
          '  /* Крупные кипящие клубы огненной плазмы + встречная анимация огня (без тонких жёлтых полос) */',
          '  vec2 flow = vec2(fbm(d * 3.6 + vec2(r * 4.5 - uT * 1.1, uT * 0.75)), fbm(d * 3.6 + vec2(4.2, r * 4.5 + uT * 0.65)));',
          '  float billow1 = fbm(d * 4.8 + flow * 2.2 + vec2(r * 6.0 - uT * 1.45, uT * 0.9));',
          '  float billow2 = fbm(d * 8.5 - flow * 1.8 + vec2(r * 9.5 - uT * 1.85, -uT * 1.1));',
          '  /* Глубокий контраст: тёмные провалы между раскалёнными языками огня */',
          '  float fire = smoothstep(0.28, 0.86, billow1 * 0.65 + billow2 * 0.35);',
          '  float darkGaps = smoothstep(0.45, 0.85, fbm(d * 5.5 + flow * 1.5 + vec2(r * 7.0 - uT * 1.2, 2.3)));',
          '  fire *= (1.0 - darkGaps * 0.68);',
          '  float mask = smoothstep(0.011, 0.022, r) * pow(smoothstep(1.0, 0.16, r), 1.35);',
          '  /* УЛЬТА: живое полыхание колец + бегущие орбитальные дуги-вспышки и радиальные плазменные протуберанцы */',
          '  float ang = atan(vUv.y, vUv.x);',
          '  float orbSpeed = 1.6 / (0.18 + r);',
          '  float arc1 = pow(max(0.0, sin(ang * 2.0 - uT * orbSpeed + r * 14.0)), 6.0);',
          '  float arc2 = pow(max(0.0, sin(ang * 3.0 + uT * (orbSpeed * 0.7) - r * 22.0 + billow1 * 4.0)), 8.0);',
          '  float radialFlare = pow(max(0.0, sin(ang * 5.0 - uT * 1.8 + billow2 * 3.5)), 5.0) * exp(-abs(r - fract(uT * 0.28) * 0.72) * 14.0);',
          '  float ringBlaze = (arc1 * 0.85 + arc2 * 1.15 + radialFlare * 1.45) * smoothstep(0.02, 0.14, r) * smoothstep(0.85, 0.15, r);',
          '  float vortexTurb = 0.65 + 0.55 * billow1;',
          '  float throat = exp(-r * 13.5) * (0.95 + 0.65 * billow2);',
          '  vec3 cWhite    = vec3(1.0, 0.96, 0.88);',
          '  vec3 cBlaze    = vec3(1.0, 0.68, 0.22);',
          '  vec3 cAmber    = vec3(0.98, 0.50, 0.13);',
          '  vec3 cDeepRust = vec3(0.42, 0.11, 0.03);',
          '  vec3 cCharcoal = vec3(0.08, 0.025, 0.015);',
          '  vec3 grad = mix(cWhite, cAmber, smoothstep(0.015, 0.11, r));',
          '  grad = mix(grad, cDeepRust, smoothstep(0.11, 0.32, r));',
          '  grad = mix(grad, cCharcoal, smoothstep(0.30, 0.82, r));',
          '  vec3 col = grad * (0.28 + 1.35 * fire) + cBlaze * ringBlaze * (0.65 + 0.75 * billow2) + cWhite * (throat * vortexTurb + pow(ringBlaze, 2.2) * 0.45);',
          '  float hole = smoothstep(0.010, 0.016, r);',
          '  gl_FragColor = vec4(col * hole * mask, clamp(mask * (0.52 + 0.52 * fire + throat * 0.55 + ringBlaze * 0.35), 0.0, 0.99));',
          '}'
        ].join('\n')
      });
      var qGasMesh = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 24.0), qGasMat);
      qGasMesh.rotation.x = -Math.PI * 0.5; diskTilt.add(qGasMesh);

      var qCnt = 14000, qPos = new Float32Array(qCnt*3), qCol = new Float32Array(qCnt*3), qMeta = new Float32Array(qCnt*4);
      for (var q=0; q<qCnt; q++){
        var rNorm = Math.pow(Math.random(), 1.45);
        var r = 0.20 + rNorm * 7.6;
        var ang = Math.random() * Math.PI * 2;
        var spd = 2.4 / Math.pow(r, 0.58);
        var yH = (Math.random() - 0.5) * (0.04 + rNorm * 0.34);
        qMeta[q*4] = r; qMeta[q*4+1] = ang; qMeta[q*4+2] = spd; qMeta[q*4+3] = yH;
        var heat = Math.pow(1.0 - rNorm, 1.8);
        qCol[q*3] = 1.0; qCol[q*3+1] = 0.34 + 0.62 * heat; qCol[q*3+2] = 0.05 + 0.82 * Math.pow(heat, 2.0);
      }
      var qGeo = new THREE.BufferGeometry(); qGeo.setAttribute('position', new THREE.BufferAttribute(qPos, 3)); qGeo.setAttribute('color', new THREE.BufferAttribute(qCol, 3));
      diskTilt.add(new THREE.Points(qGeo, new THREE.PointsMaterial({ map: starDotTex, size: 0.062, vertexColors: true, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })));

      /* Пылевой пар и дымка перед диском (вынесены на передний план z=3.8 поверх диска, как на референсе) */
      var fgMistMat = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec2 vUv; uniform float uT;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
          'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<3;i++){ v+=a*n(p); p*=2.08; a*=0.5; } return v; }',
          'void main(){',
          '  vec2 p = vUv * 2.0 - 1.0;',
          '  float c1 = fbm(vUv * vec2(3.4, 2.6) + vec2(uT * 0.035, -uT * 0.015));',
          '  float c2 = fbm(vUv * vec2(6.8, 5.2) - vec2(uT * 0.05, uT * 0.02));',
          '  float billow = smoothstep(0.22, 0.88, c1 * 0.65 + c2 * 0.35);',
          '  /* Тёплый пылевой туман, наплывающий на передний нижний и правый край диска */',
          '  float frontDust = smoothstep(0.18, -0.88, p.y - p.x * 0.18) * (0.45 + 0.65 * billow);',
          '  /* Холодный дымчатый пар вдоль заднего верхнего края диска (слева направо) */',
          '  float topRimBand = exp(-pow((p.y - 0.16 - p.x * 0.12) * 3.8, 2.0)) * smoothstep(1.15, 0.15, abs(p.x));',
          '  float coolSteam = topRimBand * billow * 0.52;',
          '  vec3 warmCol = vec3(0.34, 0.19, 0.14);',
          '  vec3 coolCol = vec3(0.26, 0.29, 0.35);',
          '  vec3 col = warmCol * frontDust * 0.85 + coolCol * coolSteam;',
          '  float alpha = clamp(frontDust * 0.78 + coolSteam * 0.65, 0.0, 0.86);',
          '  gl_FragColor = vec4(col, alpha);',
          '}'
        ].join('\n')
      });
      var fgMist = new THREE.Mesh(new THREE.PlaneGeometry(22.0, 13.5), fgMistMat);
      fgMist.position.set(0, -0.1, 3.8); fgMist.rotation.z = -0.25; qRig.add(fgMist);

      var jetGroup = new THREE.Group(); diskTilt.add(jetGroup);
      var jetShader = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec2 vUv; uniform float uT;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
          'void main(){',
          '  float x = (vUv.x - 0.5) * 2.0;',
          '  float y = vUv.y;',
          '  float baseFade = smoothstep(0.0, 0.03, y);',
          '  float smoke = n(vec2(x * 7.5, y * 12.0 - uT * 5.5)) * 0.65 + n(vec2(x * 15.0, y * 22.0 - uT * 8.0)) * 0.35;',
          '  float coreWidth = 0.036 + y * 0.042;',
          '  float core = exp(-pow(x / coreWidth, 2.0)) * 2.1 * (0.85 + 0.15 * smoke);',
          '  float coneWidth = 0.14 + y * 0.55;',
          '  float cone = exp(-pow(x / coneWidth, 2.0)) * (0.28 + 0.45 * smoke);',
          '  vec3 col = vec3(1.0, 0.96, 0.95) * core + vec3(0.66, 0.72, 1.0) * cone;',
          '  gl_FragColor = vec4(col * baseFade, clamp((core + cone) * baseFade, 0.0, 1.0));',
          '}'
        ].join('\n')
      });
      var jetMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9.8), jetShader);
      jetMesh.position.set(0, 4.8, 0.0);
      jetGroup.add(jetMesh);

      easterAnim = function(t, dt){
        qGasMat.uniforms.uT.value = t;
        fgMistMat.uniforms.uT.value = t;
        jetShader.uniforms.uT.value = t;
        var pa = qGeo.attributes.position.array;
        for (var q=0; q<qCnt; q++){
          qMeta[q*4+1] += dt * qMeta[q*4+2];
          var r = qMeta[q*4], a = qMeta[q*4+1];
          pa[q*3] = Math.cos(a) * r; pa[q*3+1] = qMeta[q*4+3]; pa[q*3+2] = Math.sin(a) * r;
        }
        qGeo.attributes.position.needsUpdate = true;
      };
    } else if (b.id === 'ATTRACTOR'){
      /* 2. ДВОЙНАЯ СИНГУЛЯРНОСТЬ (на базе физики TON 618 + жёсткой волокнистой плазмы Квазара 3C 273, 60 FPS) */
      var binRig = new THREE.Group(); binRig.position.set(0, 0.14, 0); constGroup.add(binRig);

      var binMat = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec2 vUv; uniform float uT;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
          'float fbm(vec2 p){ return 0.64 * n(p) + 0.36 * n(p * 2.18 + 1.9); }',
          '/* Генератор реалистичной чёрной дыры по канону TON 618 + волокна и прогары Квазара */',
          'vec4 renderBH(vec2 uv, vec2 center, float R, float tilt, float dirSign, vec3 cEdge, vec3 cMid, vec3 cHot, float time){',
          '  float ct = cos(tilt), st = sin(tilt);',
          '  vec2 p = mat2(ct, -st, st, ct) * (uv - center);',
          '  float r = length(p); float ang = atan(p.y, p.x);',
          '  float shadow = smoothstep(R + 0.003, R - 0.003, r);',
          '  float innerRim = exp(-pow((r - R + 0.002) * 320.0, 2.0)) * 0.9;',
          '  vec3 holeCol = vec3(0.008, 0.008, 0.012) + cHot * 0.45 * innerRim;',
          '  /* Купол гравитационного линзирования сверху и петля снизу (как у TON 618) */',
          '  float flare = 1.0 + 1.55 * pow(abs(p.x / (R * 6.5)), 1.55);',
          '  float topR = length(vec2(p.x * 0.94, p.y * flare));',
          '  float botR = length(vec2(p.x * 0.96, (p.y + R * 0.05) * (1.0 + 1.85 * pow(abs(p.x / (R * 6.5)), 1.55))));',
          '  float flowW = fbm(vec2(p.x * 9.0 - time * 1.4 * dirSign, (p.y + R * 0.25) * 32.0));',
          '  float silk = 0.72 + 0.28 * fbm(vec2(ang * 7.0 - time * 1.8 * dirSign, (topR - R) * 95.0 + flowW * 2.5));',
          '  float topArch = smoothstep(R - 0.002, R + 0.004, topR) * exp(-max(0.0, topR - R) * (17.5 / (R * 6.5))) * smoothstep(-R * 0.28, R * 0.16, p.y) * smoothstep(R * 4.6, 0.0, abs(p.x));',
          '  float botArch = smoothstep(R - 0.002, R + 0.004, botR) * exp(-max(0.0, botR - R) * (21.0 / (R * 6.5))) * smoothstep(-R * 0.25, -R * 0.65, p.y) * smoothstep(R * 3.4, 0.0, abs(p.x)) * 0.85;',
          '  /* Наклонный аккреционный диск с жёсткими волокнами и тёмными прогарами Квазара (передняя часть режет низ сферы!) */',
          '  vec2 dUv = vec2(p.x * 0.72, (p.y + R * 0.30) * 4.1);',
          '  float dR = length(dUv); float dAng = atan(dUv.y, dUv.x);',
          '  float spU = dAng + log(max(dR, 0.03)) * 4.8 - time * 1.9 * dirSign;',
          '  float fibers = pow(1.0 - abs(fbm(vec2(cos(spU) * 4.5 + dR * 22.0, sin(spU) * 4.5 + dR * 44.0)) * 2.0 - 1.0), 2.6);',
          '  float billow = smoothstep(0.22, 0.88, fbm(vec2(p.x * 11.0 - time * 1.5 * dirSign, (p.y + R * 0.30) * 58.0 + flowW * 2.2)));',
          '  float rifts  = smoothstep(0.52, 0.86, fbm(vec2(p.x * 9.5 - time * 1.1 * dirSign, (p.y + R * 0.30) * 48.0 + 1.9))) * 0.68;',
          '  float dEnv = smoothstep(R * 0.68, R * 0.92, dR) * pow(smoothstep(R * 5.6, R * 0.95, dR), 1.35) * (billow * 0.6 + fibers * 0.95) * (1.0 - rifts);',
          '  /* Передняя полоса диска перекрывает нижнюю треть сферы (физическая окклюзия как у TON 618) */',
          '  float frontVis = mix(1.0 - shadow, 1.0, smoothstep(-R * 0.08, -R * 0.30, p.y));',
          '  float dMask = dEnv * frontVis;',
          '  float aHeat = exp(-max(0.0, topR - R) * (16.5 / (R * 6.5)));',
          '  float dHeat = exp(-max(0.0, dR - R * 0.82) * (5.2 / (R * 6.5)));',
          '  float doppler = 1.0 - 0.18 * clamp((p.x / (R * 4.0)) * dirSign, -1.0, 1.0);',
          '  vec3 aCol = mix(cMid, cHot, pow(aHeat, 1.1)) * (topArch + botArch) * silk * 2.15;',
          '  vec3 dCol = mix(cEdge, cMid, pow(dHeat, 0.82)) * dMask * 1.65 + cHot * pow(dHeat, 1.45) * dMask * 1.55;',
          '  vec3 light = (aCol * (1.0 - shadow) + dCol) * doppler;',
          '  float frontOcc = clamp(dMask * 2.1, 0.0, 1.0);',
          '  vec3 col = holeCol * shadow * (1.0 - frontOcc) + light;',
          '  float a = clamp(shadow * 0.99 + length(light) * 1.25, 0.0, 1.0);',
          '  return vec4(col, a);',
          '}',
          'void main(){',
          '  vec2 uv = vUv * vec2(1.78, 1.0);',
          '  /* Лёгкий орбитальный танец пары без разлёта из кадра */',
          '  float wob = sin(uT * 0.42) * 0.022;',
          '  vec2 c1 = vec2(-0.27, 0.02 + wob);',
          '  vec2 c2 = vec2( 0.31, 0.09 - wob);',
          '  if (length(uv - c1) > 1.15 && length(uv - c2) > 1.05) discard;',
          '  /* Левая сверхмассивная дыра: раскалённая огненно-золотая палитра Квазара/TON 618 */',
          '  vec4 bh1 = renderBH(uv, c1, 0.132, -0.22, 1.0, vec3(0.32, 0.08, 0.02), vec3(0.96, 0.54, 0.18), vec3(1.0, 0.96, 0.88), uT);',
          '  /* Правая дыра-компаньон: ледяная сине-голубая релятивистская плазма */',
          '  vec4 bh2 = renderBH(uv, c2, 0.102,  0.16, -1.0, vec3(0.06, 0.18, 0.42), vec3(0.38, 0.72, 1.00), vec3(0.88, 0.96, 1.00), uT * 1.15);',
          '  /* Агрессивный приливной ударный вихрь-перешеек в точке столкновения дисков */',
          '  vec2 midP = uv - vec2(0.03, 0.05);',
          '  float shockStrands = pow(1.0 - abs(fbm(vec2(midP.x * 16.0 - uT * 2.8, midP.y * 28.0)) * 2.0 - 1.0), 2.8);',
          '  float shockEnv = exp(-pow(midP.x / 0.16, 2.0)) * exp(-pow((midP.y - sin(midP.x * 12.0) * 0.03) / 0.085, 2.0));',
          '  float noHoles = (1.0 - smoothstep(0.134, 0.128, length(uv - c1))) * (1.0 - smoothstep(0.104, 0.098, length(uv - c2)));',
          '  vec3 shockCol = mix(vec3(1.0, 0.62, 0.24), vec3(0.55, 0.84, 1.0), smoothstep(-0.10, 0.10, midP.x)) * shockEnv * (0.45 + 1.45 * shockStrands) * noHoles;',
          '  float edgeVig = smoothstep(1.78, 1.15, abs(uv.x)) * smoothstep(1.0, 0.65, abs(uv.y)); vec3 finalCol = (bh1.rgb + bh2.rgb + shockCol) * edgeVig;',
          '  float alpha = clamp(max(bh1.a, bh2.a) + length(shockCol) * 1.2, 0.0, 1.0);',
          '  gl_FragColor = vec4(finalCol, alpha);',
          '}'
        ].join('\n')
      });
      var binPlane = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 9.8), binMat);
      binPlane.position.set(0, 0.14, 0.05);
      binRig.add(binPlane);

      easterAnim = function(t){
        binMat.uniforms.uT.value = t;
      };
    
    } else if (b.id === 'RIGEL'){
      var rigel = makePlasmaStar(0.84, 0x2b65c4, 0xeef7ff, 1.3);
      rigel.position.set(-0.25, 0.42, 0); constGroup.add(rigel);
      var corR = new THREE.Sprite(new THREE.SpriteMaterial({map:gCore, color:0x7fb8ff, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false}));
      corR.position.copy(rigel.position); corR.scale.set(7.4, 7.4, 1); constGroup.add(corR);

      var wTex = softTex([[0,'rgba(75,150,255,0.34)'],[0.42,'rgba(35,85,185,0.14)'],[1,'rgba(0,0,0,0)']], 256);
      var clouds = [[-1.8,0.9,-0.6,5.8,3.2,0.35],[1.9,0.2,-0.8,6.2,3.4,-0.28],[0.2,-0.7,-0.5,5.4,2.8,0.15],[-0.8,-0.9,-0.9,4.6,2.4,-0.45]].map(function(c){
        var sp = new THREE.Sprite(new THREE.SpriteMaterial({map:wTex, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false}));
        sp.position.set(c[0], c[1], c[2]); sp.scale.set(c[3], c[4], 1); sp.material.rotation = c[5]; constGroup.add(sp); return sp;
      });
      var stC = 2800, stP = new Float32Array(stC*3), stM = new Float32Array(stC*3);
      for (var k=0; k<stC; k++){
        var u = Math.random()*2-1, th = Math.random()*Math.PI*2, rad = 1.05 + Math.pow(Math.random(),1.4)*2.6;
        stM[k*3] = Math.sqrt(1-u*u)*Math.cos(th)*rad; stM[k*3+1] = Math.sqrt(1-u*u)*Math.sin(th)*rad*0.72; stM[k*3+2] = u*rad;
      }
      var stG = new THREE.BufferGeometry(); stG.setAttribute('position', new THREE.BufferAttribute(stP, 3));
      constGroup.add(new THREE.Points(stG, new THREE.PointsMaterial({map:starDotTex, color:0x9fd0ff, size:0.075, transparent:true, opacity:0.65, blending:THREE.AdditiveBlending, depthWrite:false})));

      easterAnim = function(t){
        rigel.material.uniforms.uT.value = t * 1.3;
        var cs = 7.4 + Math.sin(t * 2.8) * 0.38; corR.scale.set(cs, cs, 1);
        clouds.forEach(function(sp, idx){ sp.material.rotation += 0.0018 * (idx%2===0?1:-1); });
        var pa = stG.attributes.position.array;
        for (var k=0; k<stC; k++){
          var a = t * 0.14;
          pa[k*3] = -0.25 + stM[k*3]*Math.cos(a) - stM[k*3+2]*Math.sin(a);
          pa[k*3+1] = 0.42 + stM[k*3+1];
          pa[k*3+2] = stM[k*3]*Math.sin(a) + stM[k*3+2]*Math.cos(a);
        }
        stG.attributes.position.needsUpdate = true;
      };
    } else {
      /* 4. TON 618 (УЛЬТА): широкая панорама во весь экран, ультра-детализация шёлковых нитей и полыхания потока, фактурный Млечный Путь */
      var tonRig = new THREE.Group(); tonRig.position.set(0, 0.25, 0); constGroup.add(tonRig);

      var mwGroup = new THREE.Group(); mwGroup.position.set(0, 0.08, -3.6); mwGroup.rotation.z = -0.58; tonRig.add(mwGroup);
      var mwMat = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec2 vUv; uniform float uT;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
          'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<3;i++){ v+=a*n(p); p*=2.12; a*=0.5; } return v; }',
          'void main(){',
          '  vec2 p = vUv * vec2(2.6, 1.0);',
          '  float band = exp(-pow(p.y * 2.3, 2.0)) * smoothstep(2.6, 0.4, abs(p.x));',
          '  float cloud = fbm(vec2(p.x * 3.8 + 1.2, p.y * 4.5));',
          '  float detail = fbm(vec2(p.x * 9.5 - 2.1, p.y * 11.0));',
          '  float rift = smoothstep(0.36, 0.74, fbm(vec2(p.x * 5.2 + 0.7, p.y * 7.5))) * exp(-pow((p.y + sin(p.x * 1.8) * 0.08) * 5.5, 2.0));',
          '  float glow = band * smoothstep(0.18, 0.85, cloud * 0.65 + detail * 0.35) * (1.0 - rift * 0.88);',
          '  vec3 col = mix(vec3(0.32, 0.22, 0.18), vec3(0.88, 0.74, 0.62), detail) * glow * 1.35;',
          '  gl_FragColor = vec4(col, clamp(glow * 1.2, 0.0, 0.92));',
          '}'
        ].join('\n')
      });
      mwGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(24.0, 7.2), mwMat));

      var mwCnt = 11000, mwPos = new Float32Array(mwCnt*3), mwCol = new Float32Array(mwCnt*3);
      for (var m=0; m<mwCnt; m++){
        var x = (Math.random() - 0.5) * 24.5, y = (Math.random() + Math.random() - 1.0) * 1.35;
        if (Math.abs(y) < 0.22 && Math.sin(x * 1.6) > -0.25 && m % 5 !== 0) y += (y >= 0 ? 0.38 : -0.38);
        mwPos[m*3] = x; mwPos[m*3+1] = y; mwPos[m*3+2] = (Math.random() - 0.5) * 1.0;
        var warm = (m % 3 !== 0), br = 0.45 + Math.random() * 0.55;
        mwCol[m*3] = (warm ? 1.0 : 0.88) * br; mwCol[m*3+1] = (warm ? 0.85 : 0.92) * br; mwCol[m*3+2] = (warm ? 0.70 : 1.0) * br;
      }
      var mwGeo = new THREE.BufferGeometry(); mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3)); mwGeo.setAttribute('color', new THREE.BufferAttribute(mwCol, 3));
      mwGroup.add(new THREE.Points(mwGeo, new THREE.PointsMaterial({ map: starDotTex, size: 0.072, vertexColors: true, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false })));
      var singMat = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: [
          'varying vec2 vUv; uniform float uT;',
          'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
          'float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<3;i++){ v+=a*n(p); p*=2.12; a*=0.5; } return v; }',
          'void main(){',
          '  vec2 uv = vUv * vec2(1.78, 1.0);',
          '  float ca = cos(-0.18), sa = sin(-0.18);',
          '  vec2 p = vec2(ca*uv.x - sa*uv.y, sa*uv.x + ca*uv.y);',
          '  float R = 0.152; float r = length(p); float ang = atan(p.y, p.x);',
          '  float shadow = smoothstep(R + 0.003, R - 0.003, r);',
          '  float innerRim = exp(-pow((r - R + 0.0025) * 290.0, 2.0)) * 0.95;',
          '  vec3 holeCol = vec3(0.01, 0.01, 0.014) + vec3(0.62, 0.50, 0.42) * innerRim;',
          '  /* Собранный плотный купол над дырой и симметричная дуга снизу (без раздувания и без зебровых sin-полос) */',
          '  float flare = 1.0 + 1.65 * pow(abs(p.x), 1.6);',
          '  float topR = length(vec2(p.x * 0.94, p.y * flare));',
          '  float botR = length(vec2(p.x * 0.96, (p.y + 0.008) * (1.0 + 2.0 * pow(abs(p.x), 1.6))));',
          '  float flowWarp = fbm(vec2(p.x * 5.0 - uT * 1.1, (p.y + 0.04) * 20.0));',
          '  float silkArch = 0.78 + 0.22 * fbm(vec2(ang * 6.5 - uT * 1.5, (topR - R) * 72.0 + flowWarp * 2.5));',
          '  /* Живое полыхание по дугам без резких полос */',
          '  float blaze1 = pow(max(0.0, sin(ang * 2.0 - uT * 2.2 + r * 14.0)), 4.0) * 0.35;',
          '  float blaze2 = pow(max(0.0, sin(ang * 3.0 + uT * 1.6 - r * 20.0 + flowWarp * 2.5)), 5.0) * 0.25;',
          '  float shimmer = 0.88 + blaze1 + blaze2;',
          '  float topArch = smoothstep(R - 0.002, R + 0.005, topR) * exp(-max(0.0, topR - R) * 16.5) * smoothstep(-0.045, 0.025, p.y) * smoothstep(0.68, 0.0, abs(p.x));',
          '  float botArch = smoothstep(R - 0.002, R + 0.005, botR) * exp(-max(0.0, botR - R) * 19.5) * smoothstep(-0.04, -0.10, p.y) * smoothstep(0.48, 0.0, abs(p.x)) * 0.88;',
          '  /* Широкий шёлковый аккреционный диск (сплошной поток без зебры) */',
          '  vec2 dUv = vec2(p.x * 0.68, (p.y + 0.048) * 4.15);',
          '  float dR = length(dUv); float dAng = atan(dUv.y, dUv.x);',
          '  float spiralU = dAng + log(max(dR, 0.05)) * 4.0 - uT * 1.5;',
          '  float dSilk = 0.74 + 0.26 * fbm(vec2(cos(spiralU) * 3.6 + dR * 14.0, sin(spiralU) * 3.6 + dR * 32.0));',
          '  float dStreaks = 0.80 + 0.20 * fbm(vec2(p.x * 10.0 - uT * 1.35, (p.y + 0.048) * 58.0 + flowWarp * 2.2));',
          '  float darkVeins = smoothstep(0.60, 0.88, fbm(vec2(p.x * 7.5 - uT * 0.85, (p.y + 0.048) * 44.0 + 1.7))) * smoothstep(0.20, 0.58, dR) * 0.36;',
          '  float diskEnv = smoothstep(0.102, 0.138, dR) * pow(smoothstep(1.16, 0.14, dR), 1.40) * dSilk * dStreaks * (1.0 - darkVeins) * shimmer;',
          '  float frontVis = mix(1.0 - shadow, 1.0, smoothstep(-0.014, -0.048, p.y));',
          '  float diskMask = diskEnv * frontVis;',
          '  float archHeat = exp(-max(0.0, topR - R) * 16.0); float diskHeat = exp(-max(0.0, dR - 0.12) * 4.5);',
          '  float doppler = 1.0 - 0.16 * clamp(p.x * 1.2, -1.0, 1.0);',
          '  vec3 cBronze = vec3(0.46, 0.21, 0.13); vec3 cPeach = vec3(0.96, 0.68, 0.44); vec3 cCream = vec3(1.0, 0.97, 0.91);',
          '  vec3 archCol = mix(cPeach, cCream, pow(archHeat, 1.05)) * (topArch + botArch) * silkArch * shimmer * 2.45;',
          '  vec3 diskCol = mix(cBronze, cPeach, pow(diskHeat, 0.80)) * diskMask * 1.65 + cCream * pow(diskHeat, 1.38) * diskMask * 1.65;',
          '  vec3 light = (archCol * (1.0 - shadow) + diskCol) * doppler;',
          '  float frontOcc = clamp(diskMask * 2.0, 0.0, 1.0);',
          '  vec3 finalCol = holeCol * shadow * (1.0 - frontOcc) + light;',
          '  gl_FragColor = vec4(finalCol, clamp(shadow * 0.99 + length(light) * 1.25, 0.0, 1.0));',
          '}'
        ].join('\n')
      });
      var singPlane = new THREE.Mesh(new THREE.PlaneGeometry(19.5, 11.0), singMat);
      singPlane.position.z = 0.05; tonRig.add(singPlane);

      var tCnt = 18000, tPos = new Float32Array(tCnt*3), tCol = new Float32Array(tCnt*3), tMeta = new Float32Array(tCnt*4);
      for (var i=0; i<tCnt; i++){
        var rNorm = Math.pow(Math.random(), 1.35), r = 1.25 + rNorm * 5.2, ang = Math.random() * Math.PI * 2;
        tMeta[i*4] = r; tMeta[i*4+1] = ang; tMeta[i*4+2] = 2.5 / Math.pow(r, 0.58); tMeta[i*4+3] = (Math.random() - 0.5) * (0.02 + rNorm * 0.16);
        var heat = Math.pow(1.0 - rNorm, 1.45);
        tCol[i*3] = 0.98; tCol[i*3+1] = 0.64 + 0.34 * heat; tCol[i*3+2] = 0.40 + 0.54 * heat;
      }
      var tGeo = new THREE.BufferGeometry(); tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3)); tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));
      var tPts = new THREE.Points(tGeo, new THREE.PointsMaterial({ map: starDotTex, size: 0.048, vertexColors: true, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false }));
      tPts.rotation.z = 0.18; tPts.position.z = 0.02; tonRig.add(tPts);

      easterAnim = function(t, dt){
        singMat.uniforms.uT.value = t; mwMat.uniforms.uT.value = t;
        mwGroup.rotation.z = -0.58 + Math.sin(t * 0.08) * 0.012;
        var pa = tGeo.attributes.position.array;
        for (var i=0; i<tCnt; i++){
          tMeta[i*4+1] -= dt * tMeta[i*4+2];
          var r = tMeta[i*4], a = tMeta[i*4+1], x = Math.cos(a) * r * 1.24, z = Math.sin(a) * r;
          pa[i*3] = x; pa[i*3+1] = tMeta[i*4+3] - z * 0.22; pa[i*3+2] = z * 0.96;
        }
        tGeo.attributes.position.needsUpdate = true;
      };
    }

    constGroup.position.copy(flyTarget.pos); constGroup.visible = true;
    loreCard.style.background = 'transparent'; loreCard.style.border = 'none'; loreCard.style.backdropFilter = 'none';
    loreCard.style.bottom = '5.5vh'; loreCard.style.width = '580px'; loreCard.style.textAlign = 'center'; loreCard.style.alignItems = 'center';
    loreCard.style.textShadow = '0 0 22px rgba(0,0,0,1), 0 0 10px rgba(0,0,0,0.9)';
    document.getElementById('lore-back').style.alignSelf = 'center';
    document.getElementById('lore-tag').textContent = b.tag; document.getElementById('lore-title').textContent = b.title;
    document.getElementById('lore-text').textContent = b.text; loreCard.style.display = 'flex';
  }

  var raycaster = new THREE.Raycaster(), mouse = new THREE.Vector2();
  window.addEventListener('mousemove', function(e){
    if (flyTarget) return; mouse.x = (e.clientX / innerWidth)*2 - 1; mouse.y = -(e.clientY / innerHeight)*2 + 1;
    raycaster.setFromCamera(mouse, window.camera); document.body.style.cursor = raycaster.intersectObjects(beacons).length ? 'pointer' : 'default';
  });
  window.addEventListener('click', function(e){
    if (flyTarget || e.target.closest('button') || e.target.closest('input') || e.target.closest('#settings-pop') || e.target.closest('#chat-drawer')) return;
    mouse.x = (e.clientX / innerWidth)*2 - 1; mouse.y = -(e.clientY / innerHeight)*2 + 1;
    raycaster.setFromCamera(mouse, window.camera); var hits = raycaster.intersectObjects(beacons);
    if (hits.length){
      var hit = hits[0].object, wp = new THREE.Vector3(); hit.getWorldPosition(wp);
      window._isWarping = true; hit.visible = false; flyTarget = { obj: hit, pos: wp, returning: false, shown: false, warp: 0 };
      uiMain.style.opacity = '0'; uiMain.style.transition = 'opacity 0.45s';
    }
  });
  window.addEventListener('touchstart', function(e){
    if (flyTarget || !e.touches || !e.touches.length) return;
    var touch = e.touches[0];
    mouse.x = (touch.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(touch.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, window.camera);
    var hits = raycaster.intersectObjects(beacons);
    if (hits.length){
      var hit = hits[0].object, wp = new THREE.Vector3(); hit.getWorldPosition(wp);
      window._isWarping = true; hit.visible = false; flyTarget = { obj: hit, pos: wp, returning: false, shown: false, warp: 0 };
      uiMain.style.opacity = '0'; uiMain.style.transition = 'opacity 0.45s';
    }
  }, { passive: true });
  document.getElementById('lore-back').onclick = function(){ if (!flyTarget) return; loreCard.style.display = 'none'; constGroup.visible = false; scene.traverse(function(o){ if (o.userData && o.userData._wasVis !== undefined) { o.visible = o.userData._wasVis; delete o.userData._wasVis; } }); flyTarget.returning = true; };

  var prevT = performance.now() * 0.001;
  function animSpace(){
    requestAnimationFrame(animSpace);
    var t = performance.now() * 0.001, dt = Math.min(t - prevT, 0.05); prevT = t; veilLiveMat.uniforms.uT.value = t;
    var arr = sg.attributes.position.array, speedMult = (flyTarget && !flyTarget.returning && !flyTarget.shown) ? 26.0 : (flyTarget && flyTarget.returning ? 18.0 : 1.0);
    for (var i = 0; i < stCnt; i++){
      arr[i*3] -= dt * 0.35 * speedMult; arr[i*3+1] -= dt * 0.14 * speedMult; arr[i*3+2] += dt * 3.2 * speedMult;
      if (arr[i*3+2] > 2.5){ arr[i*3+2] = -90 - Math.random()*12; arr[i*3] = (Math.random()*2 - 1)*65; arr[i*3+1] = (Math.random()*2 - 1)*40; }
    }
    sg.attributes.position.needsUpdate = true;

    var retDist = (flyTarget && flyTarget.returning) ? window.camera.position.distanceTo(baseCamPos) : 0.0;
    var targetWarp = (flyTarget && ((!flyTarget.returning && !flyTarget.shown) || (flyTarget.returning && retDist > 4.2))) ? 1.0 : 0.0;
    if (flyTarget){
      flyTarget.warp += (targetWarp - flyTarget.warp) * (1 - Math.exp(-dt * 5.0));
      var wLevel = flyTarget.warp; warpMat.opacity = wLevel * 0.85;
      var wa = warpGeo.attributes.position.array;
      for (var w=0; w<warpCnt; w++){
        warpBase[w*3+2] += dt * 115.0 * (0.2 + wLevel);
        if (warpBase[w*3+2] > 4.0) warpBase[w*3+2] = -92 - Math.random()*15;
        var streak = 14.0 * wLevel;
        wa[w*6] = warpBase[w*3]; wa[w*6+1] = warpBase[w*3+1]; wa[w*6+2] = warpBase[w*3+2];
        wa[w*6+3] = warpBase[w*3]; wa[w*6+4] = warpBase[w*3+1]; wa[w*6+5] = warpBase[w*3+2] - streak;
      }
      warpGeo.attributes.position.needsUpdate = true;
      warpLines.position.copy(window.camera.position); warpLines.quaternion.copy(window.camera.quaternion);
      var targetFov = baseFov + 46.0 * wLevel;
      if (Math.abs(window.camera.fov - targetFov) > 0.05){ window.camera.fov += (targetFov - window.camera.fov) * 0.18; window.camera.updateProjectionMatrix(); }
    } else {
      warpMat.opacity = 0;
      if (Math.abs(window.camera.fov - baseFov) > 0.02){ window.camera.fov += (baseFov - window.camera.fov) * 0.14; window.camera.updateProjectionMatrix(); }
    }

    if (!flyTarget){
      spaceGroup.rotation.z = Math.sin(t * 0.045) * 0.03;
      window.camera.position.set(0, 0, baseCamPos.z); window.camera.rotation.set(0, 0, 0);
      beacons.forEach(function(s){
        s.position.x -= dt * 0.35; s.position.y -= dt * 0.14; s.position.z += dt * 3.2;
        if (s.position.z > -4 || Math.abs(s.position.x) > 36){ s.position.set((Math.random()*2 - 1)*26, (Math.random()*2 - 1)*14, -75 - Math.random()*15); }
        var u = s.userData, p = 0.5 + 0.5 * Math.sin(t * u.sp + u.ph), sc = u.base * (0.55 + 0.65 * p);
        s.scale.set(sc, sc, 1); s.material.opacity = 0.45 + 0.55 * p;
      });
    } else if (!flyTarget.returning){
      var dest = flyTarget.pos.clone().add(new THREE.Vector3(0, -0.4, 6.5));
      window.camera.position.lerp(dest, 1 - Math.exp(-dt * 2.2)); curLook.lerp(flyTarget.pos, 1 - Math.exp(-dt * 2.5)); window.camera.lookAt(curLook);
      if (constGroup.visible && easterAnim) easterAnim(t, dt);
      if (!flyTarget.shown && window.camera.position.distanceTo(dest) < 0.85){ flyTarget.shown = true; showConstellation(flyTarget.obj.userData); }
    } else {
      window.camera.position.lerp(baseCamPos, 1 - Math.exp(-dt * 2.4)); curLook.lerp(baseLook, 1 - Math.exp(-dt * 2.6)); window.camera.lookAt(curLook);
      var dHome = window.camera.position.distanceTo(baseCamPos);
      if (dHome < 1.6 && uiMain.style.opacity !== '1') { uiMain.style.transition = 'opacity 0.65s ease'; uiMain.style.opacity = '1'; }
      if (dHome < 0.04){
        window.camera.position.copy(baseCamPos); window.camera.lookAt(baseLook);
        window._isWarping = false; flyTarget.obj.visible = true; flyTarget = null;
      }
    }
  }
  animSpace();
})();


































































