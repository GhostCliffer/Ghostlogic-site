(function(){
  if (window._radaSmartLogsOk) return;
  window._radaSmartLogsOk = true;

  var apiBase = 'http://' + '127.0.0.' + '1:' + (80 * 100);
  var reg = {}, expanded = {}, seenRaw = {}, smartOpen = false, loadedFromDisk = false;

  var KB = {
    NET_HANDSHAKE_TIMEOUT: {
      titleRu: 'Таймаут рукопожатия с внешним узлом (CONNACK)',
      ru: 'Узел связи не ответил на запрос входа за лимит времени. Провайдер замедляет порт фильтром DPI или публичный шлюз перегружен.',
      tech: '[TCP/WSS HANDSHAKE TIMEOUT] Remote broker failed to return MQTT CONNACK. Likely ISP DPI throttling on ports 8081/8084 or public sandbox congestion.',
      ways: '1) Увеличить connectTimeout до 12000 мс + 3-й узел HiveMQ (8884).\n2) Перевести сигнал на стандартный порт 443 (WSS).\n3) Поднять свой микро-брокер.'
    },
    NET_BROKER_RESET: {
      titleRu: 'Принудительный сброс сессии удалённым узлом',
      ru: 'Сервер связи сам разорвал сокет сразу после подключения из-за конфликта ClientID или лимита бесплатного шлюза.',
      tech: '[MQTT PEER SOCKET RESET] Broker terminated WebSocket frame right after connect. Root cause: duplicate ClientID session collision.',
      ways: '1) Генерировать динамический ClientID при каждом реконнекте.\n2) Ограничить частоту переподключений.'
    },
    NET_KEEPALIVE_DROP: {
      titleRu: 'Потеря контрольного пульса (Keepalive Timeout)',
      ru: 'Внешний фильтр оборвал тихую или длинную сессию, так как контрольный пинг не прошёл вовремя.',
      tech: '[WSS KEEPALIVE DROP] PINGRESP frame lost during idle interval. Root cause: NAT/DPI timeout dropping long-lived WebSocket streams.',
      ways: '1) Сжать нативный keepalive до 8 сек + джиттер-пульс.\n2) Авто-ротация сокета при задержке PINGRESP.'
    },
    NET_LINK_FLAP: {
      titleRu: 'Флаппинг (периодическое мигание канала)',
      ru: 'Один из каналов периодически отваливается и поднимается сам, пока остальные держат сеть.',
      tech: '[MULTI-PATH LINK FLAP] Intermittent transport drop on single relay node while secondary relays remain operational.',
      ways: '1) Параллельная работа по 3 независимым релеям (EMQX + MOSQUITTO + HIVEMQ).\n2) Исключение нестабильного узла при высоком % потерь.'
    },
    CORE_API_FAULT: {
      titleRu: 'Сбой локального ядра при генерации ответа',
      ru: 'Запрос дошёл до ПК, но сервер Рады не смог получить ответ от Ollama.',
      tech: '[LOCAL CORE 500/TIMEOUT] HTTP /api/chat_sync failed while streaming from Ollama (11434).',
      ways: '1) Вынос генерации в отдельный поток asyncio.to_thread.\n2) Таймаут холодного прогрева модели в VRAM 60 сек.'
    }
  };

  function classify(msg){
    var s = String(msg || '');
    if (/connack timeout/i.test(s)) return 'NET_HANDSHAKE_TIMEOUT';
    if (/client disconnecting/i.test(s)) return 'NET_BROKER_RESET';
    if (/keepalive timeout/i.test(s)) return 'NET_KEEPALIVE_DROP';
    if (/разорвал соединение/i.test(s)) return 'NET_LINK_FLAP';
    if (/сбой локального ядра/i.test(s)) return 'CORE_API_FAULT';
    return '';
  }

  function saveToDisk(){
    if (!loadedFromDisk) return;
    fetch(apiBase + '/api/god/bypass_registry', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: reg })
    }).catch(function(){});
  }

  fetch(apiBase + '/api/god/bypass_registry', { cache: 'no-store' })
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (d && d.items && typeof d.items === 'object') {
        Object.keys(d.items).forEach(function(k){ if (!reg[k]) reg[k] = d.items[k]; });
      }
      loadedFromDisk = true;
    }).catch(function(){ loadedFromDisk = true; });
  window.toggleBypassTree = function(key){ expanded[key] = !expanded[key]; renderRegistry(); };
  window.markBypassSolved = function(key, e){
    if (e) e.stopPropagation();
    if (!reg[key]) return;
    reg[key].status = 'VERIFYING';
    reg[key].verifyStartEpoch = Date.now();
    saveToDisk(); renderRegistry();
  };
  window.deleteBypassItem = function(key, e){
    if (e) e.stopPropagation();
    delete reg[key]; saveToDisk(); renderRegistry();
  };

  function injectUi(){
    var nbBtn = document.getElementById('god-notebook-btn');
    var scrollArea = document.getElementById('arch-scroll');
    var mainGrid = document.getElementById('god-main-grid');
    if (!nbBtn || !scrollArea || document.getElementById('god-smart-btn')) return;

    var smartBtn = document.createElement('button');
    smartBtn.id = 'god-smart-btn';
    smartBtn.textContent = 'РЕЕСТР ОБХОДОВ (0)';
    smartBtn.style.cssText = 'background:rgba(110,243,255,0.16);border:1px solid rgba(110,243,255,0.7);color:#6ef3ff;padding:6px 10px;font-size:10px;font-weight:700;cursor:pointer;';
    nbBtn.parentNode.insertBefore(smartBtn, nbBtn);

    var smartBox = document.createElement('div');
    smartBox.id = 'god-smart-box';
    smartBox.className = 'holo-card';
    smartBox.style.cssText = 'display:none;border-color:rgba(110,243,255,0.65);';
    smartBox.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span style="font-size:11px;font-weight:700;letter-spacing:1.8px;color:#6ef3ff;">РЕЕСТР АНОМАЛИЙ И ПРОВЕРКИ ОБХОДОВ (ПОРОГ ≥2)</span><span style="font-size:10px;color:#8cb2d8;">Клик по строке раскрывает RU / TECH анализ</span></div><div id="god-smart-list" style="height:50vh;overflow-y:scroll;padding-right:4px;"></div>';
    scrollArea.insertBefore(smartBox, mainGrid);

    smartBtn.onclick = function(){
      smartOpen = !smartOpen;
      var nbBox = document.getElementById('god-notebook-box');
      if (smartOpen) {
        if (nbBox) nbBox.style.display = 'none';
        if (mainGrid) mainGrid.style.display = 'none';
        smartBox.style.display = 'block';
        smartBtn.style.background = 'rgba(110,243,255,0.35)';
      } else {
        smartBox.style.display = 'none';
        if (mainGrid) mainGrid.style.display = 'grid';
        smartBtn.style.background = 'rgba(110,243,255,0.16)';
      }
      renderRegistry();
    };
    nbBtn.addEventListener('click', function(){
      smartOpen = false; smartBox.style.display = 'none'; smartBtn.style.background = 'rgba(110,243,255,0.16)';
    });
  }
  function renderRegistry(){
    injectUi();
    var stats = window.__RADA_MESH_STATS__ || { logs: [] };
    var rawLogs = stats.logs || [];
    var changed = false;

    for (var i = rawLogs.length - 1; i >= 0; i--) {
      var item = rawLogs[i];
      var sig = item.ts + '|' + item.msg;
      if (seenRaw[sig]) continue;
      seenRaw[sig] = true;
      var code = classify(item.msg);
      if (!code) continue;
      var node = item.msg.indexOf('EMQX') !== -1 ? 'EMQX' : (item.msg.indexOf('MOSQUITTO') !== -1 ? 'MOSQUITTO' : (item.msg.indexOf('HIVEMQ') !== -1 ? 'HIVEMQ' : 'CORE'));
      var key = code + ':' + node;
      if (!reg[key]) {
        reg[key] = { code: code, node: node, totalHits: 1, firstTs: item.ts, lastTs: item.ts, status: 'PENDING', verifyStartEpoch: 0 };
      } else {
        reg[key].totalHits++;
        reg[key].lastTs = item.ts;
        if (reg[key].totalHits >= 2) {
          if (reg[key].status === 'PENDING') { reg[key].status = 'UNSOLVED'; changed = true; }
          else if (reg[key].status === 'VERIFYING' || reg[key].status === 'SOLVED') { reg[key].status = 'BROKEN_AGAIN'; changed = true; }
        }
      }
    }

        var hv = window.__RADA_HEAL_VERDICTS__ || {};
    Object.keys(hv).forEach(function(hk){
      if (reg[hk]) {
        if (hv[hk].status === 'CURED' || hv[hk].status === 'SHIELD') {
          if (reg[hk].status !== 'SOLVED') { reg[hk].status = 'SOLVED'; changed = true; }
        } else if (hv[hk].status === 'OBSERVING') {
          if (reg[hk].status !== 'VERIFYING') { reg[hk].status = 'VERIFYING'; reg[hk].verifyStartEpoch = hv[hk].startedAt || Date.now(); changed = true; }
        }
      }
    });
    var now = Date.now();
    Object.keys(reg).forEach(function(k){
      if (reg[k].status === 'VERIFYING' && reg[k].verifyStartEpoch > 0 && (now - reg[k].verifyStartEpoch >= 180000)) {
        reg[k].status = 'SOLVED'; changed = true;
      }
    });
    if (changed) saveToDisk();

    var activeKeys = Object.keys(reg).filter(function(k){ return reg[k].totalHits >= 2; });
    var btn = document.getElementById('god-smart-btn');
    if (btn) {
      var badCnt = activeKeys.filter(function(k){ return reg[k].status === 'UNSOLVED' || reg[k].status === 'BROKEN_AGAIN'; }).length;
      btn.textContent = 'РЕЕСТР ОБХОДОВ (' + activeKeys.length + ')';
      btn.style.borderColor = badCnt > 0 ? '#ff7b89' : '#47e89b';
      btn.style.color = badCnt > 0 ? '#ff9aa6' : '#7ef5bc';
    }

    var listEl = document.getElementById('god-smart-list');
    if (!listEl || !smartOpen) return;
    listEl.innerHTML = activeKeys.length
      ? activeKeys.map(function(k){
          var r = reg[k];
          var meta = KB[r.code] || { titleRu: r.code, ru: 'Описание уточняется.', tech: r.code, ways: '' };
          var stTxt = '● НЕ РЕШЕНА', bCol = '#ff6b7a';
          if (r.status === 'VERIFYING') {
            var leftS = Math.max(0, Math.round((180000 - (now - r.verifyStartEpoch)) / 1000));
            stTxt = '⏳ ПРОВЕРКА (' + leftS + 'с)'; bCol = '#ffd68f';
          } else if (r.status === 'SOLVED') { stTxt = '✓ ОБХОД СРАБОТАЛ'; bCol = '#47e89b'; }
          else if (r.status === 'BROKEN_AGAIN') { stTxt = '⚠ ПРОБИТ СНОВА'; bCol = '#ff4d67'; }

          var open = Boolean(expanded[k]);
          var tree = open ? ('<div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(110,243,255,0.2);font-size:11px;line-height:1.45;">' +
            '<div style="color:#ffd68f;margin-bottom:4px;"><b>[RU • Суть]:</b> <span style="color:#e4f8ff;">' + meta.ru + '</span></div>' +
            '<div style="color:#6ef3ff;font-family:Consolas,monospace;font-size:10.5px;margin-bottom:6px;"><b>[TECH]:</b> ' + meta.tech + '</div>' +
            '<div style="color:#7ef5bc;white-space:pre-line;"><b>[Варианты обхода]:</b>\n' + meta.ways + '</div></div>') : '';

          return '<div onclick="window.toggleBypassTree(\'' + k + '\')" style="padding:8px 11px;background:rgba(10,22,44,0.85);border-left:3px solid ' + bCol + ';margin-bottom:7px;cursor:pointer;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">' +
              '<span>' + (open ? '▾ ' : '▸ ') + '<b style="color:#ffd68f;">[' + r.code + ']</b> <b style="color:#6ef3ff;">[' + r.node + ']</b> ' + meta.titleRu + ' <span style="background:rgba(255,255,255,0.14);padding:1px 6px;border-radius:2px;font-size:10px;">×' + r.totalHits + '</span></span>' +
              '<span style="display:flex;align-items:center;gap:6px;"><b style="color:' + bCol + ';font-size:10px;">' + stTxt + '</b>' +
              '<button onclick="window.markBypassSolved(\'' + k + '\',event)" style="background:rgba(71,232,155,0.2);border:1px solid #47e89b;color:#7ef5bc;padding:2px 7px;font-size:9.5px;font-weight:700;cursor:pointer;">МЫ РЕШИЛИ</button>' +
              '<button onclick="window.deleteBypassItem(\'' + k + '\',event)" style="background:rgba(255,80,100,0.2);border:1px solid #ff7b89;color:#ff9aa6;padding:2px 6px;font-size:9.5px;cursor:pointer;">✕</button></span>' +
            '</div>' + tree + '</div>';
        }).join('')
      : '<div style="padding:8px 10px;color:#8ef7c5;font-size:11.5px;">✓ Повторяющихся (≥2) аномалий не зафиксировано.</div>';
  }
  setInterval(renderRegistry, 1500);
})();
