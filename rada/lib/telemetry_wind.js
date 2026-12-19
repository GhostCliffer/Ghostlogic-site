(function(){
  // 1. Телеметрия железа (CPU / RAM / GPU / FPS)
  var oldEl = document.getElementById('hw-telemetry');
  if (oldEl) oldEl.remove();

  var topLeft = document.getElementById('top-left');
  var wrap = document.createElement('div');
  wrap.id = 'hw-telemetry';
  wrap.style.cssText = 'display:inline-flex;align-items:center;gap:10px;margin-left:14px;padding:4px 10px;border:1px solid rgba(135,195,255,0.28);background:linear-gradient(180deg,rgba(12,24,44,0.82),rgba(5,10,20,0.75));backdrop-filter:blur(6px);clip-path:polygon(6px 0,100% 0,100% calc(100% - 6px),calc(100% - 6px) 100%,0 100%,0 6px);vertical-align:middle;';

  var items = [
    { key: 'cpu', name: 'CPU', unit: '%' },
    { key: 'ram', name: 'RAM', unit: '%' },
    { key: 'vram', name: 'GPU', unit: '%' },
    { key: 'fps', name: 'FPS', unit: '' }
  ];
  var ui = {};

  items.forEach(function(it){
    var box = document.createElement('div');
    box.style.cssText = 'display:flex;flex-direction:column;gap:2px;min-width:44px;';
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:9px;letter-spacing:1px;color:#9bc4eb;font-weight:600;';
    var lbl = document.createElement('span'); lbl.textContent = it.name;
    var val = document.createElement('span'); val.textContent = '--'; val.style.color = '#e6f4ff';
    row.appendChild(lbl); row.appendChild(val);

    var track = document.createElement('div');
    track.style.cssText = 'width:100%;height:3px;background:rgba(255,255,255,0.1);overflow:hidden;';
    var fill = document.createElement('div');
    fill.style.cssText = 'width:20%;height:100%;background:#6ef3ff;box-shadow:0 0 6px #6ef3ff;transition:width 0.3s ease,background 0.3s ease;';
    track.appendChild(fill);

    box.appendChild(row); box.appendChild(track);
    wrap.appendChild(box);
    ui[it.key] = { val: val, fill: fill, unit: it.unit };
  });

  if (topLeft) topLeft.appendChild(wrap);

  function updateMetric(key, pct, rawNum, isFps){
    var u = ui[key]; if (!u) return;
    var p = Math.max(4, Math.min(100, Math.round(pct)));
    var col = isFps ? (rawNum >= 50 ? '#6ef3ff' : (rawNum >= 30 ? '#ffd479' : '#ff4d5e'))
                    : (p < 45 ? '#6ef3ff' : (p < 75 ? '#ffd479' : '#ff4d5e'));
    u.val.textContent = rawNum + u.unit;
    u.val.style.color = col;
    u.fill.style.width = p + '%';
    u.fill.style.background = col;
    u.fill.style.boxShadow = '0 0 6px ' + col;
  }

  var frames = 0, lastFps = performance.now();
  function fpsTick(){
    frames++;
    var now = performance.now();
    if (now - lastFps >= 500) {
      var fps = Math.min(60, Math.round((frames * 1000) / (now - lastFps)));
      updateMetric('fps', (fps / 60) * 100, fps, true);
      frames = 0; lastFps = now;
    }
    requestAnimationFrame(fpsTick);
  }
  requestAnimationFrame(fpsTick);

  setInterval(async function(){
    try {
      var rawHost = (typeof getTargetHost === 'function') ? getTargetHost() : (location.host || '127.0.0.1:8000');
      rawHost = rawHost.replace(/^https?:\/\//i,'').replace(/^wss?:\/\//i,'').replace(/\/+$/,'');
      var isLocal = /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|localhost)/i.test(rawHost);
      var proto = (!isLocal && !rawHost.includes(':')) ? 'https://' : 'http://';
      var r = await fetch(proto + rawHost + '/telemetry', { cache: 'no-store' });
      if (!r.ok) return;
      var d = await r.json();
      updateMetric('cpu', d.cpu, d.cpu, false);
      updateMetric('ram', d.ram, d.ram, false);
      updateMetric('vram', d.vram, d.vram, false);
    } catch(e){}
  }, 600);

  // 2. Постоянный зум скроллом (без отката) + шейдерные частицы в стиле ядра Рады
  var windCount = 1600;
  var windGeo = new THREE.BufferGeometry();
  var windPos = new Float32Array(windCount * 3);
  var windSeed = new Float32Array(windCount * 3); // radius, angle, speed

  for (var i = 0; i < windCount; i++) {
    var rad = 1.02 + Math.pow(Math.random(), 1.4) * 1.45;
    var ang = Math.random() * Math.PI * 2;
    var yOff = (Math.random() - 0.5) * 1.8 * (1.0 / rad);
    windSeed[i*3]   = rad;
    windSeed[i*3+1] = ang;
    windSeed[i*3+2] = 0.4 + Math.random() * 0.9;
    windPos[i*3]    = Math.cos(ang) * rad;
    windPos[i*3+1]  = yOff;
    windPos[i*3+2]  = Math.sin(ang) * rad;
  }
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
  windGeo.setAttribute('aSeed', new THREE.BufferAttribute(windSeed, 3));

  var windMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.12 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: [
      'attribute vec3 aSeed;',
      'uniform float uTime;',
      'uniform float uIntensity;',
      'uniform float uPixelRatio;',
      'varying float vAlpha;',
      'void main(){',
      '  float r = aSeed.x;',
      '  float speed = aSeed.z * (0.45 + uIntensity * 1.65);',
      '  float ang = aSeed.y + uTime * speed / max(0.8, r * 0.7);',
      '  vec3 p = vec3(cos(ang) * r, position.y * (1.0 + uIntensity * 0.25) + sin(uTime * 1.3 + aSeed.y) * 0.06, sin(ang) * r);',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  float sizeBase = mix(14.0, 26.0, fract(aSeed.y * 7.13));',
      '  gl_PointSize = (sizeBase * (0.7 + uIntensity * 0.65) * uPixelRatio) / max(1.0, -mv.z);',
      '  float radialFade = smoothstep(2.55, 1.05, r);',
      '  vAlpha = radialFade * (0.14 + uIntensity * 0.78);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying float vAlpha;',
      'void main(){',
      '  float d = length(gl_PointCoord - vec2(0.5));',
      '  if (d > 0.5) discard;',
      '  float core = smoothstep(0.5, 0.04, d);',
      '  float hot = smoothstep(0.22, 0.0, d);',
      '  vec3 col = mix(vec3(0.72, 0.88, 1.0), vec3(1.0, 0.99, 0.96), hot);',
      '  gl_FragColor = vec4(col, core * vAlpha);',
      '}'
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  var windMesh = new THREE.Points(windGeo, windMat); windMesh.userData.isStarWind = true;
  if (window.scene) window.scene.add(windMesh);

  // Постоянный зум: 1.0 = стандарт, >1.0 = приближение (до 2.6x), <1.0 = отдаление (до 0.72x)
  var targetZoom = 1.0;
  var currentZoom = 1.0;

  window.addEventListener('wheel', function(e){
    if (window._isWarping) return;
    var step = (e.deltaY < 0) ? 0.11 : -0.11;
    targetZoom = Math.max(0.72, Math.min(2.6, targetZoom + step));
  }, { passive: true });

  // Пинч двумя пальцами на телефоне для плавного постоянного зума
  var lastPinchDist = null;
  window.addEventListener('touchmove', function(e){
    if (window._isWarping) return;
    if (e.touches && e.touches.length === 2) {
      var dx = e.touches[0].clientX - e.touches[1].clientX;
      var dy = e.touches[0].clientY - e.touches[1].clientY;
      var dist = Math.hypot(dx, dy);
      if (lastPinchDist !== null) {
        var diff = (dist - lastPinchDist) * 0.005;
        targetZoom = Math.max(0.72, Math.min(2.6, targetZoom + diff));
      }
      lastPinchDist = dist;
    }
  }, { passive: true });
  window.addEventListener('touchend', function(){ lastPinchDist = null; }, { passive: true });

  // Сброс зума в 1.0x по двойному клику на пустом фоне
  window.addEventListener('dblclick', function(e){
    if (e.target && e.target.tagName === 'CANVAS' && !window._isWarping) {
      targetZoom = 1.0;
    }
  });

  var prevT = performance.now();
  function tickZoomAndParticles(){
    var now = performance.now();
    var dt = Math.min(0.05, (now - prevT) * 0.001);
    prevT = now;

    currentZoom += (targetZoom - currentZoom) * Math.min(1, dt * 7.5);

    if (window.camera && !window._isWarping) {
      var baseFov = 50.0;
      var desiredFov = baseFov / currentZoom;
      if (Math.abs(window.camera.fov - desiredFov) > 0.01) {
        window.camera.fov = desiredFov;
        window.camera.updateProjectionMatrix();
      }
    }

    // Чем ближе зум (>1.0), тем сильнее разгораются и ускоряются частицы вокруг ядра
    var boost = Math.max(0.0, (currentZoom - 0.85) / 1.75);
    windMat.uniforms.uTime.value = now * 0.001;
    windMat.uniforms.uIntensity.value = 0.08 + Math.min(1.35, boost * 1.15);

    requestAnimationFrame(tickZoomAndParticles);
  }
  requestAnimationFrame(tickZoomAndParticles);
})();