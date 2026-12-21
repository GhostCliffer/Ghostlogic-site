(function(){
  var setPop = document.getElementById('settings-pop');
  if (!setPop) return;

  var isLocalPC = !Boolean(window.Capacitor) && !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  var localBase = 'http://' + '127.0.0.1' + ':8000';

  var sep = document.createElement('div');
  sep.className = 'st-title';
  sep.style.marginTop = '6px';
  sep.textContent = 'КАСТОМИЗАЦИЯ';
  setPop.appendChild(sep);

  var openBtn = document.createElement('button');
  openBtn.className = 'mode-btn';
  openBtn.id = 'btn-author-pack';
  openBtn.style.cssText = 'border-color:rgba(255,214,143,0.65);color:#ffd68f;width:100%;';
  openBtn.textContent = 'АВТОРСКАЯ ПЕРСОНАЛИЗАЦИЯ';
  setPop.appendChild(openBtn);

  var modal = document.createElement('div');
  modal.id = 'author-pack-modal';
  modal.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:560px;max-width:94vw;max-height:84vh;background:rgba(4,10,20,0.96);border:1px solid rgba(135,195,255,0.48);border-radius:4px;padding:18px;display:none;flex-direction:column;gap:12px;z-index:99995;pointer-events:auto;backdrop-filter:blur(14px);box-shadow:0 20px 60px rgba(0,0,0,0.92);color:#e6f4ff;font-family:"Jura","Segoe UI",sans-serif;';
  modal.innerHTML = [
    '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(135,195,255,0.22);padding-bottom:10px;gap:8px;flex-wrap:wrap;">',
    '  <span style="font-family:\'Tektur\',sans-serif;font-size:12px;font-weight:700;letter-spacing:2.2px;color:#ffd68f;">АВТОРСКАЯ ПЕРСОНАЛИЗАЦИЯ</span>',
    '  <div style="display:flex;gap:6px;align-items:center;">',
    (isLocalPC ? '<button id="ap-reset-gui" class="mode-btn" style="padding:4px 8px;font-size:9.5px;border-color:rgba(110,243,255,0.5);color:#6ef3ff;">ДЕФОЛТ GUI</button><button id="ap-open-dir" class="mode-btn" style="padding:4px 8px;font-size:9.5px;">ПАПКА</button>' : ''),
    '    <button id="ap-close" class="mode-btn" style="padding:4px 9px;font-size:9.5px;border-color:rgba(255,120,135,0.5);color:#ff9aa6;">ЗАКРЫТЬ</button>',
    '  </div>',
    '</div>',
    '<div style="display:flex;gap:8px;">',
    '  <button id="ap-tab-pc" class="mode-btn sel" style="flex:1;">ПК (WINDOWS)</button>',
    '  <button id="ap-tab-mob" class="mode-btn" style="flex:1;">ТЕЛЕФОН (ANDROID)</button>',
    '</div>',
    '<div id="ap-list" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding-right:4px;min-height:140px;"></div>',
    '<div id="ap-guide" style="display:none;background:rgba(12,26,48,0.85);border:1px solid rgba(110,243,255,0.35);padding:10px 12px;font-size:11.5px;line-height:1.45;color:#bfe4ff;"></div>'
  ].join('');
  document.body.appendChild(modal);

  var activeTab = 'pc', packData = { pc: [], mobile: [] };
  function getApiBase(){ return window.__RADA_TUNNEL_HOST__ ? ('https://' + window.__RADA_TUNNEL_HOST__) : localBase; }

  function showGuide(kind){
    var g = document.getElementById('ap-guide');
    if (g.style.display === 'block' && g.dataset.k === kind) { g.style.display = 'none'; return; }
    g.dataset.k = kind; g.style.display = 'block';
    g.innerHTML = (kind === 'cursor')
      ? '<b style="color:#ffd68f;">Варианты установки курсора:</b><br>• <b>В GUI:</b> применяет курсор только внутри окна РАДЫ.<br>• <b>ВЕЗДЕ:</b> ставит курсор системным на весь Windows (при запуске и в системе).<br>• <b>СКАЧАТЬ:</b> сохраняет .ani / .cur для ручной установки (Панель управления → Мышь → Указатели).'
      : '<b style="color:#ffd68f;">Установка на телефон:</b><br>1. Нажми <b>«СКАЧАТЬ»</b> — файл загрузится в «Загрузки».<br>2. Открой через проводник или примени в настройках экрана/звука.';
  }

  function renderList(){
    var listEl = document.getElementById('ap-list');
    var items = packData[activeTab] || [];
    if (!items.length) {
      listEl.innerHTML = '<div style="text-align:center;color:#7c96b2;padding:28px 10px;font-size:12px;">В этом разделе пока пусто.<br>Закинь любой файл в папку <b>Авторская персонализация\\' + (activeTab === 'pc' ? 'ПК' : 'Телефон') + '</b> — он появится здесь сам.</div>';
      return;
    }
    listEl.innerHTML = '';
    items.forEach(function(item){
      var card = document.createElement('div');
      card.style.cssText = 'background:rgba(10,20,38,0.78);border:1px solid rgba(140,190,245,0.28);padding:10px 12px;border-radius:3px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;';
      var dlUrl = getApiBase() + '/api/custom_pack/download/' + activeTab + '/' + encodeURIComponent(item.filename);

      var left = document.createElement('div');
      left.style.cssText = 'flex:1;min-width:170px;';
      left.innerHTML = '<div style="font-weight:700;color:#fff;font-size:12.5px;letter-spacing:1px;">' + item.name + '</div><div style="font-size:10.5px;color:#8cb2d8;margin-top:2px;">' + item.filename + ' • ' + item.size_kb + ' КБ</div>';

      var btns = document.createElement('div');
      btns.style.cssText = 'display:flex;gap:5px;flex-wrap:wrap;';

      if (isLocalPC && activeTab === 'pc' && item.kind === 'cursor') {
        var bGui = document.createElement('button');
        bGui.className = 'mode-btn';
        bGui.style.cssText = 'padding:5px 8px;font-size:9.5px;color:#7ce8ff;border-color:rgba(124,232,255,0.55);';
        bGui.textContent = 'В GUI';
        bGui.onclick = function(){
          var _k = /Квазар|3C273|quasar/i.test(item.filename) ? 'quasar' : 'blackhole'; if (typeof window.setRadaGuiCursor === 'function') window.setRadaGuiCursor('custom', _k);
          bGui.textContent = 'ОК'; setTimeout(function(){ bGui.textContent = 'В GUI'; }, 1400);
        };
        btns.appendChild(bGui);

        var bSys = document.createElement('button');
        bSys.className = 'mode-btn';
        bSys.style.cssText = 'padding:5px 8px;font-size:9.5px;color:#47e89b;border-color:rgba(71,232,155,0.55);';
        bSys.textContent = 'ВЕЗДЕ';
        bSys.onclick = function(){
          bSys.textContent = '...';
          fetch(localBase + '/api/custom_pack/apply', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ action: 'apply', filename: item.filename })
          }).then(function(){ bSys.textContent = 'АКТИВЕН'; setTimeout(function(){ bSys.textContent = 'ВЕЗДЕ'; }, 1600); });
        };
        btns.appendChild(bSys);
      }

      var aDl = document.createElement('a');
      aDl.href = dlUrl; aDl.download = item.filename; aDl.className = 'mode-btn';
      aDl.style.cssText = 'text-decoration:none;padding:5px 8px;font-size:9.5px;color:#ffd68f;border-color:rgba(255,214,143,0.45);';
      aDl.textContent = 'СКАЧАТЬ';
      btns.appendChild(aDl);

      var bHelp = document.createElement('button');
      bHelp.className = 'mode-btn'; bHelp.style.cssText = 'padding:5px 7px;font-size:9.5px;'; bHelp.textContent = '?';
      bHelp.onclick = function(){ showGuide(item.kind); };
      btns.appendChild(bHelp);

      card.appendChild(left); card.appendChild(btns); listEl.appendChild(card);
    });
  }

  function loadPack(){
    var listEl = document.getElementById('ap-list');
    listEl.innerHTML = '<div style="text-align:center;color:#8cb2d8;padding:24px;">Сканирование папок...</div>';
    fetch(getApiBase() + '/api/custom_pack', { cache: 'no-store' })
      .then(function(r){ return r.json(); })
      .then(function(d){ if (!d || !Array.isArray(d.pc)) { listEl.innerHTML = '<div style="text-align:center;color:#ff8c9a;padding:20px;">Старый сервер без роута. Перезапусти РАДУ.</div>'; return; } packData = d; renderList(); })
      .catch(function(){ setTimeout(loadPack, 1200); });
  }

  openBtn.onclick = function(){ setPop.style.display = 'none'; modal.style.display = 'flex'; loadPack(); };
  document.getElementById('ap-close').onclick = function(){ modal.style.display = 'none'; };
  document.getElementById('ap-tab-pc').onclick = function(){ activeTab = 'pc'; this.classList.add('sel'); document.getElementById('ap-tab-mob').classList.remove('sel'); document.getElementById('ap-guide').style.display = 'none'; renderList(); };
  document.getElementById('ap-tab-mob').onclick = function(){ activeTab = 'mobile'; this.classList.add('sel'); document.getElementById('ap-tab-pc').classList.remove('sel'); document.getElementById('ap-guide').style.display = 'none'; renderList(); };

  var resetBtn = document.getElementById('ap-reset-gui');
  if (resetBtn) resetBtn.onclick = function(){ if (typeof window.setRadaGuiCursor === 'function') window.setRadaGuiCursor('default', ''); };

  var dirBtn = document.getElementById('ap-open-dir');
  if (dirBtn) dirBtn.onclick = function(){ fetch(localBase + '/api/custom_pack/apply', { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ action: 'open_folder' }) }); };
})();