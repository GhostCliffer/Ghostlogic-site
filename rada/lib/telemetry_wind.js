(function(){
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
})();