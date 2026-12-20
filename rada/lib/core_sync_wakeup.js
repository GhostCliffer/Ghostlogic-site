(function(){
  if (window._honestSyncV2) return; window._honestSyncV2 = true;

  var activeTunnelHost = '';
  var OrigWS = window.WebSocket;
  window.WebSocket = function(url, protocols){
    var targetUrl = url;
    if (activeTunnelHost && String(url).indexOf('/ws') !== -1) {
      targetUrl = 'wss://' + activeTunnelHost + '/ws';
    }
    return protocols ? new OrigWS(targetUrl, protocols) : new OrigWS(targetUrl);
  };
  window.WebSocket.prototype = OrigWS.prototype;

  function showFactBanner(ok, detail){
    var old = document.getElementById('rada-fact-banner');
    if (old) old.remove();
    var b = document.createElement('div');
    b.id = 'rada-fact-banner';
    var border = ok ? 'rgba(71,232,155,0.85)' : 'rgba(255,77,94,0.88)';
    var bg = ok ? 'linear-gradient(180deg,rgba(8,28,22,0.94),rgba(4,14,11,0.9))' : 'linear-gradient(180deg,rgba(36,10,14,0.94),rgba(18,5,7,0.9))';
    var col = ok ? '#8affc8' : '#ff8a96';
    b.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:99996;padding:10px 22px;border:1px solid ' + border + ';background:' + bg + ';backdrop-filter:blur(8px);box-shadow:0 0 24px ' + (ok ? 'rgba(71,232,155,0.3)' : 'rgba(255,77,94,0.35)') + ';font-size:11px;font-weight:700;letter-spacing:2.2px;color:' + col + ';text-align:center;opacity:0;transition:opacity 0.4s ease;pointer-events:none;';
    b.innerHTML = (ok ? 'СВЯЗЬ С ЯДРОМ УСТАНОВЛЕНА' : 'СВЯЗЬ НЕ УСТАНОВЛЕНА • ЯДРО НЕ В СЕТИ') + '<div style="font-size:9px;font-weight:400;letter-spacing:1.2px;margin-top:3px;opacity:0.85;">' + detail + '</div>';
    document.body.appendChild(b);
    requestAnimationFrame(function(){ b.style.opacity = '1'; });
    setTimeout(function(){ b.style.opacity = '0'; setTimeout(function(){ b.remove(); }, 450); }, ok ? 6500 : 8000);
  }

  function playAwakening(){
    var hudBtn = Array.from(document.querySelectorAll('#real-nav-hud button')).find(function(x){ return x.textContent.indexOf('HUD') !== -1; });
    if (hudBtn && hudBtn.textContent.indexOf('ПОКАЗАТЬ') !== -1) hudBtn.click();
    if (typeof window.flyToTarget === 'function') window.flyToTarget('core');
    window.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    var aggBtn = document.getElementById('btn-test-agg');
    if (aggBtn) aggBtn.click();
  }

  async function probeRealConnection(isFirstBoot){
    var candidates = [];
    if (location.protocol === 'file:' || /^(127\.|localhost|192\.168\.|10\.)/i.test(location.hostname)) {
      candidates.push('http://127.0.0.1:8000');
    }
    try {
      var hr = await fetch(['https:/','ghost-logic.ru','rada','host.json'].join('/') + '?t=' + Date.now(), { cache: 'no-store' });
      if (hr.ok) {
        var hd = await hr.json();
        if (hd && hd.host) {
          var clean = hd.host.replace(/^https?:\/\//i,'').replace(/^wss?:\/\//i,'').replace(/\/+$/,'');
          if (clean) {
            activeTunnelHost = clean;
            candidates.push('https://' + clean);
          }
        }
      }
    } catch(e){}

    var connectedUrl = '';
    for (var i = 0; i < candidates.length; i++) {
      try {
        var ctrl = new AbortController();
        var tid = setTimeout(function(){ ctrl.abort(); }, 2500);
        var res = await fetch(candidates[i] + '/telemetry', { cache: 'no-store', signal: ctrl.signal });
        clearTimeout(tid);
        if (res.ok) { connectedUrl = candidates[i]; break; }
      } catch(e){}
    }

    if (connectedUrl) {
      if (!window._coreIsOnline || isFirstBoot) {
        window._coreIsOnline = true;
        playAwakening();
        showFactBanner(true, 'ХОСТ В СЕТИ: ' + connectedUrl);
      }
    } else {
      if (window._coreIsOnline !== false || isFirstBoot) {
        window._coreIsOnline = false;
        showFactBanner(false, 'ПРОВЕРЕНО: ' + (candidates.join(' | ') || 'ЛОКАЛЬНЫЙ И ВНЕШНИЙ ХОСТ НЕ ОТВЕЧАЮТ'));
      }
    }
  }

  setTimeout(function(){ probeRealConnection(true); }, 900);
  setInterval(function(){ probeRealConnection(false); }, 6000);
})();