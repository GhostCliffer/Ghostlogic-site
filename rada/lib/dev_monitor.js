(function(){
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  var isLocal = !isAndroid && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  if (!isLocal) return;

  var topRight = document.getElementById('top-right');
  var devBtn = document.createElement('button');
  devBtn.textContent = 'РАЗРАБОТЧИК';
  devBtn.style.cssText = 'background:rgba(12,26,48,0.85);border:1px solid rgba(110,243,255,0.55);color:#6ef3ff;padding:4px 7px;font-size:9px;letter-spacing:1px;cursor:pointer;margin-right:4px;';
  if (topRight) topRight.insertBefore(devBtn, topRight.firstChild);

  var panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;inset:24px;z-index:99992;border:1px solid rgba(110,243,255,0.65);border-radius:4px;background:rgba(3,9,19,0.96);backdrop-filter:blur(14px);color:#dff6ff;font-family:"Jura","Segoe UI",sans-serif;display:none;flex-direction:column;box-shadow:0 0 80px rgba(0,0,0,0.95);';
  panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid rgba(110,243,255,0.28);background:rgba(8,20,38,0.9);"><span style="font-family:\'Tektur\',sans-serif;font-size:13px;font-weight:700;letter-spacing:2.5px;color:#6ef3ff;">КОМАНДНЫЙ ЦЕНТР РАДЫ • ГЛОБАЛЬНАЯ ДИАГНОСТИКА</span><button id="dev-close" style="background:rgba(255,90,110,0.18);border:1px solid rgba(255,90,110,0.6);color:#ff8a96;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;">ЗАКРЫТЬ [ESC]</button></div><div id="dev-body" style="flex:1;overflow-y:auto;padding:18px 22px;display:flex;flex-direction:column;gap:14px;">Загрузка...</div>';
  document.body.appendChild(panel);

  devBtn.onclick = function(){ panel.style.display = (panel.style.display === 'none') ? 'flex' : 'none'; };
  document.getElementById('dev-close').onclick = function(){ panel.style.display = 'none'; };
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && panel.style.display === 'flex') panel.style.display = 'none'; });

  var footerBar = document.createElement('div');
  footerBar.id = 'dev-live-footer';
  footerBar.style.cssText = 'position:fixed;bottom:6px;left:50%;transform:translateX(-50%);z-index:99985;padding:3px 14px;border:1px solid rgba(110,243,255,0.35);background:rgba(4,10,20,0.82);color:#9ad8f5;font-size:10px;letter-spacing:1.2px;pointer-events:none;white-space:nowrap;';
  footerBar.textContent = 'MESH СЕТЬ: ИНИЦИАЛИЗАЦИЯ УЗЛОВ...';
  document.body.appendChild(footerBar);

  function makeBar(label, pct, color){
    var v = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div style="margin-bottom:8px;"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;"><span>' + label + '</span><span style="color:' + color + ';font-weight:700;">' + v + '%</span></div><div style="height:7px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden;"><div style="width:' + v + '%;height:100%;background:' + color + ';box-shadow:0 0 8px ' + color + ';"></div></div></div>';
  }
  async function pollConsole(){
    var bodyEl = document.getElementById('dev-body');
    var brokers = window.__RADA_ACTIVE_BROKERS__ || [];
    var ready = brokers.length > 0;
    var peers = window.__RADA_P2P_PEERS__ || {};
    var peerKeys = Object.keys(peers);
    var stats = window.__RADA_MESH_STATS__ || { knocks: 0, reachedCore: 0, delivered: 0, errors: 0, logs: [] };

    footerBar.style.borderColor = ready ? 'rgba(71,232,155,0.55)' : 'rgba(255,90,105,0.55)';
    footerBar.style.color = ready ? '#7ef5bc' : '#ff8a96';
    footerBar.textContent = ready
      ? ('MESH [' + brokers.join('+') + '] • УСТРОЙСТВ: ' + peerKeys.length + ' • СТУКОВ: ' + stats.knocks + ' / ОТДАНО: ' + stats.delivered)
      : 'MESH СЕТЬ: ПОДКЛЮЧЕНИЕ К БРОКЕРАМ...';

    if (!bodyEl || panel.style.display === 'none') return;

    var coreOk = false, cpu = 18, ram = 55, gpu = 8, modelName = 'qwen2.5:7b';
    try {
      var r = await fetch('http://' + '127.0.0.1' + ':8000/dev_status', { cache: 'no-store' });
      if (r.ok) {
        coreOk = true;
        var d = await r.json();
        if (d.cpu != null) cpu = d.cpu;
        if (d.ram != null) ram = d.ram;
        if (d.gpu != null) gpu = d.gpu;
        if (d.model) modelName = d.model;
      }
    } catch(e){}

    var problems = [];
    if (!coreOk) problems.push('Локальный сервер ядра не отвечает.');
    if (!ready) problems.push('Нет активного подключения к MESH-брокерам (EMQX / MOSQUITTO).');
    if (stats.errors > 0) problems.push('Сбоев доставки/ядра: ' + stats.errors);
    if (stats.knocks > stats.delivered) problems.push('В работе: стуков (' + stats.knocks + ') больше, чем отдано ответов (' + stats.delivered + ').');

    var probHtml = problems.length
      ? problems.map(function(p){ return '<div style="padding:7px 10px;background:rgba(255,80,100,0.14);border-left:3px solid #ff5a6e;color:#ffb3bc;font-size:11.5px;margin-bottom:5px;">⚠ ' + p + '</div>'; }).join('')
      : '<div style="padding:8px 10px;background:rgba(71,232,155,0.1);border-left:3px solid #47e89b;color:#8ef7c5;font-size:11.5px;">✓ ПРОБЛЕМ НЕТ • ВСЕ КОНТУРЫ В ШТАТНОМ РЕЖИМЕ</div>';

    var peersHtml = peerKeys.length
      ? peerKeys.map(function(k){
          var sec = Math.max(0, Math.round((Date.now() - peers[k].ts) / 1000));
          return '<div style="padding:6px 10px;background:rgba(110,243,255,0.08);border:1px solid rgba(110,243,255,0.25);margin-bottom:5px;font-size:11.5px;color:#47e89b;">● ' + peers[k].dev + ' (' + k + ') • пинг ' + sec + 'с</div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11.5px;">Внешних устройств сейчас нет</div>';

    var logsHtml = (stats.logs && stats.logs.length)
      ? stats.logs.map(function(l){
          var c = l.lvl === 'ERR' ? '#ff7b89' : (l.lvl === 'OK' ? '#47e89b' : (l.lvl === 'WARN' ? '#ffd68f' : '#9ad8f5'));
          return '<div style="font-family:Consolas,monospace;font-size:11px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:' + c + ';">[' + l.ts + '] [' + l.lvl + '] ' + l.msg + '</div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11px;">Журнал пуст — ожидание активности...</div>';

    var boxCss = 'background:rgba(10,22,42,0.85);border:1px solid rgba(110,243,255,0.3);padding:14px;border-radius:3px;';
    var hCss = 'font-size:11px;font-weight:700;letter-spacing:1.8px;color:#ffd68f;margin-bottom:8px;';

    bodyEl.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:14px;">' +
        '<div style="' + boxCss + '"><div style="' + hCss + '">1. ЯДРО И ЖЕЛЕЗО (ХОСТ)</div><div style="font-size:12px;margin-bottom:8px;">API: ' + (coreOk ? '<b style="color:#47e89b;">В СЕТИ</b>' : '<b style="color:#ff6b7a;">ОФЛАЙН</b>') + ' • Модель: <b style="color:#6ef3ff;">' + modelName + '</b></div>' + makeBar('CPU', cpu, '#6ef3ff') + makeBar('RAM', ram, '#ffd68f') + makeBar('GPU VRAM', gpu, '#47e89b') + '</div>' +
        '<div style="' + boxCss + '"><div style="' + hCss + '">2. MESH-СЕТЬ И СТУКИ В ЯДРО</div><div style="font-size:12px;margin-bottom:8px;">Каналы: ' + (ready ? '<b style="color:#47e89b;">' + brokers.join(' + ') + '</b>' : '<b style="color:#ff6b7a;">НЕТ СВЯЗИ</b>') + '</div><div style="font-size:13px;color:#6ef3ff;">Входящих стуков: <b>' + stats.knocks + '</b> • Достучалось до ядра: <b>' + stats.reachedCore + '</b></div><div style="font-size:13px;color:#47e89b;margin-top:4px;">Отдано пакетов ответа: <b>' + stats.delivered + '</b> • Сбоев: <b style="color:#ff8a96;">' + stats.errors + '</b></div></div>' +
      '</div>' +
      '<div style="' + boxCss + 'border-color:rgba(255,120,135,0.4);"><div style="' + hCss + 'color:#ff9aa6;">3. БЛОК ПРОБЛЕМ В РЕАЛЬНОМ ВРЕМЕНИ</div>' + probHtml + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1.4fr;gap:14px;">' +
        '<div style="' + boxCss + '"><div style="' + hCss + '">4. УСТРОЙСТВА (' + peerKeys.length + ')</div>' + peersHtml + '</div>' +
        '<div style="' + boxCss + 'max-height:240px;overflow-y:auto;"><div style="' + hCss + '">5. ЛЕНТА СОБЫТИЙ СЕТИ И ЯДРА</div>' + logsHtml + '</div>' +
      '</div>';
  }
  pollConsole();
  setInterval(pollConsole, 1500);
})();
