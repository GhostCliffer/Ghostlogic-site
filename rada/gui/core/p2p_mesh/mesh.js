(function(){
  if (window._radaP2pOk) return;
  window._radaP2pOk = true;
  var HOST_PEER_ID = 'ghostlogic-rada-architect-core-v1';
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  window.__RADA_P2P_PEERS__ = {};

  function bootP2P(){
    if (typeof window.Peer !== 'function') { setTimeout(bootP2P, 300); return; }

    if (isLocalPC) {
      var hostPeer = null;
      function startHost(){
        try { if (hostPeer) hostPeer.destroy(); } catch(e){}
        hostPeer = new window.Peer(HOST_PEER_ID, { debug: 0 });
        hostPeer.on('open', function(){
          window.__RADA_P2P_HOST_READY__ = true;
        });
        hostPeer.on('connection', function(conn){
          var pid = conn.peer || ('peer-' + Math.random().toString(36).slice(2, 6));
          var dev = (conn.metadata && conn.metadata.dev) ? conn.metadata.dev : 'P2P_УСТРОЙСТВО';
          window.__RADA_P2P_PEERS__[pid] = { dev: dev, ts: Date.now() };
          conn.on('data', function(msg){
            window.__RADA_P2P_PEERS__[pid] = { dev: dev, ts: Date.now() };
            if (!msg || typeof msg !== 'object') return;
            if (msg.type === 'ping') {
              try { conn.send({ type: 'pong', ts: Date.now() }); } catch(e){}
            } else if (msg.type === 'ask' && msg.text) {
              fetch('http://' + '127.0.0.1' + ':8000/api/chat_sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text: msg.text })
              })
              .then(function(r){ return r.json(); })
              .then(function(d){
                try { conn.send({ type: 'answer', id: msg.id, reply: d.reply || ('[Ошибка] ' + (d.error || 'нет ответа')) }); } catch(e){}
              })
              .catch(function(){
                try { conn.send({ type: 'answer', id: msg.id, reply: '[Ошибка] Локальное ядро 8000 не ответило' }); } catch(e){}
              });
            }
          });
          conn.on('close', function(){ delete window.__RADA_P2P_PEERS__[pid]; });
          conn.on('error', function(){ delete window.__RADA_P2P_PEERS__[pid]; });
        });
        hostPeer.on('disconnected', function(){
          window.__RADA_P2P_HOST_READY__ = false;
          setTimeout(function(){ try { hostPeer.reconnect(); } catch(e){ startHost(); } }, 2000);
        });
        hostPeer.on('error', function(){
          window.__RADA_P2P_HOST_READY__ = false;
          setTimeout(startHost, 4000);
        });
      }
      startHost();
      return;
    }

    var topLeft = document.getElementById('top-left');
    var badge = document.getElementById('architect-presence-line') || document.createElement('div');
    badge.id = 'architect-presence-line';
    badge.style.cssText = 'position:fixed;top:44px;left:28px;font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:10.5px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#ff7b89;text-shadow:0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65);pointer-events:none;z-index:4;transition:color .35s,text-shadow .35s;';
    badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
    if (!badge.parentNode && topLeft) document.body.appendChild(badge);

    var devLabel = Boolean(window.Capacitor) ? 'Android APK' : (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Планшет/Телефон' : 'Браузер ПК');
    var clientPeer = null;
    var activeConn = null;
    var pendingCallbacks = {};

    function setP2POnline(){
      window.__RADA_P2P_ONLINE__ = true;
      badge.style.color = '#47e89b';
      badge.style.textShadow = '0 2px 0 #07111e,0 0 14px rgba(71,232,155,0.85)';
      badge.textContent = 'АРХИТЕКТОР В СЕТИ (P2P) • МОЖНО ПОЛУЧАТЬ ОТВЕТ';
      var dot = document.getElementById('dot');
      var act = document.getElementById('act');
      if (dot && !dot.classList.contains('busy')) dot.className = 'online';
      if (act && act.textContent.indexOf('не в сети') !== -1) act.textContent = 'ожидание';
    }
    function setP2POffline(){
      window.__RADA_P2P_ONLINE__ = false;
      activeConn = null;
      badge.style.color = '#ff7b89';
      badge.style.textShadow = '0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65)';
      badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
      var dot = document.getElementById('dot');
      if (dot) dot.className = '';
    }

    function connectToArchitect(){
      if (activeConn && activeConn.open) {
        try { activeConn.send({ type: 'ping' }); } catch(e){ setP2POffline(); }
        return;
      }
      if (!clientPeer || clientPeer.destroyed) {
        clientPeer = new window.Peer({ debug: 0 });
        clientPeer.on('open', function(){ dialHost(); });
        clientPeer.on('error', function(){ setP2POffline(); });
      } else if (clientPeer.open) {
        dialHost();
      }
    }

    function dialHost(){
      try {
        var conn = clientPeer.connect(HOST_PEER_ID, { reliable: true, metadata: { dev: devLabel } });
        conn.on('open', function(){
          activeConn = conn;
          setP2POnline();
        });
        conn.on('data', function(msg){
          if (msg && msg.type === 'answer' && msg.id && pendingCallbacks[msg.id]) {
            var cb = pendingCallbacks[msg.id];
            delete pendingCallbacks[msg.id];
            cb(msg.reply);
          }
        });
        conn.on('close', function(){ if (activeConn === conn) setP2POffline(); });
        conn.on('error', function(){ if (activeConn === conn) setP2POffline(); });
      } catch(e){ setP2POffline(); }
    }

    connectToArchitect();
    setInterval(connectToArchitect, 3000);

    function sendViaP2P(txt){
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
      if (!activeConn || !activeConn.open) {
        if (ea) ea.textContent = 'Архитектор не в сети. P2P-соединение невозможно.';
        return;
      }
      if (dot) dot.className = 'busy';
      if (act) act.textContent = 'P2P запрос к хосту...';
      var reqId = 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      pendingCallbacks[reqId] = function(ans){
        if (dot) dot.className = 'online';
        if (act) act.textContent = 'ожидание';
        if (ea) ea.textContent = ans;
        if (histEl) {
          var rDiv = document.createElement('div');
          rDiv.className = 'msg-r';
          rDiv.innerHTML = '<span>РАДА</span>' + ans.replace(/</g, '&lt;');
          histEl.appendChild(rDiv);
          histEl.scrollTop = histEl.scrollHeight;
        }
      };
      try {
        activeConn.send({ type: 'ask', id: reqId, text: txt });
      } catch(e){
        delete pendingCallbacks[reqId];
        setP2POffline();
        if (ea) ea.textContent = 'P2P-канал прерван.';
      }
    }

    function hookP2PSend(){
      if (typeof window.startCycle === 'function' && !window.startCycle._p2pHooked) {
        var origStart = window.startCycle;
        window.startCycle = function(qText, isTest){
          if (isTest) return origStart.apply(this, arguments);
          sendViaP2P(qText);
        };
        window.startCycle._p2pHooked = true;
      }
      var sendBtn = document.getElementById('send');
      var chatEl = document.getElementById('chat');
      if (sendBtn && !sendBtn._p2pHooked) {
        sendBtn._p2pHooked = true;
        sendBtn.addEventListener('click', function(e){
          var txt = chatEl ? (chatEl.value || '').trim() : '';
          if (!txt) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          chatEl.value = '';
          sendViaP2P(txt);
        }, true);
      }
    }
    hookP2PSend();
    setInterval(hookP2PSend, 300);
  }
  bootP2P();
})();
