(function(){
  if (window._radaArchPanelOk) return;
  window._radaArchPanelOk = true;
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  var isLocal = !isAndroid && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  if (!isLocal) return;

  var apiBase = 'http://' + '127.0.0.' + '1:' + (80 * 100);
    var topRight = document.getElementById('top-right');
  var devBtn = document.createElement('button');
  devBtn.textContent = '◈';
  devBtn.title = 'Меню Архитектора';
  devBtn.style.cssText = 'background:rgba(6,18,38,0.9);border:1px solid rgba(110,243,255,0.8);color:#6ef3ff;width:38px;height:30px;font-size:17px;border-radius:3px;font-weight:700;cursor:pointer;margin-right:6px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 10px rgba(110,243,255,0.25);';
  if (topRight) topRight.insertBefore(devBtn, topRight.firstChild);

  var miniNav = document.createElement('div');
  miniNav.id = 'arch-mini-nav';
  miniNav.style.cssText = 'position:fixed;top:48px;right:215px;z-index:99991;width:235px;background:rgba(4,12,26,0.96);border:1px solid rgba(110,243,255,0.6);border-radius:3px;padding:6px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);font-family:"Jura","Segoe UI",sans-serif;';
  miniNav.innerHTML =
    '<div style="font-size:9px;letter-spacing:1.8px;color:#ffd68f;padding:3px 8px;border-bottom:1px solid rgba(110,243,255,0.2);">КОНТУР АРХИТЕКТОРА</div>' +
    '<button id="mn-open-panel" style="text-align:left;background:rgba(110,243,255,0.1);border:1px solid rgba(110,243,255,0.35);color:#dff6ff;padding:6px 9px;font-size:11px;cursor:pointer;">◈ Панель Архитектора</button>' +
    '<button id="mn-open-packs" style="text-align:left;background:rgba(255,214,143,0.1);border:1px solid rgba(255,214,143,0.35);color:#ffd68f;padding:6px 9px;font-size:11px;cursor:pointer;">✦ Авторская персонализация</button>' +
    '<button id="mn-open-folder" style="text-align:left;background:rgba(110,243,255,0.06);border:1px solid rgba(110,243,255,0.25);color:#9ad8f5;padding:6px 9px;font-size:11px;cursor:pointer;">▤ Папка кастомизации</button>';
  document.body.appendChild(miniNav);

  document.getElementById('mn-open-panel').onclick = function(){ miniNav.style.display = 'none'; setPanelOpen(true); };
  document.getElementById('mn-open-packs').onclick = function(){
    miniNav.style.display = 'none';
    var b = document.getElementById('btn-author-pack');
    if (b) b.click();
  };
  document.getElementById('mn-open-folder').onclick = function(){
    miniNav.style.display = 'none';
    fetch(apiBase + '/api/custom_pack/apply', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ action: 'open_folder' }) });
  };
  document.addEventListener('pointerdown', function(e){
    if (miniNav.style.display === 'flex' && e.target !== devBtn && !miniNav.contains(e.target)) {
      miniNav.style.display = 'none';
    }
  });

  window.logEternalError = function(rawText){
    var s = String(rawText || '');
    var title = 'Неизвестный сбой среды';
    var human = 'Произошла ошибка при выполнении запроса: ' + s;
    if (/таймаут|timeout/i.test(s)) {
      title = 'Нейросеть не успела ответить вовремя (Таймаут)';
      human = 'Модель слишком долго загружалась в видеопамять при холодном старте. Повторный запрос пойдёт быстрее.';
    } else if (/11434|ollama|connection refused|не отвечает/i.test(s)) {
      title = 'Движок нейросети Ollama остановлен';
      human = 'Локальная служба Ollama не запущена или порт 11434 недоступен.';
    } else if (/model|не найдена|not found/i.test(s)) {
      title = 'Модель нейросети не загружена';
      human = 'Указанная модель отсутствует в локальном хранилище Ollama.';
    }
    fetch(apiBase + '/api/god/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: title, human: human })
    }).catch(function(){});
  };

  var st = document.createElement('style');
  st.textContent = '.holo-card{position:relative;background:linear-gradient(160deg,rgba(8,24,52,0.86),rgba(3,10,24,0.93));border:1px solid rgba(110,243,255,0.38);padding:13px 15px;} .holo-card::before,.holo-card::after{content:"";position:absolute;width:11px;height:11px;pointer-events:none;} .holo-card::before{top:-1px;left:-1px;border-top:2px solid #6ef3ff;border-left:2px solid #6ef3ff;} .holo-card::after{bottom:-1px;right:-1px;border-bottom:2px solid #ffd68f;border-right:2px solid #ffd68f;} #arch-panel ::-webkit-scrollbar{width:6px} #arch-panel ::-webkit-scrollbar-track{background:rgba(3,10,22,0.85)} #arch-panel ::-webkit-scrollbar-thumb{background:#6ef3ff;border-radius:3px}';
  document.head.appendChild(st);

  var panel = document.createElement('div');
  panel.id = 'arch-panel';
  panel.style.cssText = 'position:fixed;inset:0;z-index:99992;background:radial-gradient(ellipse at 50% 15%,rgba(14,42,82,0.98) 0%,rgba(2,8,20,0.99) 100%);color:#e4f8ff;font-family:"Jura","Segoe UI",sans-serif;display:none;flex-direction:column;overflow:hidden;';
  panel.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 22px;border-bottom:1px solid rgba(110,243,255,0.4);background:rgba(5,15,34,0.96);">' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
        '<canvas id="holo-core-cvs" width="44" height="44" style="width:44px;height:44px;"></canvas>' +
        '<div><div style="font-family:\'Tektur\',sans-serif;font-size:14px;font-weight:700;letter-spacing:2.8px;color:#6ef3ff;">ГОЛОГРАФИЧЕСКИЙ КОНТУР АРХИТЕКТОРА</div><div id="holo-sub-telemetry" style="font-size:10px;letter-spacing:1.8px;color:#ffd68f;margin-top:2px;">ФОКУС ЗАХВАЧЕН • ФОНОВЫЙ GUI ОТКЛЮЧЁН</div></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;">' +
        '<input id="god-search" placeholder="Поиск процесса..." style="background:rgba(4,14,30,0.9);border:1px solid rgba(110,243,255,0.5);color:#dff6ff;padding:5px 10px;font-size:11px;width:155px;outline:none;">' +
        '<button id="god-notebook-btn" style="background:rgba(255,160,110,0.16);border:1px solid rgba(255,160,110,0.7);color:#ffb480;padding:6px 10px;font-size:10px;font-weight:700;cursor:pointer;">БЛОКНОТ ОШИБОК (0)</button>' +
        '<button id="god-filter-btn" style="background:rgba(110,243,255,0.14);border:1px solid rgba(110,243,255,0.65);color:#6ef3ff;padding:6px 10px;font-size:10px;font-weight:700;cursor:pointer;">ФИЛЬТР: ВСЕ</button>' +
        '<button id="dev-close" style="background:rgba(255,75,95,0.22);border:1px solid rgba(255,90,110,0.75);color:#ff9aa6;padding:6px 12px;font-size:10px;font-weight:700;cursor:pointer;">ЗАКРЫТЬ [ESC]</button>' +
      '</div>' +
    '</div>' +
    '<div id="arch-scroll" style="flex:1;overflow-y:auto;padding:14px 22px;display:flex;flex-direction:column;gap:12px;">' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;">' +
        '<div id="god-card-hw" class="holo-card"></div>' +
        '<div id="god-card-net" class="holo-card"></div>' +
      '</div>' +
      '<div id="god-notebook-box" class="holo-card" style="display:none;border-color:rgba(255,160,110,0.65);">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
          '<span style="font-size:11px;font-weight:700;letter-spacing:2px;color:#ffb480;">ВЕЧНЫЙ БЛОКНОТ ОШИБОК И ПРИЧИН (ЧЕЛОВЕЧЕСКИМ ЯЗЫКОМ)</span>' +
          '<button id="god-clear-err" style="background:rgba(255,160,110,0.15);border:1px solid rgba(255,160,110,0.55);color:#ffb480;padding:2px 9px;font-size:9.5px;font-weight:700;cursor:pointer;">ОЧИСТИТЬ БЛОКНОТ</button>' +
        '</div>' +
        '<div id="god-eternal-list" style="height:45vh;overflow-y:scroll;padding-right:4px;"></div>' +
      '</div>' +
      '<div id="god-main-grid" style="display:grid;grid-template-columns:1.6fr 1fr;gap:12px;flex:1;min-height:310px;">' +
        '<div class="holo-card" style="display:flex;flex-direction:column;min-height:300px;">' +
          '<div id="god-procs-hdr" style="font-size:11px;font-weight:700;letter-spacing:2px;color:#ffd68f;margin-bottom:8px;">4. РЕЕСТР ПРОЦЕССОВ WINDOWS</div>' +
          '<div id="god-procs-list" style="height:54vh;overflow-y:scroll;padding-right:6px;"></div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:12px;">' +
          '<div id="god-card-peers" class="holo-card"></div>' +
          '<div class="holo-card" style="flex:1;display:flex;flex-direction:column;min-height:160px;">' +
            '<div style="font-size:11px;font-weight:700;letter-spacing:2px;color:#6ef3ff;margin-bottom:8px;">6. ЖИВАЯ ЛЕНТА СЕТИ</div>' +
            '<div id="god-logs-list" style="height:24vh;overflow-y:scroll;"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(panel);
  function setBackgroundGuiActive(active){
    ['top-left', 'top-right', 'ether', 'chat-wrap', 'nav-bar', 'sub-bar', 'dev-live-footer'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) { el.style.visibility = active ? '' : 'hidden'; el.style.pointerEvents = active ? '' : 'none'; }
    });
    document.querySelectorAll('body > canvas').forEach(function(cv){
      cv.style.visibility = active ? 'visible' : 'hidden';
      cv.style.pointerEvents = active ? '' : 'none';
    });
  }

  var holoCvs = document.getElementById('holo-core-cvs');
  var holoCtx = holoCvs.getContext('2d');
  var holoTimer = null;

  function setPanelOpen(open){
    panel.style.display = open ? 'flex' : 'none';
    setBackgroundGuiActive(!open);
    if (open) {
        function packCosmosHud(){
    var rHud = document.getElementById('real-nav-hud');
    if (!rHud || rHud.dataset.packed === '1') return;
    rHud.dataset.packed = '1';
    var tl = document.getElementById('top-left');
    var cBtn = document.createElement('button');
    cBtn.id = 'cosmos-toggle-btn';
    cBtn.textContent = '✦ КОСМОС ▾';
    cBtn.style.cssText = 'pointer-events:auto;background:rgba(8,18,34,0.9);border:1px solid rgba(135,195,255,0.55);color:#dff6ff;height:30px;padding:0 11px;font-family:"Jura","Segoe UI",sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;cursor:pointer;margin-left:8px;border-radius:3px;';
    if (tl) tl.appendChild(cBtn);

    rHud.style.cssText = 'position:fixed;top:48px;left:220px;z-index:99990;width:230px;background:rgba(4,12,26,0.96);border:1px solid rgba(135,195,255,0.55);border-radius:3px;padding:8px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);pointer-events:auto;';
    Array.from(rHud.children).forEach(function(ch){
      if (ch.tagName === 'BUTTON') {
        ch.style.width = '100%';
        ch.style.textAlign = 'left';
        ch.style.padding = '5px 8px';
        ch.style.fontSize = '10.5px';
      } else {
        ch.style.fontSize = '9.5px';
        ch.style.padding = '2px 4px 4px 4px';
        ch.style.borderBottom = '1px solid rgba(135,195,255,0.2)';
      }
    });
    document.body.appendChild(rHud);

    cBtn.onclick = function(e){
      if (e) e.stopPropagation();
      var open = (rHud.style.display === 'none');
      rHud.style.display = open ? 'flex' : 'none';
      cBtn.style.borderColor = open ? '#ffd68f' : 'rgba(135,195,255,0.55)';
      cBtn.style.color = open ? '#ffd68f' : '#dff6ff';
    };
    document.addEventListener('pointerdown', function(e){
      if (rHud.style.display === 'flex' && e.target !== cBtn && !rHud.contains(e.target)) {
        rHud.style.display = 'none';
        cBtn.style.borderColor = 'rgba(135,195,255,0.55)';
        cBtn.style.color = '#dff6ff';
      }
    });
  }
  packCosmosHud();
  setInterval(packCosmosHud, 600);
  pollConsole();
      if (!holoTimer) {
        holoTimer = setInterval(function(){
          var t = performance.now() * 0.002;
          holoCtx.clearRect(0, 0, 44, 44);
          holoCtx.save();
          holoCtx.translate(22, 22);
          for (var r = 0; r < 3; r++) {
            holoCtx.save();
            holoCtx.rotate(t * (r % 2 === 0 ? 1 : -1.3) + r);
            holoCtx.scale(1, 0.45);
            holoCtx.strokeStyle = r === 1 ? '#ffd68f' : '#6ef3ff';
            holoCtx.lineWidth = 1.5;
            holoCtx.beginPath();
            holoCtx.arc(0, 0, 11 + r * 3.5, 0, Math.PI * 1.4);
            holoCtx.stroke();
            holoCtx.restore();
          }
          holoCtx.fillStyle = '#6ef3ff';
          holoCtx.beginPath(); holoCtx.arc(0, 0, 3.5, 0, Math.PI * 2); holoCtx.fill();
          holoCtx.restore();
        }, 50);
      }
    } else if (holoTimer) {
      clearInterval(holoTimer);
      holoTimer = null;
    }
  }

  devBtn.onclick = function(){ miniNav.style.display = (miniNav.style.display === 'none') ? 'flex' : 'none'; };
  document.getElementById('dev-close').onclick = function(){ setPanelOpen(false); };
  document.addEventListener('keydown', function(e){
    if (panel.style.display === 'flex' && e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      setPanelOpen(false);
    }
  }, true);

  var onlyHogs = false, searchQ = '', notebookOpen = false;
  document.getElementById('god-notebook-btn').onclick = function(){
    notebookOpen = !notebookOpen;
    document.getElementById('god-notebook-box').style.display = notebookOpen ? 'block' : 'none';
    document.getElementById('god-main-grid').style.display = notebookOpen ? 'none' : 'grid';
    this.style.background = notebookOpen ? 'rgba(255,160,110,0.35)' : 'rgba(255,160,110,0.16)';
  };
  document.getElementById('god-filter-btn').onclick = function(){
    onlyHogs = !onlyHogs;
    this.textContent = onlyHogs ? 'ФИЛЬТР: ПОЖИРАТЕЛИ RAM' : 'ФИЛЬТР: ВСЕ';
    this.style.borderColor = onlyHogs ? '#ff8a96' : 'rgba(110,243,255,0.65)';
    this.style.color = onlyHogs ? '#ff8a96' : '#6ef3ff';
      function packCosmosHud(){
    var rHud = document.getElementById('real-nav-hud');
    if (!rHud || rHud.dataset.packed === '1') return;
    rHud.dataset.packed = '1';
    var tl = document.getElementById('top-left');
    var cBtn = document.createElement('button');
    cBtn.id = 'cosmos-toggle-btn';
    cBtn.textContent = '✦ КОСМОС ▾';
    cBtn.style.cssText = 'pointer-events:auto;background:rgba(8,18,34,0.9);border:1px solid rgba(135,195,255,0.55);color:#dff6ff;height:30px;padding:0 11px;font-family:"Jura","Segoe UI",sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;cursor:pointer;margin-left:8px;border-radius:3px;';
    if (tl) tl.appendChild(cBtn);

    rHud.style.cssText = 'position:fixed;top:48px;left:220px;z-index:99990;width:230px;background:rgba(4,12,26,0.96);border:1px solid rgba(135,195,255,0.55);border-radius:3px;padding:8px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);pointer-events:auto;';
    Array.from(rHud.children).forEach(function(ch){
      if (ch.tagName === 'BUTTON') {
        ch.style.width = '100%';
        ch.style.textAlign = 'left';
        ch.style.padding = '5px 8px';
        ch.style.fontSize = '10.5px';
      } else {
        ch.style.fontSize = '9.5px';
        ch.style.padding = '2px 4px 4px 4px';
        ch.style.borderBottom = '1px solid rgba(135,195,255,0.2)';
      }
    });
    document.body.appendChild(rHud);

    cBtn.onclick = function(e){
      if (e) e.stopPropagation();
      var open = (rHud.style.display === 'none');
      rHud.style.display = open ? 'flex' : 'none';
      cBtn.style.borderColor = open ? '#ffd68f' : 'rgba(135,195,255,0.55)';
      cBtn.style.color = open ? '#ffd68f' : '#dff6ff';
    };
    document.addEventListener('pointerdown', function(e){
      if (rHud.style.display === 'flex' && e.target !== cBtn && !rHud.contains(e.target)) {
        rHud.style.display = 'none';
        cBtn.style.borderColor = 'rgba(135,195,255,0.55)';
        cBtn.style.color = '#dff6ff';
      }
    });
  }
  packCosmosHud();
  setInterval(packCosmosHud, 600);
  pollConsole();
  };
  document.getElementById('god-search').oninput = function(){
    searchQ = (this.value || '').toLowerCase().trim();
      function packCosmosHud(){
    var rHud = document.getElementById('real-nav-hud');
    if (!rHud || rHud.dataset.packed === '1') return;
    rHud.dataset.packed = '1';
    var tl = document.getElementById('top-left');
    var cBtn = document.createElement('button');
    cBtn.id = 'cosmos-toggle-btn';
    cBtn.textContent = '✦ КОСМОС ▾';
    cBtn.style.cssText = 'pointer-events:auto;background:rgba(8,18,34,0.9);border:1px solid rgba(135,195,255,0.55);color:#dff6ff;height:30px;padding:0 11px;font-family:"Jura","Segoe UI",sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;cursor:pointer;margin-left:8px;border-radius:3px;';
    if (tl) tl.appendChild(cBtn);

    rHud.style.cssText = 'position:fixed;top:48px;left:220px;z-index:99990;width:230px;background:rgba(4,12,26,0.96);border:1px solid rgba(135,195,255,0.55);border-radius:3px;padding:8px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);pointer-events:auto;';
    Array.from(rHud.children).forEach(function(ch){
      if (ch.tagName === 'BUTTON') {
        ch.style.width = '100%';
        ch.style.textAlign = 'left';
        ch.style.padding = '5px 8px';
        ch.style.fontSize = '10.5px';
      } else {
        ch.style.fontSize = '9.5px';
        ch.style.padding = '2px 4px 4px 4px';
        ch.style.borderBottom = '1px solid rgba(135,195,255,0.2)';
      }
    });
    document.body.appendChild(rHud);

    cBtn.onclick = function(e){
      if (e) e.stopPropagation();
      var open = (rHud.style.display === 'none');
      rHud.style.display = open ? 'flex' : 'none';
      cBtn.style.borderColor = open ? '#ffd68f' : 'rgba(135,195,255,0.55)';
      cBtn.style.color = open ? '#ffd68f' : '#dff6ff';
    };
    document.addEventListener('pointerdown', function(e){
      if (rHud.style.display === 'flex' && e.target !== cBtn && !rHud.contains(e.target)) {
        rHud.style.display = 'none';
        cBtn.style.borderColor = 'rgba(135,195,255,0.55)';
        cBtn.style.color = '#dff6ff';
      }
    });
  }
  packCosmosHud();
  setInterval(packCosmosHud, 600);
  pollConsole();
  };
  document.getElementById('god-clear-err').onclick = function(){
    fetch(apiBase + '/api/god/errors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear: true })
    }).then(function(){   function packCosmosHud(){
    var rHud = document.getElementById('real-nav-hud');
    if (!rHud || rHud.dataset.packed === '1') return;
    rHud.dataset.packed = '1';
    var tl = document.getElementById('top-left');
    var cBtn = document.createElement('button');
    cBtn.id = 'cosmos-toggle-btn';
    cBtn.textContent = '✦ КОСМОС ▾';
    cBtn.style.cssText = 'pointer-events:auto;background:rgba(8,18,34,0.9);border:1px solid rgba(135,195,255,0.55);color:#dff6ff;height:30px;padding:0 11px;font-family:"Jura","Segoe UI",sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;cursor:pointer;margin-left:8px;border-radius:3px;';
    if (tl) tl.appendChild(cBtn);

    rHud.style.cssText = 'position:fixed;top:48px;left:220px;z-index:99990;width:230px;background:rgba(4,12,26,0.96);border:1px solid rgba(135,195,255,0.55);border-radius:3px;padding:8px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);pointer-events:auto;';
    Array.from(rHud.children).forEach(function(ch){
      if (ch.tagName === 'BUTTON') {
        ch.style.width = '100%';
        ch.style.textAlign = 'left';
        ch.style.padding = '5px 8px';
        ch.style.fontSize = '10.5px';
      } else {
        ch.style.fontSize = '9.5px';
        ch.style.padding = '2px 4px 4px 4px';
        ch.style.borderBottom = '1px solid rgba(135,195,255,0.2)';
      }
    });
    document.body.appendChild(rHud);

    cBtn.onclick = function(e){
      if (e) e.stopPropagation();
      var open = (rHud.style.display === 'none');
      rHud.style.display = open ? 'flex' : 'none';
      cBtn.style.borderColor = open ? '#ffd68f' : 'rgba(135,195,255,0.55)';
      cBtn.style.color = open ? '#ffd68f' : '#dff6ff';
    };
    document.addEventListener('pointerdown', function(e){
      if (rHud.style.display === 'flex' && e.target !== cBtn && !rHud.contains(e.target)) {
        rHud.style.display = 'none';
        cBtn.style.borderColor = 'rgba(135,195,255,0.55)';
        cBtn.style.color = '#dff6ff';
      }
    });
  }
  packCosmosHud();
  setInterval(packCosmosHud, 600);
  pollConsole(); });
  };

  var footerBar = document.createElement('div');
  footerBar.id = 'dev-live-footer';
  footerBar.style.cssText = 'position:fixed;bottom:6px;left:50%;transform:translateX(-50%);z-index:99985;padding:3px 14px;border:1px solid rgba(110,243,255,0.35);background:rgba(4,10,20,0.82);color:#9ad8f5;font-size:10px;letter-spacing:1.2px;pointer-events:none;white-space:nowrap;';
  footerBar.textContent = 'MESH СЕТЬ: ИНИЦИАЛИЗАЦИЯ...';
  document.body.appendChild(footerBar);

  window.killRealityProc = function(pid){
    fetch(apiBase + '/api/god/kill_pid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pid: pid })
    }).then(function(){   function packCosmosHud(){
    var rHud = document.getElementById('real-nav-hud');
    if (!rHud || rHud.dataset.packed === '1') return;
    rHud.dataset.packed = '1';
    var tl = document.getElementById('top-left');
    var cBtn = document.createElement('button');
    cBtn.id = 'cosmos-toggle-btn';
    cBtn.textContent = '✦ КОСМОС ▾';
    cBtn.style.cssText = 'pointer-events:auto;background:rgba(8,18,34,0.9);border:1px solid rgba(135,195,255,0.55);color:#dff6ff;height:30px;padding:0 11px;font-family:"Jura","Segoe UI",sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;cursor:pointer;margin-left:8px;border-radius:3px;';
    if (tl) tl.appendChild(cBtn);

    rHud.style.cssText = 'position:fixed;top:48px;left:220px;z-index:99990;width:230px;background:rgba(4,12,26,0.96);border:1px solid rgba(135,195,255,0.55);border-radius:3px;padding:8px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);pointer-events:auto;';
    Array.from(rHud.children).forEach(function(ch){
      if (ch.tagName === 'BUTTON') {
        ch.style.width = '100%';
        ch.style.textAlign = 'left';
        ch.style.padding = '5px 8px';
        ch.style.fontSize = '10.5px';
      } else {
        ch.style.fontSize = '9.5px';
        ch.style.padding = '2px 4px 4px 4px';
        ch.style.borderBottom = '1px solid rgba(135,195,255,0.2)';
      }
    });
    document.body.appendChild(rHud);

    cBtn.onclick = function(e){
      if (e) e.stopPropagation();
      var open = (rHud.style.display === 'none');
      rHud.style.display = open ? 'flex' : 'none';
      cBtn.style.borderColor = open ? '#ffd68f' : 'rgba(135,195,255,0.55)';
      cBtn.style.color = open ? '#ffd68f' : '#dff6ff';
    };
    document.addEventListener('pointerdown', function(e){
      if (rHud.style.display === 'flex' && e.target !== cBtn && !rHud.contains(e.target)) {
        rHud.style.display = 'none';
        cBtn.style.borderColor = 'rgba(135,195,255,0.55)';
        cBtn.style.color = '#dff6ff';
      }
    });
  }
  packCosmosHud();
  setInterval(packCosmosHud, 600);
  pollConsole(); });
  };

  function makeHoloBar(label, pct, sub, color){
    var v = Math.max(0, Math.min(100, Number(pct) || 0));
    return '<div style="margin-bottom:8px;"><div style="display:flex;justify-content:space-between;font-size:11px;letter-spacing:1px;margin-bottom:3px;"><span>' + label + '</span><span style="color:' + color + ';font-weight:700;">' + v + '% ' + (sub || '') + '</span></div><div style="height:7px;background:rgba(110,243,255,0.1);border-radius:2px;overflow:hidden;"><div style="width:' + v + '%;height:100%;background:' + color + ';"></div></div></div>';
  }
  var lastChatErr = '';
  setInterval(function(){
    var ea = document.getElementById('ether-a');
    if (ea && ea.textContent && ea.textContent.indexOf('[Ошибка]') !== -1 && ea.textContent !== lastChatErr) {
      lastChatErr = ea.textContent;
      window.logEternalError(lastChatErr);
    }
  }, 1500);

  async function pollConsole(){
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

    if (panel.style.display === 'none') return;

    var g = { cpu: 15, ram_pct: 50, ram_used_gb: 0, ram_total_gb: 0, ollama_ok: false, procs: [], hogs_count: 0 };
    var coreOk = false, eternalItems = [];
    try {
      var r = await fetch(apiBase + '/api/god/telemetry', { cache: 'no-store' });
      if (r.ok) { coreOk = true; g = await r.json(); }
      var er = await fetch(apiBase + '/api/god/errors', { cache: 'no-store' });
      if (er.ok) { var ed = await er.json(); eternalItems = ed.items || []; }
    } catch(e){}

    if (coreOk && !g.ollama_ok) window.logEternalError('ollama 11434 не отвечает');

    var hCss = 'font-size:11px;font-weight:700;letter-spacing:2px;color:#ffd68f;margin-bottom:8px;';
    document.getElementById('god-card-hw').innerHTML =
      '<div style="' + hCss + '">1. МАТЕРИЯ И НЕЙРОЯДРО</div>' +
      '<div style="font-size:11.5px;margin-bottom:8px;">API: ' + (coreOk ? '<b style="color:#47e89b;">В СЕТИ</b>' : '<b style="color:#ff6b7a;">НЕТ</b>') + ' • Ollama: ' + (g.ollama_ok ? '<b style="color:#47e89b;">АКТИВНА</b>' : '<b style="color:#ff6b7a;">ОСТАНОВЛЕНА</b>') + '</div>' +
      makeHoloBar('ПРОЦЕССОР (CPU)', g.cpu, '', '#6ef3ff') +
      makeHoloBar('ПАМЯТЬ (RAM)', g.ram_pct, '(' + g.ram_used_gb + '/' + g.ram_total_gb + ' ГБ)', '#ffd68f');

    document.getElementById('god-card-net').innerHTML =
      '<div style="' + hCss + '">2. MESH-СЕТЬ И СТУКИ В ЯДРО</div>' +
      '<div style="font-size:11.5px;margin-bottom:8px;">Каналы связи: ' + (ready ? '<b style="color:#47e89b;">' + brokers.join(' + ') + '</b>' : '<b style="color:#ff6b7a;">НЕТ СВЯЗИ</b>') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        '<div style="background:rgba(4,12,26,0.65);border:1px solid rgba(110,243,255,0.28);padding:6px 10px;"><div style="font-size:9.5px;color:#8cb2d8;">ВХОДЯЩИХ СТУКОВ</div><div style="font-size:18px;font-weight:700;color:#6ef3ff;">' + stats.knocks + '</div></div>' +
        '<div style="background:rgba(4,12,26,0.65);border:1px solid rgba(71,232,155,0.3);padding:6px 10px;"><div style="font-size:9.5px;color:#8cb2d8;">ОТДАНО ОТВЕТОВ</div><div style="font-size:18px;font-weight:700;color:#47e89b;">' + stats.delivered + '</div></div>' +
      '</div>' +
      '<div style="font-size:11px;color:#8ec5e8;margin-top:6px;">Достучалось до ядра: <b>' + stats.reachedCore + '</b> • Пожирателей RAM: <b style="color:#ff8a96;">' + g.hogs_count + '</b></div>';

    var nbBtn = document.getElementById('god-notebook-btn');
    if (nbBtn) nbBtn.textContent = 'БЛОКНОТ ОШИБОК (' + eternalItems.length + ')';
    var etEl = document.getElementById('god-eternal-list');
    var etScroll = etEl.scrollTop;
    etEl.innerHTML = eternalItems.length
      ? eternalItems.map(function(it){
          var cnt = it.count > 1 ? (' <span style="background:rgba(255,90,110,0.3);padding:1px 6px;border-radius:2px;font-size:10px;">×' + it.count + '</span>') : '';
          return '<div style="padding:7px 10px;background:rgba(255,90,110,0.12);border-left:3px solid #ff6b7a;margin-bottom:6px;"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:#ff9aa6;font-weight:700;"><span>⚠ ' + it.title + cnt + '</span><span style="color:#8cb2d8;font-weight:400;font-size:10px;">' + it.ts + '</span></div><div style="font-size:11px;color:#e4f8ff;margin-top:3px;line-height:1.4;">' + it.human + '</div></div>';
        }).join('')
      : '<div style="padding:7px 10px;background:rgba(71,232,155,0.1);border-left:3px solid #47e89b;color:#8ef7c5;font-size:11.5px;">✓ ВЕЧНЫЙ БЛОКНОТ ЧИСТ • СБОЕВ НЕ ЗАФИКСИРОВАНО</div>';
    etEl.scrollTop = etScroll;

    var listToRender = g.procs.filter(function(p){
      if (onlyHogs && !p.is_hog) return false;
      if (searchQ && p.name.toLowerCase().indexOf(searchQ) === -1) return false;
      return true;
    });
    document.getElementById('god-procs-hdr').textContent = '4. РЕЕСТР ПРОЦЕССОВ WINDOWS (' + listToRender.length + ' из ' + g.procs.length + ' | ПОЖИРАТЕЛЕЙ: ' + g.hogs_count + ')';

    var procsEl = document.getElementById('god-procs-list');
    var savedScroll = procsEl.scrollTop;
    procsEl.innerHTML = listToRender.length
      ? listToRender.map(function(p){
          var tag = p.is_rada ? '<span style="color:#6ef3ff;font-size:9.5px;">[ЯДРО РАДЫ]</span>' : (p.is_sys ? '<span style="color:#7c96b2;font-size:9.5px;">[СИСТЕМА]</span>' : (p.is_hog ? '<span style="color:#ff8a96;font-size:9.5px;font-weight:700;">[ПОЖИРАТЕЛЬ RAM]</span>' : '<span style="color:#ffd68f;font-size:9.5px;">[ФОН]</span>'));
          var actBtn = (p.is_sys || p.is_rada) ? '<span style="color:#526b84;font-size:10px;">ЗАЩИЩЁН</span>' : '<button onclick="window.killRealityProc(' + p.pid + ')" style="background:rgba(255,80,100,0.22);border:1px solid rgba(255,80,100,0.75);color:#ff9aa6;padding:2px 9px;font-size:10px;font-weight:700;cursor:pointer;">УНИЧТОЖИТЬ</button>';
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;border-bottom:1px solid rgba(110,243,255,0.1);font-size:11.5px;"><div><b>' + p.name + '</b> <span style="color:#7c96b2;font-size:10px;">#' + p.pid + '</span> ' + tag + '</div><div style="display:flex;align-items:center;gap:12px;"><span style="color:' + (p.is_hog ? '#ff8a96' : '#bfe4ff') + ';font-weight:700;">' + p.mem_mb + ' МБ</span>' + actBtn + '</div></div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11.5px;padding:8px;">Процессы не найдены.</div>';
    procsEl.scrollTop = savedScroll;

    document.getElementById('god-card-peers').innerHTML =
      '<div style="' + hCss + '">5. УСТРОЙСТВА В MESH (' + peerKeys.length + ')</div>' +
      (peerKeys.length
        ? peerKeys.map(function(k){
            var sec = Math.max(0, Math.round((Date.now() - peers[k].ts) / 1000));
            return '<div style="padding:5px 8px;background:rgba(110,243,255,0.09);border:1px solid rgba(110,243,255,0.35);margin-bottom:4px;font-size:11px;color:#47e89b;">● ' + peers[k].dev + ' (' + k + ') • пинг ' + sec + 'с</div>';
          }).join('')
        : '<div style="color:#7c96b2;font-size:11px;">Внешних устройств нет</div>');

    var logsEl = document.getElementById('god-logs-list');
    var savedLogScroll = logsEl.scrollTop;
    logsEl.innerHTML = (stats.logs && stats.logs.length)
      ? stats.logs.map(function(l){
          var c = l.lvl === 'ERR' ? '#ff7b89' : (l.lvl === 'OK' ? '#47e89b' : (l.lvl === 'WARN' ? '#ffd68f' : '#9ad8f5'));
          return '<div style="font-family:Consolas,monospace;font-size:10.5px;padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:' + c + ';">[' + l.ts + '] [' + l.lvl + '] ' + l.msg + '</div>';
        }).join('')
      : '<div style="color:#7c96b2;font-size:11px;">Лента чиста...</div>';
    logsEl.scrollTop = savedLogScroll;
  }
    function packCosmosHud(){
    var rHud = document.getElementById('real-nav-hud');
    if (!rHud || rHud.dataset.packed === '1') return;
    rHud.dataset.packed = '1';
    var tl = document.getElementById('top-left');
    var cBtn = document.createElement('button');
    cBtn.id = 'cosmos-toggle-btn';
    cBtn.textContent = '✦ КОСМОС ▾';
    cBtn.style.cssText = 'pointer-events:auto;background:rgba(8,18,34,0.9);border:1px solid rgba(135,195,255,0.55);color:#dff6ff;height:30px;padding:0 11px;font-family:"Jura","Segoe UI",sans-serif;font-size:10px;font-weight:700;letter-spacing:1.5px;cursor:pointer;margin-left:8px;border-radius:3px;';
    if (tl) tl.appendChild(cBtn);

    rHud.style.cssText = 'position:fixed;top:48px;left:220px;z-index:99990;width:230px;background:rgba(4,12,26,0.96);border:1px solid rgba(135,195,255,0.55);border-radius:3px;padding:8px;display:none;flex-direction:column;gap:4px;box-shadow:0 12px 36px rgba(0,0,0,0.88);pointer-events:auto;';
    Array.from(rHud.children).forEach(function(ch){
      if (ch.tagName === 'BUTTON') {
        ch.style.width = '100%';
        ch.style.textAlign = 'left';
        ch.style.padding = '5px 8px';
        ch.style.fontSize = '10.5px';
      } else {
        ch.style.fontSize = '9.5px';
        ch.style.padding = '2px 4px 4px 4px';
        ch.style.borderBottom = '1px solid rgba(135,195,255,0.2)';
      }
    });
    document.body.appendChild(rHud);

    cBtn.onclick = function(e){
      if (e) e.stopPropagation();
      var open = (rHud.style.display === 'none');
      rHud.style.display = open ? 'flex' : 'none';
      cBtn.style.borderColor = open ? '#ffd68f' : 'rgba(135,195,255,0.55)';
      cBtn.style.color = open ? '#ffd68f' : '#dff6ff';
    };
    document.addEventListener('pointerdown', function(e){
      if (rHud.style.display === 'flex' && e.target !== cBtn && !rHud.contains(e.target)) {
        rHud.style.display = 'none';
        cBtn.style.borderColor = 'rgba(135,195,255,0.55)';
        cBtn.style.color = '#dff6ff';
      }
    });
  }
  packCosmosHud();
  setInterval(packCosmosHud, 600);
  pollConsole();
  setInterval(pollConsole, 2500);
})();
