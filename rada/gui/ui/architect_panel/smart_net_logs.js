(function(){
  if (window._radaSmartLogsOk) return;
  window._radaSmartLogsOk = true;

  var smartMap = {};
  var smartOpen = false;

  function classifyEvent(rawMsg){
    var s = String(rawMsg || '');
    if (/connack timeout/i.test(s)) {
      return {
        code: 'NET_HANDSHAKE_TIMEOUT',
        title: 'Таймаут рукопожатия с узлом связи',
        human: 'Брокер не прислал подтверждение входа (CONNACK). Причина: фильтр DPI провайдера замедляет порт или публичный узел перегружен.'
      };
    }
    if (/client disconnecting/i.test(s)) {
      return {
        code: 'NET_BROKER_RESET',
        title: 'Принудительный сброс сессии брокером',
        human: 'Удалённый узел сам закрыл сокет. Причина: конфликт ClientID при быстром переподключении или ограничение бесплатного шлюза.'
      };
    }
    if (/keepalive timeout/i.test(s)) {
      return {
        code: 'NET_KEEPALIVE_DROP',
        title: 'Потеря контрольного пинга (Keepalive)',
        human: 'Пакет проверки жизни канала не дошёл вовремя. Причина: микрообрыв маршрута или обрыв долгих WebSocket-сессий.'
      };
    }
    if (/разорвал соединение/i.test(s)) {
      return {
        code: 'NET_LINK_FLAP',
        title: 'Флаппинг (мигание) внешнего канала',
        human: 'Канал связи периодически обрывается и восстанавливается автоматически. Система удерживает резервный маршрут.'
      };
    }
    if (/сбой локального ядра/i.test(s)) {
      return {
        code: 'CORE_API_FAULT',
        title: 'Ошибка обработки запроса локальным ядром',
        human: 'Запрос дошёл до ПК, но сервер ядра вернул ошибку при обращении к модели. Проверь статус Ollama.'
      };
    }
    return {
      code: 'NET_INFO_EVENT',
      title: s.slice(0, 70),
      human: 'Штатное сетевое событие маршрутизатора MESH.'
    };
  }

  function injectSmartUi(){
    var nbBtn = document.getElementById('god-notebook-btn');
    var scrollArea = document.getElementById('arch-scroll');
    var mainGrid = document.getElementById('god-main-grid');
    if (!nbBtn || !scrollArea || document.getElementById('god-smart-btn')) return;

    var smartBtn = document.createElement('button');
    smartBtn.id = 'god-smart-btn';
    smartBtn.textContent = 'УМНЫЕ ЛОГИ (0)';
    smartBtn.style.cssText = 'background:rgba(110,243,255,0.16);border:1px solid rgba(110,243,255,0.7);color:#6ef3ff;padding:6px 10px;font-size:10px;font-weight:700;cursor:pointer;';
    nbBtn.parentNode.insertBefore(smartBtn, nbBtn);

    var smartBox = document.createElement('div');
    smartBox.id = 'god-smart-box';
    smartBox.className = 'holo-card';
    smartBox.style.cssText = 'display:none;border-color:rgba(110,243,255,0.65);';
    smartBox.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
        '<span style="font-size:11px;font-weight:700;letter-spacing:2px;color:#6ef3ff;">УМНЫЕ ЛОГИ СЕТИ • АГРЕГАЦИЯ ПОВТОРОВ И ПРИЧИНЫ ОБРЫВОВ</span>' +
        '<button id="god-clear-smart" style="background:rgba(110,243,255,0.14);border:1px solid rgba(110,243,255,0.55);color:#6ef3ff;padding:2px 9px;font-size:9.5px;font-weight:700;cursor:pointer;">СБРОСИТЬ СЧЁТЧИКИ</button>' +
      '</div>' +
      '<div id="god-smart-list" style="height:48vh;overflow-y:scroll;padding-right:4px;"></div>';
    scrollArea.insertBefore(smartBox, mainGrid);

    document.getElementById('god-clear-smart').onclick = function(){
      smartMap = {};
      if (window.__RADA_MESH_STATS__) window.__RADA_MESH_STATS__.logs = [];
      renderSmartLogs();
    };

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
      renderSmartLogs();
    };

    nbBtn.addEventListener('click', function(){
      smartOpen = false;
      smartBox.style.display = 'none';
      smartBtn.style.background = 'rgba(110,243,255,0.16)';
    });
  }

  function renderSmartLogs(){
    injectSmartUi();
    var stats = window.__RADA_MESH_STATS__ || { logs: [] };
    var rawLogs = stats.logs || [];

    var deduped = [];
    for (var i = 0; i < rawLogs.length; i++) {
      var item = rawLogs[i];
      var info = classifyEvent(item.msg);
      var key = info.code + '|' + (item.msg.indexOf('EMQX') !== -1 ? 'EMQX' : (item.msg.indexOf('MOSQUITTO') !== -1 ? 'MOSQUITTO' : 'CORE'));
      if (!smartMap[key]) {
        smartMap[key] = {
          code: info.code,
          node: key.split('|')[1],
          title: info.title,
          human: info.human,
          lvl: item.lvl,
          count: 1,
          firstTs: item.ts,
          lastTs: item.ts,
          seenIds: {}
        };
      }
      var sig = item.ts + '_' + item.msg;
      if (!smartMap[key].seenIds[sig]) {
        smartMap[key].seenIds[sig] = true;
        var totalSeen = Object.keys(smartMap[key].seenIds).length;
        smartMap[key].count = totalSeen;
        if (item.ts > smartMap[key].lastTs) smartMap[key].lastTs = item.ts;
      }
      if (deduped.length === 0 || deduped[deduped.length - 1].key !== key) {
        deduped.push({ key: key, ts: item.ts, lvl: item.lvl, msg: item.msg, cnt: 1 });
      } else {
        deduped[deduped.length - 1].cnt++;
      }
    }

    var logsEl = document.getElementById('god-logs-list');
    if (logsEl && deduped.length) {
      var sc = logsEl.scrollTop;
      logsEl.innerHTML = deduped.map(function(d){
        var c = d.lvl === 'ERR' ? '#ff7b89' : (d.lvl === 'OK' ? '#47e89b' : (d.lvl === 'WARN' ? '#ffd68f' : '#9ad8f5'));
        var badge = d.cnt > 1 ? (' <b style="background:rgba(255,255,255,0.12);padding:0 5px;border-radius:2px;">×' + d.cnt + '</b>') : '';
        return '<div style="font-family:Consolas,monospace;font-size:10.5px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:' + c + ';">[' + d.ts + '] [' + d.lvl + '] ' + d.msg + badge + '</div>';
      }).join('');
      logsEl.scrollTop = sc;
    }

    var keys = Object.keys(smartMap);
    var btn = document.getElementById('god-smart-btn');
    if (btn) btn.textContent = 'УМНЫЕ ЛОГИ (' + keys.length + ')';

    var listEl = document.getElementById('god-smart-list');
    if (!listEl || !smartOpen) return;
    listEl.innerHTML = keys.length
      ? keys.map(function(k){
          var e = smartMap[k];
          var isErr = e.lvl === 'ERR' || e.lvl === 'WARN';
          var border = isErr ? '#ff8a96' : '#47e89b';
          var bg = isErr ? 'rgba(255,90,110,0.1)' : 'rgba(71,232,155,0.08)';
          return '<div style="padding:8px 11px;background:' + bg + ';border-left:3px solid ' + border + ';margin-bottom:7px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;">' +
              '<span><b style="color:#ffd68f;">[' + e.code + ']</b> <b style="color:#6ef3ff;">[' + e.node + ']</b> — <b style="color:#fff;">' + e.title + '</b> <span style="background:rgba(255,255,255,0.14);padding:1px 6px;border-radius:2px;font-size:10px;">×' + e.count + '</span></span>' +
              '<span style="color:#8cb2d8;font-size:10px;">' + e.firstTs + ' → ' + e.lastTs + '</span>' +
            '</div>' +
            '<div style="font-size:11px;color:#dff6ff;margin-top:4px;line-height:1.4;">' + e.human + '</div>' +
          '</div>';
        }).join('')
      : '<div style="padding:8px 10px;color:#8ef7c5;font-size:11.5px;">✓ Сетевых инцидентов пока не зафиксировано.</div>';
  }

  setInterval(renderSmartLogs, 1200);
})();
