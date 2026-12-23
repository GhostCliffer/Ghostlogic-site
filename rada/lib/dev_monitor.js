(function(){
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  var isLocal = !isAndroid && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  if (!isLocal) return;

  var topRight = document.getElementById('top-right');
  var devBtn = document.createElement('button');
  devBtn.textContent = 'ПАНЕЛЬ БОГА';
  devBtn.style.cssText = 'background:rgba(12,26,48,0.88);border:1px solid rgba(255,214,143,0.75);color:#ffd68f;padding:4px 8px;font-size:9px;font-weight:700;letter-spacing:1.2px;cursor:pointer;margin-right:4px;';
  if (topRight) topRight.insertBefore(devBtn, topRight.firstChild);

  var panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;inset:18px;z-index:99992;border:1px solid rgba(255,214,143,0.55);border-radius:4px;background:rgba(3,8,18,0.97);backdrop-filter:blur(16px);color:#dff6ff;font-family:"Jura","Segoe UI",sans-serif;display:none;flex-direction:column;box-shadow:0 0 90px rgba(0,0,0,0.96);';
  panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;padding:12px 20px;border-bottom:1px solid rgba(255,214,143,0.28);background:rgba(10,18,36,0.95);"><div style="display:flex;align-items:center;gap:10px;"><span style="width:9px;height:9px;border-radius:50%;background:#ffd68f;box-shadow:0 0 12px #ffd68f;"></span><span style="font-family:\'Tektur\',sans-serif;font-size:13px;font-weight:700;letter-spacing:2.4px;color:#ffd68f;">ПАНЕЛЬ УПРАВЛЕНИЯ РЕАЛЬНОСТЬЮ • ЯДРО, СРЕДА И ПРОЦЕССЫ</span></div><div style="display:flex;gap:8px;align-items:center;"><button id="god-filter-btn" style="background:rgba(110,243,255,0.12);border:1px solid rgba(110,243,255,0.5);color:#6ef3ff;padding:5px 10px;font-size:10px;font-weight:700;cursor:pointer;">ФИЛЬТР: ВСЕ ПРОЦЕССЫ</button><button id="dev-close" style="background:rgba(255,90,110,0.18);border:1px solid rgba(255,90,110,0.6);color:#ff8a96;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;">ЗАКРЫТЬ [ESC]</button></div></div><div id="dev-body" style="flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:14px;">Сканирование реальности...</div>';
  document.body.appendChild(panel);

  var onlyHogs = false;
  document.getElementById('god-filter-btn').onclick = function(){
    onlyHogs = !onlyHogs;
    this.textContent = onlyHogs ? 'ФИЛЬТР: ТОЛЬКО ПОЖИРАТЕЛИ RAM' : 'ФИЛЬТР: ВСЕ ПРОЦЕССЫ';
    this.style.borderColor = onlyHogs ? '#ff8a96' : 'rgba(110,243,255,0.5)';
    this.style.color = onlyHogs ? '#ff8a96' : '#6ef3ff';
    pollConsole();
  };

  devBtn.onclick = function(){ panel.style.display = (panel.style.display === 'none') ? 'flex' : 'none'; if (panel.style.display === 'flex') pollConsole(); };
  document.getElementById('dev-close').onclick = function(){ panel.style.display = 'none'; };
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && panel.style.display === 'flex') panel.style.display = 'none'; });

  var footerBar = document.createElement('div');
  footerBar.id = 'dev-live-footer';
  footerBar.style.cssText = 'position:fixed;bottom:6px;left:50%;transform:translateX(-50%);z-index:99985;padding:3px 14px;border:1px solid rgba(110,243,255,0.35);background:rgba(4,10,20,0.82);color:#9ad8f5;font-size:10px;letter-spacing:1.2px;pointer-events:none;white-space:nowrap;';
  footerBar.textContent = 'MESH СЕТЬ: ИНИЦИАЛИЗАЦИЯ...';
  document.body.appendChild(footerBar);

  window.killRealityProc = function(pid, name){
    fetch('http://' + '127.0.0.1' + ':8000/api/god/kill_pid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pid: pid })
    })
    .then(function(r){ return r.json(); })
    .then(function(d){
      if (window.__RADA_MESH_STATS__ && window.__RADA_MESH_STATS__.logs) {
        window.__RADA_MESH_STATS__.logs.unshift({
          ts: new Date().toTimeString().slice(0, 8),
          lvl: d.ok ? 'OK' : 'ERR',
          msg: d.ok ? ('Уничтожен процесс: ' + d.killed + ' (PID ' + pid + ')') : ('Отказ уничтожения: ' + d.error)
        });
      }
      pollConsole();
    });
  };

  function makeBar(label, pct, sub, color){
    var v = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div style="margin-bottom:8px;"><div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:3px;"><span>' + label + '</span><span style="color:' + color + ';font-weight:700;">' + v + '% ' + (sub || '') + '</span></div><div style="height:7px;background:rgba(255,255,255,0.08);border-radius:2px;overflow:hidden;"><div style="width:' + v + '%;height:100%;background:' + color + ';box-shadow:0 0 8px ' + color + ';"></div></div></div>';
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

    var g = { cpu: 15, ram_pct: 50, ram_used_gb: 0, ram_total_gb: 0, ollama_ok: false, barriers: [], procs: [], hogs_count: 0 };
    var coreOk = false;
    try {
      var r = await fetch('http://' + '127.0.0.1' + ':8000/api/god/telemetry', { cache: 'no-store' });
      if (r.ok) { coreOk = true; g = await r.json(); }
    } catch(e){}

    var allProblems = [];
    if (!coreOk) allProblems.push('Локальный сервер ядра Рады (8000) не отвечает.');
    if (!ready) allProblems.push('Внешний канал MESH разорван (ни один брокер не отвечает — проверь интернет или DPI-блокировку провайдера).');
    if (stats.errors > 0) allProblems.push('Зафиксированы сбои маршрута/доставки: ' + stats.errors + ' (детали в ленте событий).');
    (g.barriers || []).forEach(function(b){ allProblems.push(b); });

    var probHtml = allProblems.length
      ? allProblems.map(function(p){ return '<div style="padding:7px 10px;background:rgba(255,80,100,0.14);border-left:3px solid #ff5a6e;color:#ffb3bc;font-size:11.5px;margin-bottom:5px;">⚠ ' + p + '</div>'; }).join('')
      : '<div style="padding:8px 10px;background:rgba(71,232,155,0.1);border-left:3px solid #47e89b;color:#8ef7c5;font-size:11.5px;">✓ БАРЬЕРОВ И АНОМАЛИЙ НЕ ВЫЯВЛЕНО • РЕАЛЬНОСТЬ СТАБИЛЬНА</div>';

    var listToRender = onlyHogs ? g.procs.filter(function(p){ return p.is_hog; }) : g.procs;
    var procRows = listToRender.length
      ? listToRender.map(function(p){
          var tag = p.is_rada ? '<span style="color:#6ef3ff;font-size:9.5px;">[ЯДРО РАДЫ]</span>' : (p.is_sys ? '<span style="color:#7c96b2;font-size:9.5px;">[СИСТЕМА]</span>' : (p.is_hog ? '<span style="color:#ff8a96;font-size:9.5px;font-weight:700;">[ПОЖИРАТЕЛЬ RAM]</span>' : '<span style="color:#ffd68f;font-size:9.5px;">[ФОН]</span>'));
          var actBtn = (p.is_sys || p.is_rada)
            ? '<span style="color:#526b84;font-size:10px;">ЗАЩИЩЁН</span>'
            : '<button onclick="window.killRealityProc(' + p.pid + ',\'' + p.name.replace(/'/g,'') + '\')" style="background:rgba(255,80,100,0.2);border:1px solid rgba(255,80,100,0.65);color:#ff9aa6;padding:2px 8px;font-size:10px;font-weight:700;cursor:pointer;">УНИЧТОЖИТЬ</button>';
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-bottom:1px solid rgba(255,255,255,0.06);font-size:11.5px;"><div><b>' + p.name + '</b> <span style="color:#7c96b2;font-size:10px;">#' + p.pid + '</span> ' + tag + '</div><div style="display:flex;align-items:center;gap:12px;"><span style="color:' + (p.is_hog ? '#ff8a96' : '#bfe4ff') + ';font-weight:700;">' + p.mem_mb + ' МБ</span>' + actBtn + '</div></div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11.5px;padding:8px;">Пожирателей памяти не обнаружено.</div>';

    var peersHtml = peerKeys.length
      ? peerKeys.map(function(k){
          var sec = Math.max(0, Math.round((Date.now() - peers[k].ts) / 1000));
          return '<div style="padding:5px 8px;background:rgba(110,243,255,0.08);border:1px solid rgba(110,243,255,0.25);margin-bottom:4px;font-size:11px;color:#47e89b;">● ' + peers[k].dev + ' (' + k + ') • пинг ' + sec + 'с</div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11px;">Внешних устройств нет</div>';

    var logsHtml = (stats.logs && stats.logs.length)
      ? stats.logs.map(function(l){
          var c = l.lvl === 'ERR' ? '#ff7b89' : (l.lvl === 'OK' ? '#47e89b' : (l.lvl === 'WARN' ? '#ffd68f' : '#9ad8f5'));
          return '<div style="font-family:Consolas,monospace;font-size:10.5px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:' + c + ';">[' + l.ts + '] [' + l.lvl + '] ' + l.msg + '</div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11px;">Лента чиста...</div>';

    var boxCss = 'background:rgba(10,22,42,0.86);border:1px solid rgba(110,243,255,0.28);padding:13px;border-radius:3px;';
    var hCss = 'font-size:11px;font-weight:700;letter-spacing:1.7px;color:#ffd68f;margin-bottom:8px;';

    bodyEl.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px;">' +
        '<div style="' + boxCss + '"><div style="' + hCss + '">1. МАТЕРИЯ И НЕЙРОЯДРО</div><div style="font-size:11.5px;margin-bottom:8px;">API: ' + (coreOk ? '<b style="color:#47e89b;">В СЕТИ</b>' : '<b style="color:#ff6b7a;">НЕТ</b>') + ' • Ollama: ' + (g.ollama_ok ? '<b style="color:#47e89b;">АКТИВНА</b>' : '<b style="color:#ff6b7a;">ОСТАНОВЛЕНА</b>') + '</div>' + makeBar('ПРОЦЕССОР (CPU)', g.cpu, '', '#6ef3ff') + makeBar('ПАМЯТЬ (RAM)', g.ram_pct, '(' + g.ram_used_gb + '/' + g.ram_total_gb + ' ГБ)', '#ffd68f') + '</div>' +
        '<div style="' + boxCss + '"><div style="' + hCss + '">2. MESH-СЕТЬ И СТУКИ В ЯДРО</div><div style="font-size:11.5px;margin-bottom:8px;">Каналы: ' + (ready ? '<b style="color:#47e89b;">' + brokers.join(' + ') + '</b>' : '<b style="color:#ff6b7a;">НЕТ СВЯЗИ</b>') + '</div><div style="font-size:12.5px;color:#6ef3ff;">Стуков: <b>' + stats.knocks + '</b> • Достучалось до ядра: <b>' + stats.reachedCore + '</b></div><div style="font-size:12.5px;color:#47e89b;margin-top:4px;">Отдано ответов: <b>' + stats.delivered + '</b> • Сбоев: <b style="color:#ff8a96;">' + stats.errors + '</b></div></div>' +
      '</div>' +
      '<div style="' + boxCss + 'border-color:rgba(255,120,135,0.4);"><div style="' + hCss + 'color:#ff9aa6;">3. ВЫЯВЛЕНИЕ БАРЬЕРОВ, БЛОКИРОВОК И АНОМАЛИЙ СРЕДЫ</div>' + probHtml + '</div>' +
      '<div style="display:grid;grid-template-columns:1.5fr 1fr;gap:14px;">' +
        '<div style="' + boxCss + 'max-height:270px;overflow-y:auto;"><div style="' + hCss + '">4. РЕЕСТР ПРОЦЕССОВ WINDOWS (ПОЖИРАТЕЛЕЙ RAM: ' + g.hogs_count + ')</div>' + procRows + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:14px;">' +
          '<div style="' + boxCss + '"><div style="' + hCss + '">5. УСТРОЙСТВА В MESH (' + peerKeys.length + ')</div>' + peersHtml + '</div>' +
          '<div style="' + boxCss + 'max-height:175px;overflow-y:auto;"><div style="' + hCss + '">6. ЛЕНТА СОБЫТИЙ</div>' + logsHtml + '</div>' +
        '</div>' +
      '</div>';
  }
  pollConsole();
  setInterval(pollConsole, 2000);
})();
