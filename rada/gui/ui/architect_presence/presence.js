(function(){
  if (window._radaPresenceOk) return;
  window._radaPresenceOk = true;
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  if (isLocalPC) return;
  var topLeft = document.getElementById('top-left');
  if (!topLeft) return;
  var badge = document.createElement('div');
  badge.id = 'architect-presence-line';
  badge.style.cssText = 'position:fixed;top:44px;left:28px;font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:10.5px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#ff7b89;text-shadow:0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65);pointer-events:none;z-index:4;transition:color .35s,text-shadow .35s;';
  badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
  document.body.appendChild(badge);
  function setOnline(hostUrl){
    var clean = hostUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    var changed = (window.__RADA_TUNNEL_HOST__ !== clean);
    window.__RADA_TUNNEL_HOST__ = clean;
    badge.style.color = '#47e89b';
    badge.style.textShadow = '0 2px 0 #07111e,0 0 14px rgba(71,232,155,0.85)';
    badge.textContent = 'АРХИТЕКТОР В СЕТИ • МОЖНО ПОЛУЧАТЬ ОТВЕТ';
    if ((changed || !window.ws || window.ws.readyState > 1) && typeof window.connectWS === 'function') {
      try { if (window.ws) window.ws.close(); } catch(e){}
      window.connectWS();
    }
  }
  function setOffline(){
    window.__RADA_TUNNEL_HOST__ = '';
    badge.style.color = '#ff7b89';
    badge.style.textShadow = '0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65)';
    badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
    try { if (window.ws) window.ws.close(); } catch(e){}
    var dot = document.getElementById('dot');
    if (dot) dot.classList.remove('online');
  }
  function checkArchitect(){
    var hostJsonUrl = (location.protocol === 'file:' || Boolean(window.Capacitor))
      ? ('https://' + 'ghostcliffer.github.io/Ghostlogic-site/rada/host.json?t=' + Date.now())
      : ('host.json?t=' + Date.now());
    fetch(hostJsonUrl, { cache: 'no-store' })
      .then(function(r){ return r.json(); })
      .then(function(cfg){
        if (!cfg || !cfg.host || cfg.status === 'offline') { setOffline(); return; }
        var base = cfg.host.replace(/\/+$/, '');
        return fetch(base + '/health?t=' + Date.now(), { cache: 'no-store' })
          .then(function(hr){ if (hr.ok) setOnline(base); else setOffline(); })
          .catch(function(){ setOffline(); });
      })
      .catch(function(){ setOffline(); });
  }
  checkArchitect();
  setInterval(checkArchitect, 4000);
})();
