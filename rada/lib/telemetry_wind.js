(function(){
  // 1. Читаемые голографические микро-бары телеметрии с подписями и процентами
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

  // 2. Собственный 3D-слой спирального звёздного ветра при скролле / свайпе (uBlast)
  var windCount = 850;
  var windGeo = new THREE.BufferGeometry();
  var windPos = new Float32Array(windCount * 3);
  var windBase = new Float32Array(windCount * 3);
  var windPhase = new Float32Array(windCount);

  for (var i = 0; i < windCount; i++) {
    var r = 1.05 + Math.random() * 1.35;
    var theta = Math.random() * Math.PI * 2;
    var phi = Math.acos(2 * Math.random() - 1);
    var x = r * Math.sin(phi) * Math.cos(theta);
    var y = r * Math.sin(phi) * Math.sin(theta);
    var z = r * Math.cos(phi);
    windBase[i*3] = windPos[i*3] = x;
    windBase[i*3+1] = windPos[i*3+1] = y;
    windBase[i*3+2] = windPos[i*3+2] = z;
    windPhase[i] = Math.random() * Math.PI * 2;
  }
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));

  var windMat = new THREE.PointsMaterial({
    color: 0x8ce8ff,
    size: 0.022,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  var windMesh = new THREE.Points(windGeo, windMat);
  if (window.scene) window.scene.add(windMesh);

  window.uBlast = 0.0;
  var swirlAngle = 0.0;

  function triggerWind(delta){
    window.uBlast = Math.max(-3.0, Math.min(3.0, window.uBlast + delta * 0.55));
    swirlAngle += delta * 0.9;
  }

  window.addEventListener('wheel', function(e){
    var d = Math.max(-2.0, Math.min(2.0, (e.deltaY || 0) * 0.01));
    triggerWind(d);
  }, { passive: true });

  var tY = null;
  window.addEventListener('touchstart', function(e){ if (e.touches && e.touches.length === 1) tY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchmove', function(e){
    if (tY !== null && e.touches && e.touches.length === 1) {
      var dy = (tY - e.touches[0].clientY) * 0.015;
      tY = e.touches[0].clientY;
      triggerWind(dy);
    }
  }, { passive: true });
  window.addEventListener('touchend', function(){ tY = null; }, { passive: true });

  var prevT = performance.now();
  function tickWind(){
    var now = performance.now();
    var dt = Math.min(0.05, (now - prevT) * 0.001);
    prevT = now;

    var absB = Math.abs(window.uBlast);
    if (absB > 0.005) {
      window.uBlast *= Math.exp(-dt * 2.0);
      swirlAngle += window.uBlast * dt * 4.5;
      windMat.opacity = Math.min(0.92, absB * 0.65);

      var posArr = windGeo.attributes.position.array;
      var expand = 1.0 + window.uBlast * 0.42;
      for (var i = 0; i < windCount; i++) {
        var bx = windBase[i*3], by = windBase[i*3+1], bz = windBase[i*3+2];
        var ang = swirlAngle + windPhase[i] * 0.35 * window.uBlast;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        posArr[i*3]   = (bx * ca - bz * sa) * expand;
        posArr[i*3+1] = by * (1.0 + absB * 0.18);
        posArr[i*3+2] = (bx * sa + bz * ca) * expand;
      }
      windGeo.attributes.position.needsUpdate = true;

      if (window.camera && !window._isWarping) {
        window.camera.fov = 50 + window.uBlast * 3.2;
        window.camera.updateProjectionMatrix();
      }
    } else if (windMat.opacity > 0.001) {
      window.uBlast = 0.0;
      windMat.opacity *= Math.exp(-dt * 5.0);
      if (window.camera && !window._isWarping && Math.abs(window.camera.fov - 50) > 0.05) {
        window.camera.fov += (50 - window.camera.fov) * Math.min(1, dt * 8);
        window.camera.updateProjectionMatrix();
      }
    }
    requestAnimationFrame(tickWind);
  }
  requestAnimationFrame(tickWind);
})();