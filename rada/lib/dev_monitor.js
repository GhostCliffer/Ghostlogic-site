(function(){
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  var isLocal = !isAndroid && (location.protocol === 'file:' || /^(127\.|localhost)/i.test(location.hostname));
  if (!isLocal) return;

  setInterval(function(){
    fetch('http://' + '127.0.0.1' + ':8000/client_ping', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({cid: 'exe_host', source: 'EXE_HOST'})
    }).catch(function(){});
  }, 4000);

  var topRight = document.getElementById('top-right');
  var devBtn = document.createElement('button');
  devBtn.textContent = 'РАЗРАБОТЧИК';
  devBtn.style.cssText = 'background:rgba(12,26,48,0.85);border:1px solid rgba(110,243,255,0.55);color:#6ef3ff;padding:4px 7px;font-size:9px;letter-spacing:1px;cursor:pointer;margin-right:4px;';
  if (topRight) topRight.insertBefore(devBtn, topRight.firstChild);

  var panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;top:48px;right:16px;z-index:99990;width:360px;padding:14px 16px;border:1px solid rgba(110,243,255,0.55);background:rgba(5,12,24,0.94);backdrop-filter:blur(8px);color:#dff6ff;font-size:11px;line-height:1.5;display:none;';
  panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(110,243,255,0.25);padding-bottom:6px;margin-bottom:8px;"><span style="color:#6ef3ff;font-weight:700;letter-spacing:1.5px;">МОНИТОР РАЗРАБОТЧИКА</span><span id="dev-close" style="cursor:pointer;color:#ff6b7a;">✕</span></div><div id="dev-body">Опрос ядра...</div>';
  document.body.appendChild(panel);
  devBtn.onclick = function(){ panel.style.display = (panel.style.display === 'none') ? 'block' : 'none'; };
  document.getElementById('dev-close').onclick = function(){ panel.style.display = 'none'; };

  var footerBar = document.createElement('div');
  footerBar.id = 'dev-live-footer';
  footerBar.style.cssText = 'position:fixed;bottom:6px;left:50%;transform:translateX(-50%);z-index:99985;padding:3px 14px;border:1px solid rgba(110,243,255,0.35);background:rgba(4,10,20,0.82);color:#9ad8f5;font-size:10px;letter-spacing:1.2px;pointer-events:none;white-space:nowrap;';
  footerBar.textContent = 'РАЗДАЧА: ПРОВЕРКА ТУННЕЛЯ...';
  document.body.appendChild(footerBar);

  async function pollDev(){
    var bodyEl = document.getElementById('dev-body');
    try {
      var r = await fetch('http://' + '127.0.0.1' + ':8000/dev_status', { cache: 'no-store' });
      var d = await r.json();
      var reasonTxt = d.reason || '';
      var hasTunnel = Boolean(d.tunnel_url) || (reasonTxt.indexOf('В сети [') !== -1 && reasonTxt.indexOf('Сбой') === -1);
      var mUrl = reasonTxt.match(/https:\/\/[a-zA-Z0-9.-]+\.(?:serveo\.net|serveousercontent\.com|lhr\.life|pinggy\.link)/);
      var showUrl = d.tunnel_url || (mUrl ? mUrl[0] : '—');
      var guests = d.guests_count || 0;

      footerBar.style.borderColor = hasTunnel ? 'rgba(71,232,155,0.55)' : 'rgba(255,90,105,0.55)';
      footerBar.style.color = hasTunnel ? '#7ef5bc' : '#ff8a96';
      footerBar.textContent = hasTunnel
        ? ('РАЗДАЧА: ТУННЕЛЬ АКТИВЕН • ГОСТЕЙ НА САЙТЕ: ' + guests + (guests > 0 ? ' (СОЕДИНЕНИЕ ПОЛУЧЕНО)' : ' (ОЖИДАНИЕ ВХОДА)'))
        : 'РАЗДАЧА: ТУННЕЛЬ НЕ ПОДНЯТ (ТОЛЬКО ЛОКАЛЬНЫЙ РЕЖИМ)';

      if (bodyEl) {
        var listHtml = '';
        if (d.guests && d.guests.length > 0) {
          listHtml = d.guests.map(function(g){
            return '<div style="color:#47e89b;">• [' + g.source + '] — ПОЛУЧАЕТ СОЕДИНЕНИЕ</div>';
          }).join('');
        } else {
          listHtml = '<div style="color:#88a4bd;">Сейчас на сайте никого нет</div>';
        }
        bodyEl.innerHTML =
          '<div><b>Туннель:</b> ' + (hasTunnel ? '<span style="color:#47e89b;">АКТИВЕН</span>' : '<span style="color:#ff6b7a;">НЕТ</span>') + '</div>' +
          '<div style="font-size:10px;color:#8ec5e8;word-break:break-all;margin-bottom:4px;">' + showUrl + '</div>' +
          '<div style="font-size:10px;color:#ffd68f;background:rgba(255,214,143,0.08);border-left:2px solid #ffd68f;padding:4px 6px;margin-bottom:8px;word-break:break-word;"><b>Причина / статус:</b> ' + (reasonTxt || 'нет данных') + '</div>' +
          '<div><b>Гостей онлайн:</b> <span style="color:#ffd68f;font-weight:700;">' + guests + '</span></div>' +
          '<div style="margin-top:4px;">' + listHtml + '</div>';
      }
    } catch(e){
      footerBar.textContent = 'РАЗДАЧА: ЛОКАЛЬНЫЙ МОСТ НЕ ОТВЕЧАЕТ';
    }
  }
  pollDev();
  setInterval(pollDev, 2000);
})();
