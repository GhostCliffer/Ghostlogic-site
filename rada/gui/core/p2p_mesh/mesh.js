(function(){
  if (window._radaP2pOk) return;
  window._radaP2pOk = true;
  var BROKERS = [
    { name: 'EMQX', url: 'wss://' + 'broker.emqx.io:8084/mqtt' },
    { name: 'MOSQUITTO', url: 'wss://' + 'test.mosquitto.org:8081/mqtt' },
    { name: 'HIVEMQ', url: 'wss://' + 'https://hivemq.com' }
  ];
  var TOPIC_PRESENCE = 'ghostlogic/rada/arch/presence_v2';
  var TOPIC_REQ = 'ghostlogic/rada/arch/req_v2';
  var TOPIC_RES = 'ghostlogic/rada/arch/res_v2/';
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  window.__RADA_P2P_PEERS__ = {};
  window.__RADA_ACTIVE_BROKERS__ = [];

  function bootMesh(){
    if (!window.mqtt || typeof window.mqtt.connect !== 'function') { setTimeout(bootMesh, 200); return; }

    if (isLocalPC) {
      var seenReq = {};
      var clients = [];
      function broadcastPresence(st){
        var pl = JSON.stringify({ status: st, ts: Date.now() });
        clients.forEach(function(c){
          if (c && c.connected) {
            try { c.publish(TOPIC_PRESENCE, pl, { qos: 0, retain: true }); } catch(e){}
          }
        });
      }
      BROKERS.forEach(function(b){
        try {
          var cid = 'rada_host_' + b.name + '_' + Math.random().toString(36).slice(2, 6);
          var cl = window.mqtt.connect(b.url, {
            clientId: cid,
            keepalive: 12,
            reconnectPeriod: 3000,
            will: { topic: TOPIC_PRESENCE, payload: JSON.stringify({ status: 'offline', ts: Date.now() }), qos: 0, retain: true }
          });
          cl.on('connect', function(){
            if (window.__RADA_ACTIVE_BROKERS__.indexOf(b.name) === -1) window.__RADA_ACTIVE_BROKERS__.push(b.name);
            window.__RADA_P2P_HOST_READY__ = true;
            cl.publish(TOPIC_PRESENCE, JSON.stringify({ status: 'online', ts: Date.now() }), { qos: 0, retain: true });
            cl.subscribe(TOPIC_REQ, { qos: 0 });
          });
          cl.on('close', function(){
            window.__RADA_ACTIVE_BROKERS__ = window.__RADA_ACTIVE_BROKERS__.filter(function(x){ return x !== b.name; });
            window.__RADA_P2P_HOST_READY__ = window.__RADA_ACTIVE_BROKERS__.length > 0;
          });
          cl.on('error', function(){});
          cl.on('message', function(topic, payload){
            if (topic !== TOPIC_REQ) return;
            try {
              var msg = JSON.parse(payload.toString());
              if (!msg || !msg.cid) return;
              var dev = msg.dev || 'P2P_УСТРОЙСТВО';
              window.__RADA_P2P_PEERS__[msg.cid] = { dev: dev, ts: Date.now() };
              if (msg.type === 'ping') {
                cl.publish(TOPIC_RES + msg.cid, JSON.stringify({ type: 'pong', ts: Date.now() }), { qos: 0 });
              } else if (msg.type === 'bye') {
                delete window.__RADA_P2P_PEERS__[msg.cid];
              } else if (msg.type === 'ask' && msg.text && msg.id) {
                if (seenReq[msg.id]) return;
                seenReq[msg.id] = Date.now();
                var localApi = 'http://' + '127.0.0.1' + ':8000/api/chat_sync';
                fetch(localApi, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ text: msg.text })
                })
                .then(function(r){ return r.json(); })
                .then(function(d){
                  var full = (d && d.reply) ? d.reply : ('[Ошибка] ' + ((d && d.error) || 'нет ответа'));
                  var chunkSize = 380;
                  var total = Math.max(1, Math.ceil(full.length / chunkSize));
                  for (var idx = 0; idx < total; idx++) {
                    var part = full.slice(idx * chunkSize, (idx + 1) * chunkSize);
                    var pkt = JSON.stringify({ type: 'chunk', id: msg.id, idx: idx, total: total, text: part });
                    clients.forEach(function(c2){
                      if (c2 && c2.connected) {
                        try { c2.publish(TOPIC_RES + msg.cid, pkt, { qos: 0 }); } catch(e){}
                      }
                    });
                  }
                })
                .catch(function(){
                  var errPkt = JSON.stringify({ type: 'chunk', id: msg.id, idx: 0, total: 1, text: '[Ошибка] Локальное ядро 8000 не ответило' });
                  clients.forEach(function(c2){
                    if (c2 && c2.connected) {
                      try { c2.publish(TOPIC_RES + msg.cid, errPkt, { qos: 0 }); } catch(e){}
                    }
                  });
                });
              }
            } catch(e){}
          });
          clients.push(cl);
        } catch(e){}
      });
      setInterval(function(){
        var now = Date.now();
        Object.keys(window.__RADA_P2P_PEERS__).forEach(function(k){
          if (now - window.__RADA_P2P_PEERS__[k].ts > 16000) delete window.__RADA_P2P_PEERS__[k];
        });
        Object.keys(seenReq).forEach(function(k){ if (now - seenReq[k] > 60000) delete seenReq[k]; });
        if (window.__RADA_ACTIVE_BROKERS__.length > 0) broadcastPresence('online');
      }, 4000);
      window.addEventListener('beforeunload', function(){ broadcastPresence('offline'); });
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
    var lastPongAt = 0;
    var gClients = [];
    var chunkBuffers = {};

    var virtualWs = {
      readyState: 3,
      close: function(){},
      send: function(raw){
        try {
          var parsed = JSON.parse(raw);
          if (!parsed || !parsed.text) return;
          if (virtualWs.readyState !== 1) {
            if (typeof virtualWs.onmessage === 'function') {
              virtualWs.onmessage({ data: JSON.stringify({ type: 'error', text: 'Архитектор не в сети. Соединение невозможно.' }) });
            }
            return;
          }
          var reqId = 'req_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          chunkBuffers[reqId] = { total: 0, parts: {}, done: false };
          var pkt = JSON.stringify({ type: 'ask', id: reqId, cid: myCid, dev: devLabel, text: parsed.text });
          gClients.forEach(function(c){
            if (c && c.connected) {
              try { c.publish(TOPIC_REQ, pkt, { qos: 0 }); } catch(e){}
            }
          });
          setTimeout(function(){
            var st = chunkBuffers[reqId];
            if (st && !st.done) {
              st.done = true;
              if (typeof virtualWs.onmessage === 'function') {
                virtualWs.onmessage({ data: JSON.stringify({ type: 'error', text: 'Таймаут ответа от хоста Архитектора.' }) });
              }
            }
          }, 45000);
        } catch(e){}
      }
    };

    function bindVirtualWs(){
      if (window.ws !== virtualWs) {
        try { if (window.ws && window.ws.close) window.ws.close(); } catch(e){}
        window.ws = virtualWs;
      }
      window.connectWS = function(){ window.ws = virtualWs; };
    }
    bindVirtualWs();
    setInterval(bindVirtualWs, 400);

    function setOnlineUI(){
      lastPongAt = Date.now();
      virtualWs.readyState = 1;
      badge.style.color = '#47e89b';
      badge.style.textShadow = '0 2px 0 #07111e,0 0 14px rgba(71,232,155,0.85)';
      badge.textContent = 'АРХИТЕКТОР В СЕТИ (MESH) • МОЖНО ПОЛУЧАТЬ ОТВЕТ';
      var dot = document.getElementById('dot');
      var act = document.getElementById('act');
      if (dot && !dot.classList.contains('busy')) dot.className = 'online';
      if (act && act.textContent.indexOf('не в сети') !== -1) act.textContent = 'ожидание';
    }
    function setOfflineUI(){
      virtualWs.readyState = 3;
      badge.style.color = '#ff7b89';
      badge.style.textShadow = '0 2px 0 #07111e,0 0 12px rgba(255,90,110,0.65)';
      badge.textContent = 'АРХИТЕКТОР НЕ В СЕТИ • СОЕДИНЕНИЕ НЕВОЗМОЖНО';
      var dot = document.getElementById('dot');
      if (dot) dot.className = '';
    }

    BROKERS.forEach(function(b){
      try {
        var cl = window.mqtt.connect(b.url, {
          clientId: myCid + '_' + b.name,
          keepalive: 12,
          reconnectPeriod: 3000,
          will: { topic: TOPIC_REQ, payload: JSON.stringify({ type: 'bye', cid: myCid }), qos: 0 }
        });
        cl.on('connect', function(){
          cl.subscribe(TOPIC_PRESENCE, { qos: 0 });
          cl.subscribe(TOPIC_RES + myCid, { qos: 0 });
          cl.publish(TOPIC_REQ, JSON.stringify({ type: 'ping', cid: myCid, dev: devLabel }), { qos: 0 });
        });
        cl.on('message', function(topic, payload){
          try {
            var msg = JSON.parse(payload.toString());
            if (topic === TOPIC_PRESENCE) {
              if (msg && msg.status === 'online') {
                setOnlineUI();
                cl.publish(TOPIC_REQ, JSON.stringify({ type: 'ping', cid: myCid, dev: devLabel }), { qos: 0 });
              } else {
                setOfflineUI();
              }
            } else if (topic === TOPIC_RES + myCid) {
              if (msg && msg.type === 'pong') {
                setOnlineUI();
              } else if (msg && msg.type === 'chunk' && msg.id && chunkBuffers[msg.id]) {
                setOnlineUI();
                var st = chunkBuffers[msg.id];
                if (st.done) return;
                st.total = msg.total || 1;
                st.parts[msg.idx] = msg.text || '';
                var got = Object.keys(st.parts).length;
                if (got >= st.total) {
                  st.done = true;
                  var assembled = '';
                  for (var i = 0; i < st.total; i++) assembled += (st.parts[i] || '');
                  if (typeof virtualWs.onmessage === 'function') {
                    virtualWs.onmessage({ data: JSON.stringify({ type: 'token', text: assembled }) });
                    virtualWs.onmessage({ data: JSON.stringify({ type: 'done' }) });
                  }
                }
              }
            }
          } catch(e){}
        });
        gClients.push(cl);
      } catch(e){}
    });

    setInterval(function(){
      var pingPl = JSON.stringify({ type: 'ping', cid: myCid, dev: devLabel });
      gClients.forEach(function(c){
        if (c && c.connected) {
          try { c.publish(TOPIC_REQ, pingPl, { qos: 0 }); } catch(e){}
        }
      });
      if (lastPongAt > 0 && (Date.now() - lastPongAt > 14000)) setOfflineUI();
    }, 4000);
  }
  bootMesh();
})();
