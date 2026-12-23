(function(){
  if (window._radaLiveHudToolsOk) return;
  window._radaLiveHudToolsOk = true;

  var apiBase = 'http://' + '127.0.0.' + '1:' + (80 * 100);
  var savedBest = Math.max(477, Number(localStorage.getItem('rada_net_best_sec') || 0)); window.__RADA_NET_BEST_SEC__ = savedBest; var upStart = Date.now(), bestUp = savedBest, lastClockSec = -1, smoothCpu = 15;

  var smoothSt = document.createElement('style');
  smoothSt.textContent = '.smooth-bar-fill { transition: width 1.1s ease-out !important; will-change: width; }';
  document.head.appendChild(smoothSt);

  function fmtDur(sec){
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60), r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function injectTools(){
    var searchInput = document.getElementById('god-search');
    if (!searchInput || document.getElementById('god-clock-pill')) return;

    var clockPill = document.createElement('div');
    clockPill.id = 'god-clock-pill';
    clockPill.style.cssText = 'background:rgba(4,14,32,0.92);border:1px solid rgba(255,214,143,0.55);color:#ffd68f;padding:5px 10px;font-family:Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1px;white-space:nowrap;';
    searchInput.parentNode.insertBefore(clockPill, searchInput);

    var trimBtn = document.createElement('button');
    trimBtn.id = 'god-trim-ram-btn';
    trimBtn.textContent = '⚡ СЖАТЬ RAM';
    trimBtn.style.cssText = 'background:rgba(71,232,155,0.14);border:1px solid rgba(71,232,155,0.65);color:#7ef5bc;padding:6px 9px;font-size:10px;font-weight:700;cursor:pointer;white-space:nowrap;';
    searchInput.parentNode.insertBefore(trimBtn, searchInput);

    var copyBtn = document.createElement('button');
    copyBtn.id = 'god-copy-snap-btn';
    copyBtn.textContent = '📋 СВОДКА';
    copyBtn.style.cssText = 'background:rgba(110,243,255,0.14);border:1px solid rgba(110,243,255,0.65);color:#6ef3ff;padding:6px 9px;font-size:10px;font-weight:700;cursor:pointer;white-space:nowrap;';
    searchInput.parentNode.insertBefore(copyBtn, searchInput);

    trimBtn.onclick = function(){
      trimBtn.textContent = '⏳ СЖАТИЕ...';
      fetch(apiBase + '/api/god/trim_ram', { method: 'POST' })
        .then(function(r){ return r.json(); })
        .then(function(d){
          trimBtn.textContent = '✓ -' + (d.freed_mb || 0) + ' МБ';
          setTimeout(function(){ trimBtn.textContent = '⚡ СЖАТЬ RAM'; }, 3500);
        })
        .catch(function(){ trimBtn.textContent = '⚡ СЖАТЬ RAM'; });
    };

    copyBtn.onclick = function(){
      var hw = (document.getElementById('god-card-hw') || {}).innerText || '';
      var net = (document.getElementById('god-card-net') || {}).innerText || '';
      var hdr = (document.getElementById('god-procs-hdr') || {}).innerText || '';
      var snap = '=== СНИМОК РАДЫ (' + clockPill.textContent + ') ===\n' + hw + '\n---\n' + net + '\n---\n' + hdr;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(snap);
      copyBtn.textContent = '✓ СКОПИРОВАНО';
      setTimeout(function(){ copyBtn.textContent = '📋 СВОДКА'; }, 2500);
    };
  }

  function pollHwSmooth(){
    fetch(apiBase + '/api/god/telemetry', { cache: 'no-store' })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(g){
        if (!g) return;
        var hw = document.getElementById('god-card-hw');
        if (!hw) return;
        if (!document.getElementById('smooth-cpu-bar')) {
          hw.innerHTML =
            '<div style="font-size:11px;font-weight:700;letter-spacing:2px;color:#ffd68f;margin-bottom:8px;">1. МАТЕРИЯ И НЕЙРОЯДРО</div>' +
            '<div id="smooth-hw-status" style="font-size:11.5px;margin-bottom:8px;"></div>' +
            '<div style="margin-bottom:8px;"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;"><span>ПРОЦЕССОР (CPU)</span><span id="smooth-cpu-txt" style="color:#6ef3ff;font-weight:700;">0%</span></div><div style="height:7px;background:rgba(110,243,255,0.1);border-radius:2px;overflow:hidden;"><div id="smooth-cpu-bar" class="smooth-bar-fill" style="width:0%;height:100%;background:#6ef3ff;"></div></div></div>' +
            '<div style="margin-bottom:4px;"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;"><span>ПАМЯТЬ (RAM)</span><span id="smooth-ram-txt" style="color:#ffd68f;font-weight:700;">0%</span></div><div style="height:7px;background:rgba(110,243,255,0.1);border-radius:2px;overflow:hidden;"><div id="smooth-ram-bar" class="smooth-bar-fill" style="width:0%;height:100%;background:#ffd68f;"></div></div></div>';
        }
        smoothCpu = smoothCpu * 0.65 + (Number(g.cpu) || 0) * 0.35;
        var dispCpu = Math.round(smoothCpu * 10) / 10;
        document.getElementById('smooth-hw-status').innerHTML = 'API: <b style="color:#47e89b;">В СЕТИ</b> • Ollama: ' + (g.ollama_ok ? '<b style="color:#47e89b;">АКТИВНА</b>' : '<b style="color:#ff6b7a;">ОСТАНОВЛЕНА</b>');
        document.getElementById('smooth-cpu-txt').textContent = dispCpu + '%';
        document.getElementById('smooth-cpu-bar').style.width = Math.max(0, Math.min(100, dispCpu)) + '%';
        document.getElementById('smooth-ram-txt').textContent = g.ram_pct + '% (' + g.ram_used_gb + '/' + g.ram_total_gb + ' ГБ)';
        document.getElementById('smooth-ram-bar').style.width = Math.max(0, Math.min(100, g.ram_pct)) + '%';
      }).catch(function(){});
  }

  function clockTick(){
    var d = new Date();
    var secNow = d.getSeconds();
    if (secNow !== lastClockSec) {
      lastClockSec = secNow;
      injectTools();
      var cp = document.getElementById('god-clock-pill');
      if (cp) {
        cp.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(secNow).padStart(2, '0') + ' • ' + String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
      }
      var brokers = window.__RADA_ACTIVE_BROKERS__ || [];
      if (brokers.length > 0 || window.__RADA_CF_443_URL__) {
        if (!window.__RADA_NET_UP_SINCE__) window.__RADA_NET_UP_SINCE__ = Date.now(); upStart = window.__RADA_NET_UP_SINCE__;
        var upSec = Math.floor((Date.now() - upStart) / 1000);
        if (upSec > (window.__RADA_NET_BEST_SEC__ || 0)) window.__RADA_NET_BEST_SEC__ = upSec; localStorage.setItem('rada_net_best_sec', String(upSec)); bestUp = window.__RADA_NET_BEST_SEC__ || 0;
        var netCard = document.getElementById('god-card-net');
        if (netCard) {
          var bs = netCard.querySelectorAll('b');
          if (bs[1] && /^\d{2}:\d{2}$/.test(bs[1].textContent.trim())) bs[1].textContent = fmtDur(upSec);
          if (bs[2] && /^\d{2}:\d{2}$/.test(bs[2].textContent.trim())) bs[2].textContent = fmtDur(bestUp);
        }
      } else {
        upStart = 0; window.__RADA_NET_UP_SINCE__ = 0;
      }
    }
    requestAnimationFrame(clockTick);
  }
  requestAnimationFrame(clockTick);
  setInterval(pollHwSmooth, 1200);
})();
