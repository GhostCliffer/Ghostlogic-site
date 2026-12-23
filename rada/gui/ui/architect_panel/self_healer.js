(function(){
  if (window._radaSelfHealerOk) return;
  window._radaSelfHealerOk = true;

  var apiBase = 'http://' + '127.0.0.' + '1:' + (80 * 100);
  var mem = { dead_ends: {}, proven_cures: {}, cases: {} };
  window.__RADA_HEAL_VERDICTS__ = mem.cases;
  var healOpen = false, loaded = false, seenRaw = {}, activeSandboxKey = '';

  function saveMem(){
    if (!loaded) return;
    fetch(apiBase + '/api/god/immunity', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(mem)
    }).catch(function(){});
  }

  fetch(apiBase + '/api/god/immunity', { cache: 'no-store' })
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (d && typeof d === 'object') {
        mem.dead_ends = d.dead_ends || {};
        mem.proven_cures = d.proven_cures || {};
        mem.cases = d.cases || {};
        window.__RADA_HEAL_VERDICTS__ = mem.cases;
      }
      loaded = true;
      fetch(apiBase + '/api/god/bypass_registry', { cache: 'no-store' }).then(function(r){ return r.json(); }).then(function(bd){
        var bitems = (bd && bd.items) || {};
        Object.keys(bitems).forEach(function(bk){
          if ((bitems[bk].status === 'UNSOLVED' || bitems[bk].status === 'BROKEN_AGAIN') && (!mem.cases[bk] || mem.cases[bk].status === 'WATCH')) {
            requestAiHypothesis(bitems[bk].code, bitems[bk].node);
          }
        });
      }).catch(function(){});
    }).catch(function(){ loaded = true; });

  function runInSandbox(key, plan){
    activeSandboxKey = key;
    var oldFrame = document.getElementById('rada-heal-sandbox');
    if (oldFrame) oldFrame.remove();

    var fr = document.createElement('iframe');
    fr.id = 'rada-heal-sandbox';
    fr.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:-9999px;';
    document.body.appendChild(fr);

    var ka = Number(plan.keepalive_sec) || 5; var hoMs = (Number(plan.handover_sec) || 13) * 1000;
    var jit = Number(plan.jitter_ms) || 3200;
    var sbErrors = 0, sbConnected = false;

    var doc = fr.contentWindow.document;
    doc.open();
    doc.write('<script src="lib/mqtt.min.js"><\/script><script>' +
      'var cid = "rada_sb_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2,6);' +
      'var cl = window.mqtt.connect("wss://" + "broker.emqx.io:8084/mqtt", { clientId: cid, protocolVersion: 4, clean: true, reschedulePings: false, keepalive: ' + ka + ', connectTimeout: 12000, reconnectPeriod: 2000 });' +
      'cl.on("connect", function(){ parent.postMessage({ sb: 1, ev: "ok" }, "*"); });' +
      'cl.on("close", function(){ parent.postMessage({ sb: 1, ev: "err" }, "*"); });' +
      'cl.on("error", function(){ parent.postMessage({ sb: 1, ev: "err" }, "*"); });' +
      'setInterval(function(){ if(cl){ cl.options.clientId = "rada_sb_" + Date.now().toString(36); try{ cl.end(true, function(){ cl.reconnect(); }); }catch(e){} } }, ' + hoMs + '); setInterval(function(){ if(cl && cl.connected) cl.publish("ghostlogic/rada/arch/sb_hb", JSON.stringify({t:Date.now()}), {qos:1}); }, ' + jit + ');' +
    '<\/script>');
    doc.close();

    var onMsg = function(e){
      if (!e.data || e.data.sb !== 1) return;
      if (e.data.ev === 'ok') sbConnected = true;
      if (e.data.ev === 'err') sbErrors++;
    };
    window.addEventListener('message', onMsg);

    setTimeout(function(){
      window.removeEventListener('message', onMsg);
      if (fr.parentNode) fr.remove();
      activeSandboxKey = '';
      var c = mem.cases[key];
      if (!c) return;
      var att = c.attempts[0];
      if (sbConnected && sbErrors === 0) {
        c.status = 'CURED';
        c.curedAt = Date.now();
        mem.proven_cures[key] = plan;
        if (typeof window.applyHotMeshCure === 'function') window.applyHotMeshCure(plan);
        if (att) {
          att.result = 'CURED';
          att.whyRu = 'Песочница пройдена (0 сбоев за 30с) и лекарство горячо применено к живому сокету. Веду непрерывный контроль эфира.';
          att.whyTech = 'SANDBOX PASSED (0/30s) & HOT-APPLIED to live socket. Live watch active.';
        }
      } else {
        if (!mem.dead_ends[key]) mem.dead_ends[key] = [];
        if (mem.dead_ends[key].indexOf(plan.method_id) === -1) mem.dead_ends[key].push(plan.method_id);
        c.status = 'THINKING';
        if (att) {
          att.result = 'DEAD_END';
          att.whyRu = 'Метод пробит в песочнице (' + sbErrors + ' сбоев). Занесён в тупики, синтезирую следующий...';
          att.whyTech = 'SANDBOX BREACHED (' + sbErrors + ' drops). Marked DEAD_END. Synthesizing next.';
        }
        saveMem(); renderSelfHeal(); requestAiHypothesis(c.code, c.node);
        return;
      }
      saveMem(); renderSelfHeal();
    }, 30000);
  }
  function requestAiHypothesis(code, node){
    var key = code + ':' + node;
    if (activeSandboxKey === key) return;
    if (!mem.cases[key]) mem.cases[key] = { code: code, node: node, hits: 2, status: 'THINKING', attempts: [] };

    if (mem.proven_cures[key]) {
      var cure = mem.proven_cures[key];
      mem.cases[key].status = 'SANDBOX_TESTING';
      mem.cases[key].attempts.unshift({
        ts: new Date().toTimeString().slice(0, 8),
        methodId: cure.method_id, result: 'SANDBOX',
        titleRu: '[ИЗ ВЕЧНОЙ ПАМЯТИ] ' + cure.title_ru,
        descRu: cure.desc_ru, descTech: cure.desc_tech,
        whyRu: 'Применяю сохранённое лекарство через песочницу (30с)...',
        whyTech: 'Testing PROVEN_CURE in sandbox (30s)...'
      });
      saveMem(); renderSelfHeal(); runInSandbox(key, cure);
      return;
    }

    var deadList = mem.dead_ends[key] || [];
    fetch(apiBase + '/api/god/ai_immune_think', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code, node: node, dead_ends: deadList })
    })
    .then(function(r){ return r.json(); })
    .then(function(res){
      var plan = res.plan;
      mem.cases[key].status = 'SANDBOX_TESTING';
      mem.cases[key].attempts.unshift({
        ts: new Date().toTimeString().slice(0, 8),
        methodId: plan.method_id, result: 'SANDBOX',
        titleRu: plan.title_ru, descRu: plan.desc_ru, descTech: plan.desc_tech,
        whyRu: 'Гипотеза проверяется в фоновой песочнице (30с) без сброса экрана...',
        whyTech: 'Testing AI hypothesis in background sandbox (30s)...'
      });
      saveMem(); renderSelfHeal(); runInSandbox(key, plan);
    }).catch(function(){});
  }

  window.clearSelfHealLog = function(){
    mem = { dead_ends: {}, proven_cures: {}, cases: {} };
    window.__RADA_HEAL_VERDICTS__ = mem.cases;
    saveMem(); renderSelfHeal();
  };

  function injectHealUi(){
    var smartBtn = document.getElementById('god-smart-btn');
    var scrollArea = document.getElementById('arch-scroll');
    var mainGrid = document.getElementById('god-main-grid');
    if (!smartBtn || !scrollArea || document.getElementById('god-heal-btn')) return;

    var healBtn = document.createElement('button');
    healBtn.id = 'god-heal-btn';
    healBtn.textContent = 'САМОФИКС (0)';
    healBtn.style.cssText = 'background:rgba(71,232,155,0.16);border:1px solid rgba(71,232,155,0.7);color:#7ef5bc;padding:6px 10px;font-size:10px;font-weight:700;cursor:pointer;';
    smartBtn.parentNode.insertBefore(healBtn, smartBtn);

    var healBox = document.createElement('div');
    healBox.id = 'god-heal-box';
    healBox.className = 'holo-card';
    healBox.style.cssText = 'display:none;border-color:rgba(71,232,155,0.65);';
    healBox.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span style="font-size:11px;font-weight:700;letter-spacing:1.8px;color:#7ef5bc;">ВЕЧНАЯ ПАМЯТЬ ИММУНИТЕТА • ПЕСОЧНИЦА + ЖИВОЙ КОНТРОЛЬ ЭФИРА</span><button onclick="window.clearSelfHealLog()" style="background:rgba(71,232,155,0.15);border:1px solid rgba(71,232,155,0.55);color:#7ef5bc;padding:2px 9px;font-size:9.5px;font-weight:700;cursor:pointer;">СБРОСИТЬ ПАМЯТЬ</button></div><div id="god-heal-list" style="height:50vh;overflow-y:scroll;padding-right:4px;"></div>';
    scrollArea.insertBefore(healBox, mainGrid);

    healBtn.onclick = function(){
      healOpen = !healOpen;
      var smBox = document.getElementById('god-smart-box');
      var nbBox = document.getElementById('god-notebook-box');
      if (healOpen) {
        if (smBox) smBox.style.display = 'none';
        if (nbBox) nbBox.style.display = 'none';
        if (mainGrid) mainGrid.style.display = 'none';
        healBox.style.display = 'block';
        healBtn.style.background = 'rgba(71,232,155,0.35)';
      } else {
        healBox.style.display = 'none';
        if (mainGrid) mainGrid.style.display = 'grid';
        healBtn.style.background = 'rgba(71,232,155,0.16)';
      }
      renderSelfHeal();
    };
    smartBtn.addEventListener('click', function(){ healOpen = false; healBox.style.display = 'none'; healBtn.style.background = 'rgba(71,232,155,0.16)'; });
    var nbBtn = document.getElementById('god-notebook-btn');
    if (nbBtn) nbBtn.addEventListener('click', function(){ healOpen = false; healBox.style.display = 'none'; healBtn.style.background = 'rgba(71,232,155,0.16)'; });
  }
  function renderSelfHeal(){
    injectHealUi();
    var stats = window.__RADA_MESH_STATS__ || { logs: [] };
    var rawLogs = stats.logs || [];
    var changed = false;

    for (var i = rawLogs.length - 1; i >= 0; i--) {
      var item = rawLogs[i];
      var sig = item.ts + '|' + item.msg;
      if (seenRaw[sig]) continue;
      seenRaw[sig] = true;
      var code = '';
      if (/connack timeout/i.test(item.msg)) code = 'NET_HANDSHAKE_TIMEOUT';
      else if (/keepalive timeout/i.test(item.msg)) code = 'NET_KEEPALIVE_DROP';
      else if (/разорвал соединение/i.test(item.msg)) code = 'NET_LINK_FLAP';
      else if (/сбой локального ядра/i.test(item.msg)) code = 'CORE_API_FAULT';
      if (!code) continue;
      var node = item.msg.indexOf('EMQX') !== -1 ? 'EMQX' : (item.msg.indexOf('MOSQUITTO') !== -1 ? 'MOSQUITTO' : (item.msg.indexOf('HIVEMQ') !== -1 ? 'HIVEMQ' : 'CORE'));
      var key = code + ':' + node;

      if (!mem.cases[key]) {
        mem.cases[key] = { code: code, node: node, hits: 1, status: 'WATCH', attempts: [] };
      } else {
        mem.cases[key].hits = (mem.cases[key].hits || 1) + 1;
        if (mem.cases[key].hits >= 2 && mem.cases[key].status === 'WATCH') {
          requestAiHypothesis(code, node);
        } else if (mem.cases[key].status === 'CURED' && Date.now() - (mem.cases[key].curedAt || 0) > 4000) {
          var att = mem.cases[key].attempts[0];
          if (att) {
            if (!mem.dead_ends[key]) mem.dead_ends[key] = [];
            if (mem.dead_ends[key].indexOf(att.methodId) === -1) mem.dead_ends[key].push(att.methodId);
            delete mem.proven_cures[key];
            att.result = 'BREACHED';
            att.whyRu = 'ПРОБИТО В ОСНОВНОМ ЭФИРЕ: после применения в живом канале зафиксирован новый удар (#' + mem.cases[key].hits + '). Лекарство списано в тупики, ищу новый способ...';
            att.whyTech = 'LIVE ETHER BREACH: Recurrence #' + mem.cases[key].hits + ' in production socket. Revoked cure, synthesizing next.';
          }
          mem.cases[key].status = 'THINKING';
          changed = true;
          requestAiHypothesis(code, node);
        }
      }
    }
    if (changed) saveMem();

    var keys = Object.keys(mem.cases).filter(function(k){ return (mem.cases[k].attempts || []).length > 0; });
    var btn = document.getElementById('god-heal-btn');
    if (btn) btn.textContent = 'САМОФИКС (' + keys.length + ')';

    var listEl = document.getElementById('god-heal-list');
    if (!listEl || !healOpen) return;

    listEl.innerHTML = keys.length
      ? keys.map(function(k){
          var c = mem.cases[k];
          var deadCnt = (mem.dead_ends[k] || []).length;
          var bCol = c.status === 'CURED' ? '#47e89b' : '#ffd68f';
          var stLbl = c.status === 'CURED' ? '✓ ПОБЕДА ПОДТВЕРЖДЕНА В ЭФИРЕ' : '⚙ ПЕСОЧНИЦА / СИНТЕЗ НОВОЙ ГИПОТЕЗЫ...';
          var attHtml = (c.attempts || []).map(function(a){
            var ac = a.result === 'CURED' ? '#47e89b' : ((a.result === 'DEAD_END' || a.result === 'BREACHED') ? '#ff8a96' : '#ffd68f');
            return '<div style="margin-top:6px;padding:7px 9px;background:rgba(4,12,24,0.75);border-left:2px solid ' + ac + ';font-size:11px;line-height:1.45;">' +
              '<div style="color:' + ac + ';font-weight:700;">[' + a.ts + '] ' + a.titleRu + ' [' + a.result + ']</div>' +
              '<div style="color:#e4f8ff;margin-top:3px;"><b>[RU • Гипотеза]:</b> ' + a.descRu + '</div>' +
              '<div style="color:#8ef7c5;margin-top:2px;"><b>[RU • Вердикт]:</b> ' + a.whyRu + '</div>' +
              '<div style="color:#6ef3ff;font-family:Consolas,monospace;font-size:10px;margin-top:4px;"><b>[TECH]:</b> ' + a.descTech + ' | ' + a.whyTech + '</div>' +
            '</div>';
          }).join('');
          return '<div style="padding:9px 12px;background:rgba(10,22,44,0.88);border-left:3px solid ' + bCol + ';margin-bottom:8px;">' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;"><span><b style="color:#ffd68f;">[' + c.code + ']</b> <b style="color:#6ef3ff;">[' + c.node + ']</b> <span style="color:#ff9aa6;font-size:10px;">(тупиков в памяти: ' + deadCnt + ')</span></span><b style="color:' + bCol + ';">' + stLbl + '</b></div>' +
            attHtml +
          '</div>';
        }).join('')
      : '<div style="padding:10px;color:#8ef7c5;font-size:11.5px;">✓ Вечная Память Иммунитета активна. При любом новом рецидиве статус CURED отзывается и запускается синтез следующего метода.</div>';
  }
  setInterval(renderSelfHeal, 1500);
})();
