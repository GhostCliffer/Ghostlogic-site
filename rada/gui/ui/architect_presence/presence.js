(function(){
  if (window._radaPresenceOk) return;
  window._radaPresenceOk = true;
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  var guestTopic = 'ghostlogic_rada_live_guests_v1';
  var tunnelTopic = 'ghostlogic_rada_tunnel_url_v1';
  var ntfyBase = 'https://' + 'ntfy.sh/';
  var guestId = '';
  try { guestId = localStorage.getItem('rada_guest_uid') || ''; } catch(e){}
  if (!guestId) {
    guestId = 'G-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    try { localStorage.setItem('rada_guest_uid', guestId); } catch(e){}
  }
  var devLabel = /Android/i.test(navigator.userAgent) ? (window.Capacitor ? 'APK Android' : 'Планшет/Телефон') : (/iPad|iPhone/i.test(navigator.userAgent) ? 'iOS' : 'Браузер ПК');

  if (isLocalPC) {
    var remoteGuests = {};
    function pollIndependentGuests(){
      fetch(ntfyBase + guestTopic + '/json?poll=1&since=35s', { cache: 'no-store' })
        .then(function(r){ return r.text(); })
        .then(function(txt){
          var now = Date.now();
          txt.split('\n').forEach(function(line){
            if (!line.trim()) return;
            try {
              var ev = JSON.parse(line);
              if (ev && ev.message) {
                var p = JSON.parse(ev.message);
                if (p && p.id) remoteGuests[p.id] = { dev: p.dev || 'Гость', ts: now };
              }
            } catch(e){}
          });
          Object.keys(remoteGuests).forEach(function(k){ if (now - remoteGuests[k].ts > 30000) delete remoteGuests[k]; });
          var listBox = document.getElementById('indep-guests-box');
          var keys = Object.keys(remoteGuests);
          if (!listBox) {
            var allDivs = document.querySelectorAll('div');
            for (var i = 0; i < allDivs.length; i++) {
              if (allDivs[i].textContent && allDivs[i].textContent.indexOf('Гостей онлайн:') !== -1 && allDivs[i].children.length <= 2) {
                listBox = document.createElement('div');
                listBox.id = 'indep-guests-box';
                listBox.style.cssText = 'margin-top:6px;font-size:11px;color:#7ce8ff;line-height:1.4;';
                allDivs[i].parentNode.appendChild(listBox);
                break;
              }
            }
          }
          if (listBox) {
            listBox.innerHTML = keys.length
              ? ('<b>Внешний радар (без туннеля): ' + keys.length + '</b><br>' + keys.map(function(k){ return '• ' + k + ' (' + remoteGuests[k].dev + ')'; }).join('<br>'))
              : 'Внешний радар: гостей на сайте нет';
          }
        })
        .catch(function(){});
    }
    setInterval(pollIndependentGuests, 4000);
    setTimeout(pollIndependentGuests, 1000);
    return;
  }

  function sendGuestBeacon(){
    fetch(ntfyBase + guestTopic, { method: 'POST', body: JSON.stringify({ id: guestId, dev: devLabel }) }).catch(function(){});
  }
  sendGuestBeacon();
  setInterval(sendGuestBeacon, 7000);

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
  function verifyCandidate(candUrl){
    if (!candUrl) { setOffline(); return; }
    var base = candUrl.replace(/\/+$/, '');
    fetch(base + '/health?t=' + Date.now(), { cache: 'no-store' })
      .then(function(hr){ if (hr.ok) setOnline(base); else setOffline(); })
      .catch(function(){ setOffline(); });
  }
  function checkArchitect(){
    fetch(ntfyBase + tunnelTopic + '/json?poll=1&since=20m', { cache: 'no-store' })
      .then(function(r){ return r.text(); })
      .then(function(txt){
        var lines = txt.trim().split('\n');
        var lastCfg = null;
        for (var i = lines.length - 1; i >= 0; i--) {
          if (!lines[i].trim()) continue;
          try {
            var ev = JSON.parse(lines[i]);
            if (ev && ev.message) { lastCfg = JSON.parse(ev.message); break; }
          } catch(e){}
        }
        if (lastCfg && lastCfg.host && lastCfg.status !== 'offline') {
          verifyCandidate(lastCfg.host);
          return;
        }
        var hostJsonUrl = (location.protocol === 'file:' || Boolean(window.Capacitor))
          ? ('https://' + 'ghostcliffer.github.io/Ghostlogic-site/rada/host.json?t=' + Date.now())
          : ('host.json?t=' + Date.now());
        return fetch(hostJsonUrl, { cache: 'no-store' })
          .then(function(r){ return r.json(); })
          .then(function(cfg){ verifyCandidate(cfg && cfg.status !== 'offline' ? cfg.host : ''); });
      })
      .catch(function(){ setOffline(); });
  }
  checkArchitect();
  setInterval(checkArchitect, 3500);

  function sendExternalMessage(txt){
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
  }

  function hookStartCycle(){
    if (typeof window.startCycle === 'function' && !window.startCycle._extHooked) {
      var origStart = window.startCycle;
      window.startCycle = function(qText, isTest){
        if (isTest) return origStart.apply(this, arguments);
        sendExternalMessage(qText);
      };
      window.startCycle._extHooked = true;
    }
  }
  hookStartCycle();
  setInterval(hookStartCycle, 500);
})();
