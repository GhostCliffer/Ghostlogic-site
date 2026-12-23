(function(){
  if (window._radaP2pOk) return;
  window._radaP2pOk = true;
  var BROKERS = [
    { name: 'EMQX-A', url: 'wss://' + 'broker.emqx.io:8084/mqtt', delay: 0 },
    { name: 'EMQX-B', url: 'wss://' + 'broker.emqx.io:8084/mqtt', delay: 20000 },
    { name: 'HIVEMQ', url: 'wss://' + 'broker.hivemq.' + 'com:8884/mqtt', delay: 1000 }
  ];
  var TOPIC_PRESENCE = 'ghostlogic/rada/arch/presence_v3';
  var TOPIC_REQ = 'ghostlogic/rada/arch/req_v3';
  var TOPIC_RES = 'ghostlogic/rada/arch/res_v3/';
  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  window.__RADA_P2P_PEERS__ = {};
  window.__RADA_ACTIVE_BROKERS__ = [];
  window.__RADA_MESH_STATS__ = { knocks: 0, reachedCore: 0, delivered: 0, errors: 0, logs: [] };

    var outboxQueue = [];
  function flushOutbox(){
    if (!outboxQueue.length) return;
    var active = (window.__RADA_MESH_CLIENTS__ || []).filter(function(c){ return c && c.connected; });
    if (!active.length) return;
    var batch = outboxQueue.splice(0, outboxQueue.length);
    batch.forEach(function(item){
      active.forEach(function(c){
        try { c.publish(item.topic, item.payload, { qos: 1 }); } catch(e){}
      });
    });
  }
  setInterval(flushOutbox, 500);
  function pushMeshLog(lvl, msg){
    var s = window.__RADA_MESH_STATS__;
    s.logs.unshift({ ts: new Date().toTimeString().slice(0, 8), lvl: lvl, msg: msg });
    if (s.logs.length > 40) s.logs.pop();
  }

      window.applyHotMeshCure = function(plan){
    var list = window.__RADA_MESH_CLIENTS__ || [];
    var ka = Number(plan && plan.keepalive_sec) || 5;
    var hoSec = Number(plan && plan.handover_sec) || 13;
    if (window._radaHandoverTimer) clearInterval(window._radaHandoverTimer);
    function rotateNow(){
      list.forEach(function(c){
        if (c && c.options) {
          c.options.keepalive = ka;
          c.options.reschedulePings = false;
          c.options.clientId = 'rada_ho_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
          try { c._silentRotate = true; c.end(true, function(){ c.reconnect(); }); } catch(e){}
        }
      });
    }
    rotateNow();
    window._radaHandoverTimer = setInterval(rotateNow, hoSec * 1000);
    pushMeshLog('OK', 'Эстафетный щит [' + (plan && plan.method_id ? plan.method_id : 'HO') + '] активен (ротация каждые ' + hoSec + 'с)');
  };
  function bootMesh(){
    if (!window.mqtt || typeof window.mqtt.connect !== 'function') { setTimeout(bootMesh, 200); return; }

    if (isLocalPC) {
      var seenReq = {};
      var clients = window.__RADA_MESH_CLIENTS__ = [];
      var corePort = '8000';
      var coreApi = 'http://' + '127.0.0.1' + ':' + corePort + '/api/chat_sync';

      function broadcastPresence(st){
        var pl = JSON.stringify({ status: st, ts: Date.now() });
        clients.forEach(function(c){
          if (c && c.connected) {
            try { c.publish(TOPIC_PRESENCE, pl, { qos: 0, retain: true }); } catch(e){}
          }
        });
      }

      BROKERS.forEach(function(b){ setTimeout(function(){ startBroker(b); }, b.delay || 0); }); function startBroker(b){
        try {
          var cid = 'rada_host_' + b.name + '_' + Date.now().toString(36) + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
          var cl = window.mqtt.connect(b.url, {
            clientId: cid,
            protocolVersion: 4, clean: !isLocalPC, reschedulePings: false, keepalive: 45, connectTimeout: 15000,
            reconnectPeriod: 1500,
            will: { topic: TOPIC_PRESENCE, payload: JSON.stringify({ status: 'offline', ts: Date.now() }), qos: 0, retain: true }
          });
          if (b.name.indexOf('EMQX') !== -1) {
      setInterval(function(){
        if (cl && cl.connected) {
          cl._silentRotate = true;
          cl.options.clientId = 'rada_s38_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
          try { if (!cl.reconnecting) cl.reconnect(); } catch(e){}
        }
      }, 38000);
    }
    cl.on('connect', function(){ cl._silentRotate = false;
            if (window.__RADA_ACTIVE_BROKERS__.indexOf(b.name) === -1) window.__RADA_ACTIVE_BROKERS__.push(b.name);
            window.__RADA_P2P_HOST_READY__ = true;
            pushMeshLog('OK', 'Узел ' + b.name + ' подключён к MESH');
            cl.publish(TOPIC_PRESENCE, JSON.stringify({ status: 'online', ts: Date.now() }), { qos: 0, retain: true });
            cl.subscribe(TOPIC_REQ, { qos: 0 });
          });
          cl.on('close', function(){
            window.__RADA_ACTIVE_BROKERS__ = window.__RADA_ACTIVE_BROKERS__.filter(function(x){ return x !== b.name; });
            window.__RADA_P2P_HOST_READY__ = window.__RADA_ACTIVE_BROKERS__.length > 0;
            if (!cl._silentRotate) pushMeshLog('WARN', 'Узел ' + b.name + ' разорвал соединение, переподключение...'); 
          });
          cl.on('error', function(err){ if (err && /client disconnecting/i.test(err.message || '')) return;
            window.__RADA_MESH_STATS__.errors++;
            pushMeshLog('ERR', 'Сбой брокера ' + b.name + ': ' + ((err && err.message) || 'network'));
          });
          cl.on('message', function(topic, payload){
            if (topic !== TOPIC_REQ) return;
            try {
              var msg = JSON.parse(payload.toString());
              if (!msg || !msg.cid) return;
              var dev = msg.dev || 'УСТРОЙСТВО';
              window.__RADA_P2P_PEERS__[msg.cid] = { dev: dev, ts: Date.now() };
              if (msg.type === 'ping') {
                cl.publish(TOPIC_RES + msg.cid, JSON.stringify({ type: 'pong', ts: Date.now() }), { qos: 0 });
              } else if (msg.type === 'bye') {
                delete window.__RADA_P2P_PEERS__[msg.cid];
                pushMeshLog('INFO', 'Устройство отключилось: ' + dev);
              } else if (msg.type === 'ask' && msg.text && msg.id) {
                if (seenReq[msg.id]) return;
                seenReq[msg.id] = Date.now();
                window.__RADA_MESH_STATS__.knocks++;
                pushMeshLog('INFO', 'Входящий стук [' + dev + '] → принят хостом');
                var ackPkt = JSON.stringify({ type: 'ack', id: msg.id });
                clients.forEach(function(c2){ if (c2 && c2.connected) try { c2.publish(TOPIC_RES + msg.cid, ackPkt, { qos: 1 }); } catch(e){} });

                window.__RADA_MESH_STATS__.reachedCore++;
                fetch(coreApi, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ text: msg.text })
                })
                .then(function(r){ return r.json(); })
                .then(function(d){
                  var full = (d && d.reply) ? d.reply : ('[Ошибка] ' + ((d && d.error) || 'нет ответа'));
                  var chunkSize = 360;
                  var total = Math.max(1, Math.ceil(full.length / chunkSize));
                  for (var idx = 0; idx < total; idx++) {
                    var part = full.slice(idx * chunkSize, (idx + 1) * chunkSize);
                    var pkt = JSON.stringify({ type: 'chunk', id: msg.id, idx: idx, total: total, text: part });
                    clients.forEach(function(c2){
                      if (c2 && c2.connected) {
                        try { c2.publish(TOPIC_RES + msg.cid, pkt, { qos: 1 }); } catch(e){}
                      }
                    });
                  }
                  window.__RADA_MESH_STATS__.delivered++;
                  pushMeshLog('OK', 'Пакет ответа (' + total + ' ч.) отправлен [' + dev + ']');
                })
                .catch(function(e){
                  window.__RADA_MESH_STATS__.errors++;
                  pushMeshLog('ERR', 'Сбой локального ядра при ответе [' + dev + ']: ' + (e && e.message ? e.message : 'fetch fail'));
                  var errPkt = JSON.stringify({ type: 'chunk', id: msg.id, idx: 0, total: 1, text: '[Ошибка] Локальное ядро не ответило' });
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
    }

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

    var traceBar = document.getElementById('user-mesh-trace') || document.createElement('div');
    traceBar.id = 'user-mesh-trace';
    traceBar.style.cssText = 'position:fixed;top:62px;left:28px;font-family:"Bahnschrift","Segoe UI",sans-serif;font-size:9.5px;font-weight:600;letter-spacing:1.8px;text-transform:uppercase;color:#6ef3ff;background:rgba(5,12,24,0.78);border:1px solid rgba(110,243,255,0.35);padding:3px 10px;border-radius:2px;pointer-events:none;z-index:4;display:none;';
    if (!traceBar.parentNode) document.body.appendChild(traceBar);

    var traceHideTimer = null;
    function setTrace(txt, color, autoHideMs){
      if (traceHideTimer) { clearTimeout(traceHideTimer); traceHideTimer = null; }
      traceBar.style.display = 'block';
      traceBar.style.color = color || '#6ef3ff';
      traceBar.style.borderColor = color || 'rgba(110,243,255,0.45)';
      traceBar.textContent = 'ТРАССИРОВКА: ' + txt;
      if (autoHideMs) {
        traceHideTimer = setTimeout(function(){ traceBar.style.display = 'none'; }, autoHideMs);
      }
    }

    var myCid = 'guest_' + Math.random().toString(36).slice(2, 9);
    var devLabel = Boolean(window.Capacitor) ? 'Android APK' : (/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Планшет/Телефон' : 'Браузер ПК');
    var lastPongAt = 0;
    var gClients = window.__RADA_MESH_CLIENTS__ = [];
    var chunkBuffers = {};

    var virtualWs = {
      readyState: 3,
      close: function(){},
      send: function(raw){
        try {
          var parsed = JSON.parse(raw);
          if (!parsed || !parsed.text) return;
          if (virtualWs.readyState !== 1) {
            setTrace('СБОЙ • АРХИТЕКТОР НЕ В СЕТИ', '#ff7b89', 5000);
            if (typeof virtualWs.onmessage === 'function') {
              virtualWs.onmessage({ data: JSON.stringify({ type: 'error', text: 'Архитектор не в сети. Соединение невозможно.' }) });
            }
            return;
          }
          var reqId = 'req_' + Date.now() + '_' + Date.now().toString(36) + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
          chunkBuffers[reqId] = { total: 0, parts: {}, done: false };
          setTrace('1/4 ОТПРАВЛЯЮ ПАКЕТ В MESH...', '#ffd68f', 0);
          var pkt = JSON.stringify({ type: 'ask', id: reqId, cid: myCid, dev: devLabel, text: parsed.text });
          gClients.forEach(function(c){
            if (c && c.connected) {
              try { c.publish(TOPIC_REQ, pkt, { qos: 1 }); } catch(e){}
            }
          });
          setTimeout(function(){
            var st = chunkBuffers[reqId];
            if (st && !st.done) {
              st.done = true;
              setTrace('СБОЙ • ТАЙМАУТ ОТВЕТА ОТ ЯДРА (45С)', '#ff7b89', 6000);
              if (typeof virtualWs.onmessage === 'function') {
                virtualWs.onmessage({ data: JSON.stringify({ type: 'error', text: 'Таймаут ответа от хоста Архитектора.' }) });
              }
            }
          }, 45000);
        } catch(e){}
      }
    };

    function bindVirtualWs(){
      if (window.ws && window.ws !== virtualWs) {
        if (typeof window.ws.onmessage === 'function') virtualWs.onmessage = window.ws.onmessage;
        try { if (window.ws.close) window.ws.close(); } catch(e){}
        window.ws = virtualWs;
      } else if (!window.ws) {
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

    BROKERS.forEach(function(b){ setTimeout(function(){ startBroker(b); }, b.delay || 0); }); function startBroker(b){
      try {
        var cl = window.mqtt.connect(b.url, {
          clientId: myCid + '_' + b.name,
          protocolVersion: 4, clean: !isLocalPC, reschedulePings: false, keepalive: 45, connectTimeout: 15000,
          reconnectPeriod: 1500,
          will: { topic: TOPIC_REQ, payload: JSON.stringify({ type: 'bye', cid: myCid }), qos: 0 }
        });
        if (b.name.indexOf('EMQX') !== -1) {
      setInterval(function(){
        if (cl && cl.connected) {
          cl._silentRotate = true;
          cl.options.clientId = 'rada_s38_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5);
          try { if (!cl.reconnecting) cl.reconnect(); } catch(e){}
        }
      }, 38000);
    }
    cl.on('connect', function(){ cl._silentRotate = false;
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
              } else if (msg && msg.type === 'ack' && msg.id && chunkBuffers[msg.id]) {
                setOnlineUI();
                setTrace('2/4 ХОСТ ПРИНЯЛ ПАКЕТ • ЯДРО ГЕНЕРИРУЕТ ОТВЕТ...', '#6ef3ff', 0);
              } else if (msg && msg.type === 'chunk' && msg.id && chunkBuffers[msg.id]) {
                setOnlineUI();
                var st = chunkBuffers[msg.id];
                if (st.done) return;
                st.total = msg.total || 1;
                st.parts[msg.idx] = msg.text || '';
                var got = Object.keys(st.parts).length;
                setTrace('3/4 ПРИЁМ ПАКЕТА ОТВЕТА (' + got + '/' + st.total + ')...', '#7ef5bc', 0);
                if (got >= st.total) {
                  st.done = true;
                  setTrace('4/4 ОТВЕТ ДОСТАВЛЕН ОТ АРХИТЕКТОРА', '#47e89b', 4500);
                  var assembled = '';
                  for (var i = 0; i < st.total; i++) assembled += (st.parts[i] || '');
                  if (typeof virtualWs.onmessage === 'function') {
                    virtualWs.onmessage({ data: JSON.stringify({ type: 'token', text: assembled }) });
                    virtualWs.onmessage({ data: JSON.stringify({ type: 'done' }) });
                  } else {
                    var ea = document.getElementById('ether-a');
                    var et = document.getElementById('ether');
                    var dt = document.getElementById('dot');
                    if (ea) ea.textContent = assembled;
                    if (et) et.classList.add('show');
                    if (dt) dt.className = 'online';
                    if (typeof window.addHist === 'function') window.addHist('rada', assembled);
                  }
                }
              }
            }
          } catch(e){}
        });
        gClients.push(cl);
      } catch(e){}
    }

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

