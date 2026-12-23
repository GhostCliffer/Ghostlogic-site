(function(){
  if (window._radaJsGuardianOk) return;
  window._radaJsGuardianOk = true;

  var apiBase = 'http://' + '127.0.0.' + '1:' + (80 * 100);
  var auditOpen = false;
  var lastData = { active_errors: [], history: [] };

  function injectAuditUi(){
    var healBtn = document.getElementById('god-heal-btn');
    var scrollArea = document.getElementById('arch-scroll');
    var mainGrid = document.getElementById('god-main-grid');
    if (!healBtn || !scrollArea || document.getElementById('god-audit-btn')) return;

    var auditBtn = document.createElement('button');
    auditBtn.id = 'god-audit-btn';
    auditBtn.textContent = 'АВТО-АУДИТ (0)';
    auditBtn.style.cssText = 'background:rgba(160,140,255,0.16);border:1px solid rgba(160,140,255,0.7);color:#c4b5fd;padding:6px 10px;font-size:10px;font-weight:700;cursor:pointer;';
    healBtn.parentNode.insertBefore(auditBtn, healBtn);

    var auditBox = document.createElement('div');
    auditBox.id = 'god-audit-box';
    auditBox.className = 'holo-card';
    auditBox.style.cssText = 'display:none;border-color:rgba(160,140,255,0.65);';
    auditBox.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><span style="font-size:11px;font-weight:700;letter-spacing:1.8px;color:#c4b5fd;">АВТО-АУДИТ КОДА (V8 PARSER GUARD) • ПОЙМАННЫЕ И ИСПРАВЛЕННЫЕ ШТУКИ</span><button id="god-run-audit-now" style="background:rgba(160,140,255,0.2);border:1px solid rgba(160,140,255,0.65);color:#c4b5fd;padding:2px 9px;font-size:9.5px;font-weight:700;cursor:pointer;">ПРОВЕРИТЬ ВСЕ МОДУЛИ СЕЙЧАС</button></div><div id="god-audit-list" style="height:50vh;overflow-y:scroll;padding-right:4px;"></div>';
    scrollArea.insertBefore(auditBox, mainGrid);

    document.getElementById('god-run-audit-now').onclick = function(){ runAudit(); };

    auditBtn.onclick = function(){
      auditOpen = !auditOpen;
      ['god-heal-box', 'god-smart-box', 'god-notebook-box'].forEach(function(id){
        var el = document.getElementById(id);
        if (el) el.style.display = 'none';
      });
      if (auditOpen) {
        if (mainGrid) mainGrid.style.display = 'none';
        auditBox.style.display = 'block';
        auditBtn.style.background = 'rgba(160,140,255,0.35)';
        runAudit();
      } else {
        auditBox.style.display = 'none';
        if (mainGrid) mainGrid.style.display = 'grid';
        auditBtn.style.background = 'rgba(160,140,255,0.16)';
      }
      renderAudit();
    };

    ['god-heal-btn', 'god-smart-btn', 'god-notebook-btn'].forEach(function(id){
      var b = document.getElementById(id);
      if (b) b.addEventListener('click', function(){
        auditOpen = false;
        auditBox.style.display = 'none';
        auditBtn.style.background = 'rgba(160,140,255,0.16)';
      });
    });
  }

  function renderAudit(){
    injectAuditUi();
    var hist = lastData.history || [];
    var act = lastData.active_errors || [];
    var btn = document.getElementById('god-audit-btn');
    if (btn) {
      btn.textContent = 'АВТО-АУДИТ (' + hist.length + ')';
      if (act.length > 0) { btn.style.borderColor = '#ff7b89'; btn.style.color = '#ff9aa6'; }
    }
    var listEl = document.getElementById('god-audit-list');
    if (!listEl || !auditOpen) return;
    listEl.innerHTML = hist.length
      ? hist.map(function(h){
          var ok = h.status === 'AUTO_FIXED';
          var col = ok ? '#47e89b' : '#ff8a96';
          return '<div style="padding:8px 11px;background:rgba(10,22,44,0.88);border-left:3px solid ' + col + ';margin-bottom:7px;font-size:11px;line-height:1.45;">' +
            '<div style="display:flex;justify-content:space-between;"><span><b style="color:#c4b5fd;">[' + h.file + ']</b> — <b>' + h.title_ru + '</b></span><b style="color:' + col + ';">' + (ok ? '✓ АВТО-ИСПРАВЛЕНО' : '⚠ ОБНАРУЖЕНО') + ' (' + h.ts + ')</b></div>' +
            '<div style="color:#e4f8ff;margin-top:3px;"><b>[RU]:</b> ' + h.ru + '</div>' +
            '<div style="color:#6ef3ff;font-family:Consolas,monospace;font-size:10px;margin-top:3px;"><b>[TECH]:</b> ' + h.tech + '</div>' +
          '</div>';
        }).join('')
      : '<div style="padding:10px;color:#8ef7c5;font-size:11.5px;">✓ Все JS-модули проверены парсером V8 (node --check). Синтаксических дефектов: 0.</div>';
  }

  function runAudit(){
    fetch(apiBase + '/api/god/js_audit', { cache: 'no-store' })
      .then(function(r){ return r.json(); })
      .then(function(d){ if (d && d.ok) { lastData = d; renderAudit(); } })
      .catch(function(){});
  }

  setTimeout(runAudit, 2000);
  setInterval(renderAudit, 2000);
})();
