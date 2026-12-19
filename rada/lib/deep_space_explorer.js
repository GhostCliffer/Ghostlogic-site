(function(){
  if (window._deepSpaceV2) return;
  window._deepSpaceV2 = true;
  window._infiniteSpaceActive = true;

  var spaceGroup = new THREE.Group();
  if (window.scene) window.scene.add(spaceGroup);

  var baseZ = (typeof CAMZ !== 'undefined') ? CAMZ : 3.83;
  var camTarget = new THREE.Vector3(0, 0, baseZ);
  var camCurrent = new THREE.Vector3(0, 0, baseZ);
  var isDragging = false, lastMX = 0, lastMY = 0;

  var topLeft = document.getElementById('top-left');
  var navHud = document.createElement('div');
  navHud.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-left:10px;padding:4px 10px;border:1px solid rgba(255,212,121,0.4);background:rgba(10,16,28,0.85);font-size:10px;letter-spacing:1.5px;color:#ffe4a8;';
  var sectorLbl = document.createElement('span');
  var homeBtn = document.createElement('button');
  homeBtn.textContent = 'СКРЫТЬ ЯДРО';
  homeBtn.style.cssText = 'pointer-events:auto;position:relative;z-index:20;background:rgba(255,212,121,0.2);border:1px solid rgba(255,212,121,0.55);color:#fff;font-family:inherit;font-size:9px;padding:2px 7px;cursor:pointer;';
  navHud.appendChild(sectorLbl); navHud.appendChild(homeBtn);
  if (topLeft) topLeft.appendChild(navHud);

  var scanHud = document.createElement('div');
  scanHud.style.cssText = 'position:fixed;bottom:14vh;left:50%;transform:translateX(-50%);pointer-events:none;z-index:12;padding:8px 18px;border:1px solid rgba(145,205,255,0.45);background:rgba(6,12,24,0.88);text-align:center;opacity:0;transition:opacity 0.35s;';
  var scanTitle = document.createElement('div');
  scanTitle.style.cssText = 'font-size:12px;font-weight:700;letter-spacing:2.5px;color:#eef7ff;';
  var scanSub = document.createElement('div');
  scanSub.style.cssText = 'font-size:10px;letter-spacing:1.5px;color:#8cc4f5;margin-top:3px;';
  scanHud.appendChild(scanTitle); scanHud.appendChild(scanSub);
  document.body.appendChild(scanHud);

  var coreVisible = true;
  window.window.radaCoreNodes = window.window.radaCoreNodes || [];
  if (window.window.radaCoreNodes.length === 0 && window.scene) {
    window.scene.children.forEach(function(ch){
      if (ch === spaceGroup || ch === window.camera) return;
      if (ch.userData && (ch.userData.isStarWind || ch.userData.isCosmos || ch.userData.isDeepSpace)) return;
      if (ch.type === 'Points') {
        var c = (ch.geometry && ch.geometry.attributes && ch.geometry.attributes.position) ? ch.geometry.attributes.position.count : 0;
        if (c >= 7000 || c === 1600) return;
      }
      window.window.radaCoreNodes.push(ch);
    });
  }
  function setCoreVisibility(vis){
    coreVisible = vis;
    homeBtn.textContent = coreVisible ? 'СКРЫТЬ ЯДРО' : 'ПОКАЗАТЬ ЯДРО';
    homeBtn.style.background = coreVisible ? 'rgba(255,212,121,0.18)' : 'rgba(110,243,255,0.28)';
    homeBtn.style.borderColor = coreVisible ? 'rgba(255,212,121,0.55)' : 'rgba(110,243,255,0.75)';
    if (!window.scene) return;
    window.scene.children.forEach(function(ch){
      // Скрываем/показываем только сферу ядра и 3 орбиты, не трогая глубокий космос, камеру и жезл
      if (ch !== spaceGroup && ch.type !== 'Camera' && ch.type !== 'PerspectiveCamera') {
        if (ch.type === 'Points' || ch.type === 'Line' || ch.type === 'LineLoop' || ch.type === 'Group') {
          if (ch.position.length() < 0.2) ch.visible = coreVisible;
        }
      }
    });
  }
  function returnHome(){
    var bz = (typeof getCamZ === 'function') ? getCamZ() : ((typeof CAMZ !== 'undefined') ? CAMZ : 3.83);
    camTarget.set(0, 0, bz);
    if (!coreVisible) setCoreVisibility(true);
  }
  homeBtn.onclick = function(){ setCoreVisibility(!coreVisible); };

  window.addEventListener('wheel', function(e){
    if (window._isWarping) return;
    var dir = (e.deltaY < 0) ? -1 : 1;
    var step = Math.max(0.55, Math.min(9.0, Math.abs(camTarget.z) * 0.16 + 0.65));
    camTarget.z += dir * step;
  }, { passive: true });

  window.addEventListener('mousedown', function(e){
    if (e.button === 0 && !window._isWarping && e.target && e.target.tagName === 'CANVAS') {
      isDragging = true; lastMX = e.clientX; lastMY = e.clientY;
    }
  });
  window.addEventListener('mousemove', function(e){
    if (!isDragging || window._isWarping) return;
    var panScale = 0.0085 * Math.max(0.85, Math.min(7.5, Math.abs(camCurrent.z) * 0.22 + 0.85));
    camTarget.x -= (e.clientX - lastMX) * panScale;
    camTarget.y += (e.clientY - lastMY) * panScale;
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener('mouseup', function(){ isDragging = false; });

  window.addEventListener('touchstart', function(e){
    if (!window._isWarping && e.touches && e.touches.length === 1 && e.target && e.target.tagName === 'CANVAS') {
      isDragging = true; lastMX = e.touches[0].clientX; lastMY = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchmove', function(e){
    if (isDragging && !window._isWarping && e.touches && e.touches.length === 1) {
      camTarget.x -= (e.touches[0].clientX - lastMX) * 0.014;
      camTarget.y += (e.touches[0].clientY - lastMY) * 0.014;
      lastMX = e.touches[0].clientX; lastMY = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchend', function(){ isDragging = false; }, { passive: true });
  window.addEventListener('dblclick', function(e){ if (e.target && e.target.tagName === 'CANVAS' && !window._isWarping) returnHome(); });

  function hash3(x, y, z){ var n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123; return n - Math.floor(n); }
  var GLSL_NOISE = 'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);} float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<3;i++){v+=a*n2(p);p*=2.04;a*=0.5;}return v;}';

  function buildCosmicAnomaly(cls, seed, pos){
    var g = new THREE.Group();
    g.position.copy(pos);
    g.scale.setScalar(2.4 + hash3(seed, 1, 2) * 2.2);
    g.rotation.set((hash3(seed,3,4)-0.5)*0.7, (hash3(seed,5,6)-0.5)*0.9, (hash3(seed,7,8)-0.5)*0.8);

    var u = { uT: { value: hash3(seed, 9, 10) * 100.0 }, uHue: { value: hash3(seed, 11, 12) } };
    var vtx = 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

    if (cls === 'QUASAR') {
      var m1 = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: vtx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue;' + GLSL_NOISE + 'void main(){ vec2 p=vec2(vUv.x,vUv.y*2.7); float r=length(p); if(r>1.0)discard; float a=atan(p.y,p.x); float turb=fbm(vec2(r*6.0-uT*0.7, a*2.5+r*5.0)); float dust=smoothstep(0.35,0.75,fbm(vec2(r*9.0+uT*0.3, a*4.0))); float rings=0.5+0.5*sin(r*24.0-uT*2.2+turb*4.5); float core=exp(-r*7.5)*1.4; float disk=smoothstep(1.0,0.06,r)*(0.35+0.65*rings*turb)*(1.0-dust*0.45); vec3 c1=mix(vec3(1.0,0.68,0.3),vec3(0.42,0.82,1.0),uHue); vec3 col=mix(c1,vec3(1.0,0.98,0.95),clamp(core+disk*0.4,0.0,1.0)); gl_FragColor=vec4(col, clamp(disk*0.9+core,0.0,1.0)); }'
      });
      var m2 = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: vtx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue;' + GLSL_NOISE + 'void main(){ float y=abs(vUv.y); float x=abs(vUv.x); float w=mix(0.02,0.22,pow(y,0.85)); if(x>w)discard; float knots=fbm(vec2(y*10.0-uT*3.5, x*12.0)); float beam=smoothstep(w,0.0,x)*smoothstep(1.0,0.0,y)*(0.6+0.6*knots); vec3 c=mix(vec3(0.5,0.84,1.0),vec3(0.95,0.72,1.0),uHue); gl_FragColor=vec4(c*1.25, beam*0.85); }'
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), m1));
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6.8), m2));
    } else if (cls === 'TON_BH') {
      var mBh = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: vtx, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue;' + GLSL_NOISE + 'void main(){ float r=length(vUv); if(r>1.0)discard; float sh=smoothstep(0.20,0.23,r); float pRing=exp(-pow((r-0.235)*38.0,2.0))*1.5; vec2 d=vec2(vUv.x,vUv.y*3.6); float dr=length(d); float a=atan(d.y,d.x); float doppler=mix(1.35,0.45,smoothstep(-0.7,0.7,vUv.x)); float turb=fbm(vec2(dr*12.0-uT*1.6, a*3.0+dr*7.0)); float disk=smoothstep(0.98,0.21,dr)*smoothstep(0.18,0.25,dr)*(0.45+0.75*turb)*doppler; float arch=exp(-pow((length(vec2(vUv.x,abs(vUv.y)*1.25))-0.36)*14.0,2.0))*smoothstep(0.0,0.18,abs(vUv.y))*0.75; vec3 cWarm=mix(vec3(1.0,0.72,0.34),vec3(0.65,0.88,1.0),uHue); vec3 col=mix(cWarm,vec3(1.0,0.98,0.96),clamp(doppler*0.45,0.0,0.85))*(disk+arch+pRing); gl_FragColor=vec4(col*sh, clamp((disk+arch+pRing)*sh+(1.0-sh)*0.96,0.0,1.0)); }'
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), mBh));
    } else if (cls === 'BINARY') {
      var mBin = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: vtx, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue;' + GLSL_NOISE + 'void main(){ float r=length(vUv); if(r>1.0)discard; float ang=uT*0.9; vec2 p1=vec2(cos(ang),sin(ang))*0.24; vec2 p2=-p1; float d1=length(vUv-p1); float d2=length(vUv-p2); float sh=smoothstep(0.11,0.135,d1)*smoothstep(0.11,0.135,d2); float r1=exp(-pow((d1-0.14)*34.0,2.0)); float r2=exp(-pow((d2-0.14)*34.0,2.0)); float a=atan(vUv.y,vUv.x)-ang; float spiral=fbm(vec2(r*8.0-uT*1.8, sin(a*2.0+r*9.0)*2.5)); float bridge=smoothstep(0.85,0.12,r)*spiral; vec3 c1=vec3(1.0,0.74,0.36); vec3 c2=vec3(0.55,0.86,1.0); vec3 col=(c1*r1+c2*r2+mix(c1,c2,0.5+0.5*sin(a))*bridge*1.1)*sh; gl_FragColor=vec4(col, clamp((r1+r2+bridge)*sh+(1.0-sh)*0.95,0.0,1.0)); }'
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), mBin));
    } else if (cls === 'GALAXY') {
      var mGal = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: vtx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue;' + GLSL_NOISE + 'void main(){ vec2 p=vec2(vUv.x,vUv.y*1.65); float r=length(p); if(r>1.0)discard; float a=atan(p.y,p.x)+uT*0.18; float arm=0.5+0.5*cos(a*2.0-log(max(0.04,r))*7.5); float dust=fbm(vec2(r*11.0, a*4.0+r*6.0)); float disk=smoothstep(1.0,0.05,r)*pow(arm,1.8)*(0.5+0.7*dust); float bulge=exp(-r*6.5)*1.3; vec3 armCol=mix(vec3(0.48,0.78,1.0),vec3(0.85,0.65,1.0),uHue); vec3 col=mix(armCol,vec3(1.0,0.86,0.58),clamp(bulge+smoothstep(0.45,0.0,r)*0.6,0.0,1.0)); gl_FragColor=vec4(col, clamp(disk*0.85+bulge,0.0,1.0)); }'
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(5.0, 5.0), mGal));
    } else {
      var mNeb = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: vtx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue;' + GLSL_NOISE + 'void main(){ float r=length(vUv); if(r>1.0)discard; float a=atan(vUv.y,vUv.x); float fil=fbm(vec2(r*7.0-uT*0.2, a*5.0+fbm(vUv*5.0)*2.5)); float shell=exp(-pow((r-0.55)*5.5,2.0))*fil*1.4; float star=exp(-r*14.0)*1.5; vec3 c=mix(vec3(0.35,0.85,0.95),vec3(1.0,0.48,0.62),smoothstep(0.35,0.75,r+uHue*0.2)); gl_FragColor=vec4(mix(c,vec3(1.0),star), clamp(shell+star,0.0,1.0)); }'
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), mNeb));
    }
    return { group: g, uniforms: u };
  }
  var CHUNK = 58.0, chunks = {}, cats = ['3C', 'TON', 'NGC', 'SDSS', 'GW', 'RXJ', 'PSO', 'IC'];
  var classes = ['QUASAR', 'TON_BH', 'BINARY', 'GALAXY', 'NEBULA'];
  var classNames = {
    QUASAR: 'КВАЗАР • РЕЛЯТИВИСТСКИЙ ДЖЕТ',
    TON_BH: 'УЛЬТРАМАССИВНАЯ ЧЁРНАЯ ДЫРА',
    BINARY: 'ДВОЙНАЯ СИНГУЛЯРНОСТЬ',
    GALAXY: 'СПИРАЛЬНАЯ ГАЛАКТИКА',
    NEBULA: 'ОСТАТОК СВЕРХНОВОЙ • ТУМАННОСТЬ'
  };

  function buildChunk(cx, cy, cz){
    var key = cx + ',' + cy + ',' + cz;
    if (chunks[key]) return;
    var cg = new THREE.Group(), objs = [], disp = [];

    var sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(420 * 3);
    for (var i = 0; i < 420; i++) {
      sPos[i*3]   = (cx + hash3(cx*13+i, cy, cz) - 0.5) * CHUNK;
      sPos[i*3+1] = (cy + hash3(cx, cy*17+i, cz) - 0.5) * CHUNK;
      sPos[i*3+2] = (cz + hash3(cx, cy, cz*19+i) - 0.5) * CHUNK;
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    var sMat = new THREE.PointsMaterial({ color: 0xdbeeff, size: 0.08, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    cg.add(new THREE.Points(sGeo, sMat)); disp.push(sGeo, sMat);

    var isHome = (cx === 0 && cy === 0 && cz === 0);
    if (!isHome && hash3(cx, cy, cz) > 0.76) {
      var seed = cx * 73 + cy * 151 + cz * 283;
      var cls = classes[Math.abs(seed) % classes.length];
      var pos = new THREE.Vector3(
        (cx + (hash3(seed,1,5)-0.5)*0.55)*CHUNK,
        (cy + (hash3(seed,2,6)-0.5)*0.55)*CHUNK,
        (cz + (hash3(seed,3,7)-0.5)*0.55)*CHUNK
      );
      if (pos.length() > 38.0) {
        var built = buildCosmicAnomaly(cls, seed, pos);
        cg.add(built.group);
        built.group.traverse(function(ch){ if(ch.geometry) disp.push(ch.geometry); if(ch.material) disp.push(ch.material); });
        objs.push({
          name: cats[Math.abs(seed)%cats.length] + ' ' + (Math.abs((seed*97)%8999)+1000),
          sub: classNames[cls],
          pos: pos,
          uniforms: built.uniforms,
          group: built.group
        });
      }
    }
    spaceGroup.add(cg);
    chunks[key] = { group: cg, objects: objs, disp: disp };
  }

  var lastChunkKey = '', prevT = performance.now();
  function loop(){
    var now = performance.now(), dt = Math.min(0.05, (now - prevT) * 0.001); prevT = now;
    if (!coreVisible) {
      for (var ci = 0; ci < window.radaCoreNodes.length; ci++) window.radaCoreNodes[ci].visible = false;
      if (window.camera && window.camera.children) {
        for (var ki = 0; ki < window.camera.children.length; ki++) window.camera.children[ki].visible = false;
      }
    }
    if (!window._isWarping && window.camera) {
      var bz = (typeof getCamZ === 'function') ? getCamZ() : ((typeof CAMZ !== 'undefined') ? CAMZ : 3.83);
      var dHome = Math.hypot(camTarget.x, camTarget.y, camTarget.z - bz);
      camCurrent.lerp(camTarget, Math.min(1, dt * 5.5));
      spaceGroup.position.set(-camCurrent.x, -camCurrent.y, -(camCurrent.z - bz));
      if (dHome > 0.45) {
        navHud.style.display = 'inline-flex';
        sectorLbl.textContent = 'СЕКТОР [' + Math.round(camCurrent.x/10) + ':' + Math.round(camCurrent.y/10) + ':' + Math.round(camCurrent.z/10) + ']';
      } else navHud.style.display = 'inline-flex'; sectorLbl.textContent = 'СЕКТОР [0:0:0]';
    }

    var cx0 = Math.round(camCurrent.x / CHUNK), cy0 = Math.round(camCurrent.y / CHUNK), cz0 = Math.round(camCurrent.z / CHUNK);
    var cKey = cx0 + ',' + cy0 + ',' + cz0;
    if (cKey !== lastChunkKey) {
      lastChunkKey = cKey;
      var need = {};
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
        var k = (cx0+dx)+','+(cy0+dy)+','+(cz0+dz); need[k] = true; buildChunk(cx0+dx, cy0+dy, cz0+dz);
      }
      Object.keys(chunks).forEach(function(k){ if (!need[k]) { spaceGroup.remove(chunks[k].group); chunks[k].disp.forEach(function(d){ if(d&&d.dispose) d.dispose(); }); delete chunks[k]; } });
    }

    var near = null, minD = 18.0;
    Object.keys(chunks).forEach(function(k){
      chunks[k].objects.forEach(function(o){
        o.uniforms.uT.value += dt;
        var d = camCurrent.distanceTo(o.pos);
        if (d < minD) { minD = d; near = o; }
      });
    });
    if (near && !window._isWarping) { scanTitle.textContent = near.name; scanSub.textContent = near.sub + ' • ДИСТ. ' + (Math.round(minD*10)/10) + ' Пк'; scanHud.style.opacity = '1'; }
    else scanHud.style.opacity = '0';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();