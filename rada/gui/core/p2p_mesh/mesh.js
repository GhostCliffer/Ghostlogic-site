(function(){
  if (window._radaP2pOk) return;
  window._radaP2pOk = true;
  var BROKER_URL = 'wss://' + 'broker.emqx.io:8084/mqtt';
  var TOPIC_PRESENCE = 'ghostlogic/rada/architect/presence_v1';
  var TOPIC_REQ = 'ghostlogic/rada/architect/req_v1';
  var TOPIC_RES = 'ghostlogic/rada/architect/res_v1/';
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  window.__RADA_P2P_PEERS__ = {};

  function bootMesh(){
    if (!window.mqtt || typeof window.mqtt.connect !== 'function') { setTimeout(bootMesh, 200); return; }

    if (isLocalPC) {
      var clientId = 'rada_arch_host_' + Math.random().toString(36).slice(2, 8);
      var client = window.mqtt.connect(BROKER_URL, {
        clientId: clientId,
        keepalive: 10,
        reconnectPeriod: 2000,
        will: {
          topic: TOPIC_PRESENCE,
          payload: JSON.stringify({ status: 'offline', ts: Date.now() }),
          qos: 1,
          retain: true
        }
      });
      client.on('connect', function(){
        window.__RADA_P2P_HOST_READY__ = true;
        client.publish(TOPIC_PRESENCE, JSON.stringify({ status: 'online', ts: Date.now() }), { qos: 1, retain: true });
        client.subscribe(TOPIC_REQ, { qos: 1 });
      });
      client.on('offline', function(){ window.__RADA_P2P_HOST_READY__ = false; });
      client.on('error', function(){ window.__RADA_P2P_HOST_READY__ = false; });
      client.on('message', function(topic, payload){
        if (topic !== TOPIC_REQ) return;
        try {
          var msg = JSON.parse(payload.toString());
          if (!msg || !msg.cid) return;
          var dev = msg.dev || 'P2P_УСТРОЙСТВО';
          window.__RADA_P2P_PEERS__[msg.cid] = { dev: dev, ts: Date.now() };
          if (msg.type === 'ping') {
            client.publish(TOPIC_RES + msg.cid, JSON.stringify({ type: 'pong', ts: Date.now() }), { qos: 0 });
          } else if (msg.type === 'bye') {
            delete window.__RADA_P2P_PEERS__[msg.cid];
          } else if (msg.type === 'ask' && msg.text) {
            fetch('http://' + '127.0.0.1' + ':8000/api/chat_sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: msg.text })
            })
            .then(function(r){ return r.json(); })
            .then(function(d){
              client.publish(TOPIC_RES + msg.cid, JSON.stringify({
                type: 'answer',
                id: msg.id,
                reply: d.reply || ('[Ошибка] ' + (d.error || 'нет ответа'))
              }), { qos: 1 });
            })
            .catch(function(){
              client.publish(TOPIC_RES + msg.cid, JSON.stringify({
                type: 'answer',
                id: msg.id,
                reply: '[Ошибка] Локальное ядро 8000 не ответило'
              }), { qos: 1 });
            });
          }
        } catch(e){}
      });
      setInterval(function(){
        var now = Date.now();
        Object.keys(window.__RADA_P2P_PEERS__).forEach(function(k){
          if (now - window.__RADA_P2P_PEERS__[k].ts > 15000) delete window.__RADA_P2P_PEERS__[k];
        });
        if (client && client.connected) {
          client.publish(TOPIC_PRESENCE, JSON.stringify({ status: 'online', ts: now }), { qos: 0, retain: true });
        }
      }, 5000);
      window.addEventListener('beforeunload', function(){
        try { client.publish(TOPIC_PRESENCE, JSON.stringify({ status: 'offline', ts: Date.now() }), { qos: 1, retain: true }); } catch(e){}
      });
      return;
    }
    var topLeft = document.getElementById('top-left');
    var badge = document.getElementById('architect-presence-line') || document.createElement('div');
    badge.id = 'architect-presence-line';
    badge.style.cssText = 'position:fixed;top:44px;left:28px;font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:10.5px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#ff7b89;text-shadow:0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65);pointer-events:none;z-index:4;transition:color .35s,text-shadow .35s;';
    badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
    if (!badge.parentNode && topLeft) document.body.appendChild(badge);

    var myCid = 'guest_' + Math.random().toString(36).slice(2, 9);
    var devLabel = Boolean(window.Capacitor) ? 'Android APK' : (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Планшет/Телефон' : 'Браузер ПК');
    var pendingCallbacks = {};
    var archOnline = false;

    function setOnlineUI(){
      archOnline = true;
      window.__RADA_P2P_ONLINE__ = true;
      badge.style.color = '#47e89b';
      badge.style.textShadow = '0 2px 0 #07111e,0 0 14px rgba(71,232,155,0.85)';
      badge.textContent = 'АРХИТЕКТОР В СЕТИ (P2P) • МОЖНО ПОЛУЧАТЬ ОТВЕТ';
      var dot = document.getElementById('dot');
      var act = document.getElementById('act');
      if (dot && !dot.classList.contains('busy')) dot.className = 'online';
      if (act && act.textContent.indexOf('не в сети') !== -1) act.textContent = 'ожидание';
    }
    function setOfflineUI(){
      archOnline = false;
      window.__RADA_P2P_ONLINE__ = false;
      badge.style.color = '#ff7b89';
      badge.style.textShadow = '0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65)';
      badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
      var dot = document.getElementById('dot');
      if (dot) dot.className = '';
    }

    var guestClient = window.mqtt.connect(BROKER_URL, {
      clientId: myCid,
      keepalive: 10,
      reconnectPeriod: 2000,
      will: {
        topic: TOPIC_REQ,
        payload: JSON.stringify({ type: 'bye', cid: myCid }),
        qos: 0
      }
    });

    guestClient.on('connect', function(){
      guestClient.subscribe(TOPIC_PRESENCE, { qos: 1 });
      guestClient.subscribe(TOPIC_RES + myCid, { qos: 1 });
      guestClient.publish(TOPIC_REQ, JSON.stringify({ type: 'ping', cid: myCid, dev: devLabel }), { qos: 0 });
    });

    guestClient.on('message', function(topic, payload){
      try {
        var msg = JSON.parse(payload.toString());
        if (topic === TOPIC_PRESENCE) {
          if (msg && msg.status === 'online') {
            setOnlineUI();
            guestClient.publish(TOPIC_REQ, JSON.stringify({ type: 'ping', cid: myCid, dev: devLabel }), { qos: 0 });
          } else {
            setOfflineUI();
          }
        } else if (topic === TOPIC_RES + myCid) {
          if (msg && msg.type === 'pong') {
            setOnlineUI();
          } else if (msg && msg.type === 'answer' && msg.id && pendingCallbacks[msg.id]) {
            var cb = pendingCallbacks[msg.id];
            delete pendingCallbacks[msg.id];
            cb(msg.reply);
          }
        }
      } catch(e){}
    });

    setInterval(function(){
      if (guestClient && guestClient.connected) {
        guestClient.publish(TOPIC_REQ, JSON.stringify({ type: 'ping', cid: myCid, dev: devLabel }), { qos: 0 });
      }
    }, 4500);

    function sendViaMesh(txt){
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
      if (!archOnline || !guestClient || !guestClient.connected) {
        if (ea) ea.textContent = 'Архитектор не в сети. Соединение невозможно.';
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
      guestClient.publish(TOPIC_REQ, JSON.stringify({
        type: 'ask',
        id: reqId,
        cid: myCid,
        dev: devLabel,
        text: txt
      }), { qos: 1 });
    }

    function hookMeshSend(){
      if (typeof window.startCycle === 'function' && !window.startCycle._meshHooked) {
        var origStart = window.startCycle;
        window.startCycle = function(qText, isTest){
          if (isTest) return origStart.apply(this, arguments);
          sendViaMesh(qText);
        };
        window.startCycle._meshHooked = true;
      }
      var sendBtn = document.getElementById('send');
      var chatEl = document.getElementById('chat');
      if (sendBtn && !sendBtn._meshHooked) {
        sendBtn._meshHooked = true;
        sendBtn.addEventListener('click', function(e){
          var txt = chatEl ? (chatEl.value || '').trim() : '';
          if (!txt) return;
          e.preventDefault();
          e.stopImmediatePropagation();
          chatEl.value = '';
          sendViaMesh(txt);
        }, true);
      }
    }
    hookMeshSend();
    setInterval(hookMeshSend, 300);
  }
  bootMesh();
})();
