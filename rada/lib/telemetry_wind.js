(function(){
  if (window._radaTelemetryWindLoaded) return;
  window._radaTelemetryWindLoaded = true;

  // --- А. ЖИВАЯ ТЕЛЕМЕТРИЯ ЖЕЛЕЗА (4 голографических столбика рядом со статусом) ---
  var topLeft = document.getElementById('top-left');
  var barsWrap = document.createElement('div');
  barsWrap.id = 'hw-telemetry';
  barsWrap.title = 'CPU / RAM / VRAM / FPS';
  barsWrap.style.cssText = 'display:inline-flex;align-items:flex-end;gap:3px;height:14px;margin-left:8px;padding:2px 5px;border:1px solid rgba(135,195,255,0.22);background:rgba(6,12,24,0.65);backdrop-filter:blur(4px);vertical-align:middle;';

  var metrics = [
    { key: 'cpu', label: 'CPU', val: 15 },
    { key: 'ram', label: 'RAM', val: 42 },
    { key: 'vram', label: 'GPU', val: 18 },
    { key: 'fps', label: 'FPS', val: 100 }
  ];
  var barEls = {};

  metrics.forEach(function(m){
    var col = document.createElement('div');
    col.style.cssText = 'width:3px;height:100%;background:rgba(255,255,255,0.08);display:flex;align-items:flex-end;overflow:hidden;';
    var fill = document.createElement('div');
    fill.style.cssText = 'width:100%;height:' + m.val + '%;background:#6ef3ff;box-shadow:0 0 6px #6ef3ff;transition:height 0.35s ease,background 0.35s ease,box-shadow 0.35s ease;';
    col.appendChild(fill);
    barsWrap.appendChild(col);
    barEls[m.key] = fill;
  });

  if (topLeft) topLeft.appendChild(barsWrap);

  function colorForPct(pct, isFps){
    if (isFps) return pct >= 75 ? '#6ef3ff' : (pct >= 45 ? '#ffd479' : '#ff5566');
    if (pct < 45) return '#6ef3ff';
    if (pct < 75) return '#ffd479';
    return '#ff4d5e';
  }

  function applyBar(key, pct, isFps){
    var el = barEls[key];
    if (!el) return;
    var v = Math.max(8, Math.min(100, Math.round(pct)));
    var c = colorForPct(v, isFps);
    el.style.height = v + '%';
    el.style.background = c;
    el.style.boxShadow = '0 0 6px ' + c;
  }

  // Живой счётчик FPS
  var frames = 0, lastFpsTime = performance.now();
  function countFps(){
    frames++;
    var now = performance.now();
    if (now - lastFpsTime >= 600) {
      var fps = Math.round((frames * 1000) / (now - lastFpsTime));
      applyBar('fps', (fps / 60) * 100, true);
      frames = 0; lastFpsTime = now;
    }
    requestAnimationFrame(countFps);
  }
  requestAnimationFrame(countFps);

  // Опрос /telemetry раз в 600 мс
  setInterval(async function(){
    try {
      var rawHost = (typeof getTargetHost === 'function') ? getTargetHost() : (location.host || '127.0.0.1:8000');
      rawHost = rawHost.replace(/^https?:\/\//i,'').replace(/^wss?:\/\//i,'').replace(/\/+$/,'');
      var isLocal = /^(127\.|192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.|localhost)/i.test(rawHost);
      var proto = (!isLocal && !rawHost.includes(':')) ? 'https://' : 'http://';
      var r = await fetch(proto + rawHost + '/telemetry', { cache: 'no-store' });
      if (!r.ok) return;
      var d = await r.json();
      applyBar('cpu', d.cpu || 10, false);
      applyBar('ram', d.ram || 30, false);
      applyBar('vram', d.vram || 10, false);
      barsWrap.title = 'CPU: ' + d.cpu + '% | RAM: ' + d.ram + '% | GPU: ' + d.vram + '%';
    } catch(e){}
  }, 600);

  // --- Б. ЗВЁЗДНЫЙ ВЕТЕР ОТ СКРОЛЛА / СВАЙПА (uBlast с плавным возвратом exp(-dt * 2.0)) ---
  window.uBlast = 0.0;
  var blastSpin = 0.0;

  window.addEventListener('wheel', function(e){
    var delta = Math.max(-2.5, Math.min(2.5, (e.deltaY || 0) * 0.008));
    window.uBlast = Math.max(-3.5, Math.min(3.5, window.uBlast + delta * 0.65));
    blastSpin += delta * 0.35;
  }, { passive: true });

  var touchStartY = null;
  window.addEventListener('touchstart', function(e){
    if (e.touches && e.touches.length === 1) touchStartY = e.touches[0].clientY;
  }, { passive: true });
  window.addEventListener('touchmove', function(e){
    if (touchStartY !== null && e.touches && e.touches.length === 1) {
      var dy = (touchStartY - e.touches[0].clientY) * 0.012;
      touchStartY = e.touches[0].clientY;
      window.uBlast = Math.max(-3.5, Math.min(3.5, window.uBlast + dy * 0.5));
      blastSpin += dy * 0.25;
    }
  }, { passive: true });
  window.addEventListener('touchend', function(){ touchStartY = null; }, { passive: true });

  var prevT = performance.now();
  function tickWind(){
    var now = performance.now();
    var dt = Math.min(0.05, (now - prevT) * 0.001);
    prevT = now;

    if (Math.abs(window.uBlast) > 0.001) {
      window.uBlast *= Math.exp(-dt * 2.2);
      if (window.scene) {
        window.scene.rotation.z += blastSpin * dt * 1.4;
        window.scene.rotation.z *= Math.exp(-dt * 3.0);
        if (window.camera && !window._isWarping && typeof CAMZ !== 'undefined') {
          window.camera.position.z = CAMZ + window.uBlast * 0.28;
        }
      }
      blastSpin *= Math.exp(-dt * 2.5);
    } else {
      window.uBlast = 0.0;
    }
    requestAnimationFrame(tickWind);
  }
  requestAnimationFrame(tickWind);
})();