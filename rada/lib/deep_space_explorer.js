(function(){
  if (window._deepSpaceLoaded) return;
  window._deepSpaceLoaded = true;
  window._infiniteSpaceActive = true;

  var spaceGroup = new THREE.Group();
  if (window.scene) window.scene.add(spaceGroup);

  var baseZ = (typeof CAMZ !== 'undefined') ? CAMZ : 3.83;
  var camTarget = new THREE.Vector3(0, 0, baseZ);
  var camCurrent = new THREE.Vector3(0, 0, baseZ);
  var isDragging = false, lastMX = 0, lastMY = 0;

  var topLeft = document.getElementById('top-left');
  var navHud = document.createElement('div');
  navHud.style.cssText = 'display:none;align-items:center;gap:8px;margin-left:10px;padding:4px 10px;border:1px solid rgba(255,212,121,0.4);background:rgba(10,16,28,0.85);font-size:10px;letter-spacing:1.5px;color:#ffe4a8;';
  var sectorLbl = document.createElement('span');
  var homeBtn = document.createElement('button');
  homeBtn.textContent = 'К ЯДРУ';
  homeBtn.style.cssText = 'background:rgba(255,212,121,0.2);border:1px solid rgba(255,212,121,0.55);color:#fff;font-family:inherit;font-size:9px;padding:2px 7px;cursor:pointer;';
  navHud.appendChild(sectorLbl); navHud.appendChild(homeBtn);
  if (topLeft) topLeft.appendChild(navHud);

  var scanHud = document.createElement('div');
  scanHud.style.cssText = 'position:fixed;bottom:14vh;left:50%;transform:translateX(-50%);pointer-events:none;z-index:12;padding:8px 16px;border:1px solid rgba(145,205,255,0.45);background:rgba(8,16,32,0.88);text-align:center;opacity:0;transition:opacity 0.3s;';
  var scanTitle = document.createElement('div');
  scanTitle.style.cssText = 'font-size:12px;font-weight:700;letter-spacing:2.5px;color:#eef7ff;';
  var scanSub = document.createElement('div');
  scanSub.style.cssText = 'font-size:10px;letter-spacing:1.5px;color:#8cc4f5;margin-top:3px;';
  scanHud.appendChild(scanTitle); scanHud.appendChild(scanSub);
  document.body.appendChild(scanHud);

  function returnHome(){
    var bz = (typeof getCamZ === 'function') ? getCamZ() : ((typeof CAMZ !== 'undefined') ? CAMZ : 3.83);
    camTarget.set(0, 0, bz);
  }
  homeBtn.onclick = returnHome;

  window.addEventListener('wheel', function(e){
    if (window._isWarping) return;
    var dir = (e.deltaY < 0) ? -1 : 1;
    var step = Math.max(0.4, Math.min(5.0, Math.abs(camTarget.z) * 0.15 + 0.5));
    camTarget.z += dir * step;
  }, { passive: true });

  window.addEventListener('mousedown', function(e){
    if (e.button === 0 && !window._isWarping && e.target && e.target.tagName === 'CANVAS') {
      isDragging = true; lastMX = e.clientX; lastMY = e.clientY;
    }
  });
  window.addEventListener('mousemove', function(e){
    if (!isDragging || window._isWarping) return;
    var panScale = 0.0085 * Math.max(0.7, Math.min(8.0, Math.abs(camCurrent.z) * 0.28 + 0.8));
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
      camTarget.x -= (e.touches[0].clientX - lastMX) * 0.011;
      camTarget.y += (e.touches[0].clientY - lastMY) * 0.011;
      lastMX = e.touches[0].clientX; lastMY = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchend', function(){ isDragging = false; }, { passive: true });
  window.addEventListener('dblclick', function(e){ if (e.target && e.target.tagName === 'CANVAS' && !window._isWarping) returnHome(); });

  function hash3(x, y, z){ var n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123; return n - Math.floor(n); }
  function createDeepObject(type, seed, pos){
    var g = new THREE.Group();
    g.position.copy(pos);
    g.scale.setScalar(0.9 + hash3(seed, 1, 2) * 1.4);
    var u = { uT: { value: hash3(seed, 9, 10) * 100.0 }, uHue: { value: hash3(seed, 11, 12) } };

    if (type === 'QUASAR') {
      var dMat = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue; void main(){ vec2 p = vec2(vUv.x, vUv.y * 2.6); float r = length(p); if(r>1.0) discard; float a = atan(p.y, p.x); float rings = 0.5 + 0.5 * sin(r * 28.0 - uT * 2.5 + sin(a * 4.0 + r * 6.0) * 2.0); float core = smoothstep(0.32, 0.0, r); float disk = smoothstep(1.0, 0.08, r) * (0.4 + 0.6 * rings); vec3 c = mix(vec3(1.0, 0.72, 0.35), vec3(0.45, 0.85, 1.0), uHue); gl_FragColor = vec4(mix(c, vec3(1.0), core + disk * 0.45), clamp(disk * 0.85 + core, 0.0, 1.0)); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      var jMat = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue; void main(){ float y = abs(vUv.y); float x = abs(vUv.x); float w = mix(0.03, 0.24, y); if(x>w) discard; float beam = smoothstep(w, 0.0, x) * smoothstep(1.0, 0.0, y); float pulse = 0.75 + 0.25 * sin(y * 18.0 - uT * 5.0); vec3 c = mix(vec3(0.55, 0.85, 1.0), vec3(0.95, 0.75, 1.0), uHue); gl_FragColor = vec4(c * 1.3, beam * pulse * 0.78); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), dMat));
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 5.2), jMat));
    } else if (type === 'SINGULARITY') {
      var bhMat = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue; void main(){ float r = length(vUv); if(r>1.0) discard; float sh = smoothstep(0.21, 0.24, r); float ring = exp(-pow((r - 0.245) * 34.0, 2.0)) * 1.4; vec2 d = vec2(vUv.x, vUv.y * 3.4); float dr = length(d); float a = atan(d.y, d.x); float st = 0.5 + 0.5 * sin(dr * 32.0 - uT * 3.0 + sin(a * 4.0 + dr * 8.0) * 2.5); float disk = smoothstep(0.98, 0.22, dr) * smoothstep(0.18, 0.26, dr) * st; vec3 hot = mix(vec3(1.0, 0.78, 0.42), vec3(0.75, 0.9, 1.0), uHue); gl_FragColor = vec4(hot * (disk * 1.2 + ring) * sh, clamp((disk + ring) * sh + (1.0 - sh) * 0.95, 0.0, 1.0)); }',
        transparent: true, depthWrite: false, side: THREE.DoubleSide
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), bhMat));
    } else {
      var stMat = new THREE.ShaderMaterial({
        uniforms: u,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vUv; uniform float uT; uniform float uHue; void main(){ float r = length(vUv); if(r>1.0) discard; float a = atan(vUv.y, vUv.x); float rays = 0.8 + 0.2 * sin(a * 6.0 + uT * 1.5); float core = smoothstep(0.28, 0.0, r); float cor = exp(-r * 4.2) * rays; vec3 c = mix(vec3(0.45, 0.82, 1.0), vec3(1.0, 0.82, 0.48), uHue); gl_FragColor = vec4(mix(c, vec3(1.0), core), clamp(core + cor, 0.0, 1.0)); }',
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      });
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), stMat));
    }
    return { group: g, uniforms: u };
  }

  var CHUNK = 14.0, chunks = {}, cats = ['3C', 'TON', 'NGC', 'SDSS', 'GW', 'RXJ'];
  function buildChunk(cx, cy, cz){
    var key = cx + ',' + cy + ',' + cz;
    if (chunks[key]) return;
    var cg = new THREE.Group(), objs = [], disp = [];
    var sGeo = new THREE.BufferGeometry(), sPos = new Float32Array(780);
    for (var i = 0; i < 260; i++) {
      sPos[i*3]   = (cx + hash3(cx*13+i, cy, cz) - 0.5) * CHUNK;
      sPos[i*3+1] = (cy + hash3(cx, cy*17+i, cz) - 0.5) * CHUNK;
      sPos[i*3+2] = (cz + hash3(cx, cy, cz*19+i) - 0.5) * CHUNK;
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    var sMat = new THREE.PointsMaterial({ color: 0xdbeeff, size: 0.045, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false });
    cg.add(new THREE.Points(sGeo, sMat)); disp.push(sGeo, sMat);

    if (!(cx === 0 && cy === 0 && cz === 0) && hash3(cx, cy, cz) > 0.25) {
      var seed = cx * 73 + cy * 151 + cz * 283;
      var rt = hash3(seed, 4, 9);
      var type = rt < 0.36 ? 'QUASAR' : (rt < 0.72 ? 'SINGULARITY' : 'SUPERGIANT');
      var pos = new THREE.Vector3((cx + (hash3(seed,1,5)-0.5)*0.6)*CHUNK, (cy + (hash3(seed,2,6)-0.5)*0.6)*CHUNK, (cz + (hash3(seed,3,7)-0.5)*0.6)*CHUNK);
      var built = createDeepObject(type, seed, pos);
      cg.add(built.group);
      built.group.traverse(function(ch){ if(ch.geometry) disp.push(ch.geometry); if(ch.material) disp.push(ch.material); });
      var ru = type === 'QUASAR' ? 'КВАЗАР • РЕЛЯТИВИСТСКИЙ ДЖЕТ' : (type === 'SINGULARITY' ? 'СВЕРХМАССИВНАЯ ЧЁРНАЯ ДЫРА' : 'ПЛАЗМЕННЫЙ СВЕРХГИГАНТ');
      objs.push({ name: cats[Math.abs(seed)%cats.length] + ' ' + (Math.abs((seed*97)%8999)+1000), sub: ru, pos: pos, uniforms: built.uniforms, group: built.group });
    }
    spaceGroup.add(cg);
    chunks[key] = { group: cg, objects: objs, disp: disp };
  }

  var prevT = performance.now();
  function loop(){
    var now = performance.now(), dt = Math.min(0.05, (now - prevT) * 0.001); prevT = now;
    if (!window._isWarping && window.camera) {
      var bz = (typeof getCamZ === 'function') ? getCamZ() : ((typeof CAMZ !== 'undefined') ? CAMZ : 3.83);
      var dHome = Math.hypot(camTarget.x, camTarget.y, camTarget.z - bz);
      camCurrent.lerp(camTarget, Math.min(1, dt * 7.0));
      window.camera.position.copy(camCurrent);
      if (dHome > 0.35) {
        navHud.style.display = 'inline-flex';
        sectorLbl.textContent = 'СЕКТОР [' + Math.round(camCurrent.x) + ':' + Math.round(camCurrent.y) + ':' + Math.round(camCurrent.z) + ']';
      } else navHud.style.display = 'none';
    }
    var cx0 = Math.round(camCurrent.x / CHUNK), cy0 = Math.round(camCurrent.y / CHUNK), cz0 = Math.round(camCurrent.z / CHUNK), need = {};
    for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) for (var dz = -1; dz <= 1; dz++) {
      var k = (cx0+dx)+','+(cy0+dy)+','+(cz0+dz); need[k] = true; buildChunk(cx0+dx, cy0+dy, cz0+dz);
    }
    Object.keys(chunks).forEach(function(k){ if (!need[k]) { spaceGroup.remove(chunks[k].group); chunks[k].disp.forEach(function(d){ if(d&&d.dispose) d.dispose(); }); delete chunks[k]; } });

    var near = null, minD = 6.8;
    Object.keys(chunks).forEach(function(k){
      chunks[k].objects.forEach(function(o){
        o.uniforms.uT.value += dt;
        if (window.camera) o.group.quaternion.slerp(window.camera.quaternion, 0.08);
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