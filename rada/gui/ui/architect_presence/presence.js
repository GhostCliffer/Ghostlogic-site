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
    window.__RADA_TUNNEL_HOST__ = clean;
    badge.style.color = '#47e89b';
    badge.style.textShadow = '0 2px 0 #07111e,0 0 14px rgba(71,232,155,0.85)';
    badge.textContent = 'АРХИТЕКТОР В СЕТИ • МОЖНО ПОЛУЧАТЬ ОТВЕТ';
    var dot = document.getElementById('dot');
    if (dot && !dot.classList.contains('busy')) dot.classList.add('online');
  }
  function setOffline(){
    window.__RADA_TUNNEL_HOST__ = '';
    badge.style.color = '#ff7b89';
    badge.style.textShadow = '0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65)';
    badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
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

  var chatInput = document.getElementById('chat');
  if (chatInput) {
    chatInput.addEventListener('keydown', function(e){
      if (e.key !== 'Enter' || e.shiftKey) return;
      var txt = (chatInput.value || '').trim();
      if (!txt) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      chatInput.value = '';
      var histEl = document.getElementById('chat-hist');
      var ether = document.getElementById('ether');
      var eq = document.getElementById('ether-q');
      var ea = document.getElementById('ether-a');
      var dot = document.getElementById('dot');
      if (histEl) {
        var uDiv = document.createElement('div');
        uDiv.className = 'msg-u';
        uDiv.innerHTML = '<span>ВЫ</span>' + txt.replace(/</g, '&lt;');
        histEl.appendChild(uDiv);
        histEl.scrollTop = histEl.scrollHeight;
      }
      if (eq) eq.textContent = txt;
      if (ea) ea.textContent = '...';
      if (ether) ether.classList.add('show');
      if (!window.__RADA_TUNNEL_HOST__) {
        if (ea) ea.textContent = 'Архитектор не в сети. Соединение невозможно.';
        return;
      }
      if (dot) { dot.classList.remove('online'); dot.classList.add('busy'); }
      fetch('https://' + window.__RADA_TUNNEL_HOST__ + '/api/chat_sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: txt })
      })
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (dot) { dot.classList.remove('busy'); dot.classList.add('online'); }
        var ans = (d && d.reply) ? d.reply : ('[Ошибка] ' + ((d && d.error) || 'нет ответа'));
        if (ea) ea.textContent = ans;
        if (histEl) {
          var rDiv = document.createElement('div');
          rDiv.className = 'msg-r';
          rDiv.innerHTML = '<span>РАДА</span>' + ans.replace(/</g, '&lt;');
          histEl.appendChild(rDiv);
          histEl.scrollTop = histEl.scrollHeight;
        }
      })
      .catch(function(){
        if (dot) dot.classList.remove('busy');
        if (ea) ea.textContent = 'Связь с Архитектором прервана.';
      });
    }, true);
  }
})();
