(function(){
  if (window._radaPresenceOk) return;
  window._radaPresenceOk = true;
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  if (isLocalPC) return;

  var fixedHost = 'https://' + 'ghostlogic-rada-core.serveo.net';
  var rawHostUrl = 'https://' + 'https://githubusercontent.com';
  var guestId = '';
  try { guestId = localStorage.getItem('rada_guest_uid') || ''; } catch(e){}
  if (!guestId) {
    guestId = 'G-' + Math.random().toString(36).slice(2, 7).toUpperCase();
    try { localStorage.setItem('rada_guest_uid', guestId); } catch(e){}
  }
  var devSource = Boolean(window.Capacitor) ? 'ANDROID_APK' : (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'TABLET_WEB' : 'WEB_GUEST');

  var topLeft = document.getElementById('top-left');
  if (!topLeft) return;
  var badge = document.createElement('div');
  badge.id = 'architect-presence-line';
  badge.style.cssText = 'position:fixed;top:44px;left:28px;font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:10.5px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#ff7b89;text-shadow:0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65);pointer-events:none;z-index:4;transition:color .35s,text-shadow .35s;';
  badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
  document.body.appendChild(badge);

  function pingHost(cleanHost){
    fetch('https://' + cleanHost + '/client_ping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cid: guestId, source: devSource })
    }).catch(function(){});
  }

  function setOnline(hostUrl){
    var clean = hostUrl.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    window.__RADA_TUNNEL_HOST__ = clean;
    badge.style.color = '#47e89b';
    badge.style.textShadow = '0 2px 0 #07111e,0 0 14px rgba(71,232,155,0.85)';
    badge.textContent = 'АРХИТЕКТОР В СЕТИ • МОЖНО ПОЛУЧАТЬ ОТВЕТ';
    var dot = document.getElementById('dot');
    var act = document.getElementById('act');
    if (dot && !dot.classList.contains('busy')) dot.className = 'online';
    if (act && act.textContent.indexOf('не в сети') !== -1) act.textContent = 'ожидание';
    pingHost(clean);
  }
  function setOffline(){
    window.__RADA_TUNNEL_HOST__ = '';
    badge.style.color = '#ff7b89';
    badge.style.textShadow = '0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65)';
    badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
    var dot = document.getElementById('dot');
    if (dot) dot.className = '';
  }
  function tryUrl(url){
    return fetch(url.replace(/\/+$/, '') + '/health?t=' + Date.now(), { cache: 'no-store' })
      .then(function(r){ return r.ok ? url : ''; })
      .catch(function(){ return ''; });
  }
  async function checkArchitect(){
    var okFixed = await tryUrl(fixedHost);
    if (okFixed) { setOnline(okFixed); return; }
    try {
      var r = await fetch(rawHostUrl + '?t=' + Date.now(), { cache: 'no-store' });
      var cfg = await r.json();
      if (cfg && cfg.status !== 'offline' && cfg.host) {
        var okDyn = await tryUrl(cfg.host);
        if (okDyn) { setOnline(okDyn); return; }
      }
    } catch(e){}
    setOffline();
  }
  checkArchitect();
  setInterval(checkArchitect, 3500);

  function sendExternalMessage(txt){
    var histEl = document.getElementById('chat-hist');
    var ether = document.getElementById('ether');
    var eq = document.getElementById('ether-q');
    var ea = document.getElementById('ether-a');
    var dot = document.getElementById('dot');
    var act = document.getElementById('act');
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
    if (dot) dot.className = 'busy';
    if (act) act.textContent = 'обращение к хосту...';
    fetch('https://' + window.__RADA_TUNNEL_HOST__ + '/api/chat_sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: txt })
    })
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (dot) dot.className = 'online';
      if (act) act.textContent = 'ожидание';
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
      if (dot) dot.className = '';
      if (act) act.textContent = 'связь прервана';
      if (ea) ea.textContent = 'Связь с Архитектором прервана.';
    });
  }

  function hookAllSendPaths(){
    if (typeof window.startCycle === 'function' && !window.startCycle._extHooked) {
      var origStart = window.startCycle;
      window.startCycle = function(qText, isTest){
        if (isTest) return origStart.apply(this, arguments);
        sendExternalMessage(qText);
      };
      window.startCycle._extHooked = true;
    }
    var sendBtn = document.getElementById('send');
    var chatEl = document.getElementById('chat');
    if (sendBtn && !sendBtn._extHooked) {
      sendBtn._extHooked = true;
      sendBtn.addEventListener('click', function(e){
        var txt = chatEl ? (chatEl.value || '').trim() : '';
        if (!txt) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        chatEl.value = '';
        sendExternalMessage(txt);
      }, true);
    }
  }
  hookAllSendPaths();
  setInterval(hookAllSendPaths, 300);
})();
