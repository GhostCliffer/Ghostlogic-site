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
  panel.style.cssText = 'position:fixed;top:48px;right:16px;z-index:99990;width:360px;padding:14px 16px;border:1px solid rgba(110,243,255,0.55);background:rgba(5,12,24,0.94);backdrop-filter:blur(8px);color:#dff6ff;font-size:11px;line-height:1.5;display:none;';
  panel.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(110,243,255,0.25);padding-bottom:6px;margin-bottom:8px;"><span style="color:#6ef3ff;font-weight:700;letter-spacing:1.5px;">МОНИТОР РАЗРАБОТЧИКА (P2P)</span><span id="dev-close" style="cursor:pointer;color:#ff6b7a;">✕</span></div><div id="dev-body">Инициализация P2P-узла...</div>';
  document.body.appendChild(panel);
  devBtn.onclick = function(){ panel.style.display = (panel.style.display === 'none') ? 'block' : 'none'; };
  document.getElementById('dev-close').onclick = function(){ panel.style.display = 'none'; };

  var footerBar = document.createElement('div');
  footerBar.id = 'dev-live-footer';
  footerBar.style.cssText = 'position:fixed;bottom:6px;left:50%;transform:translateX(-50%);z-index:99985;padding:3px 14px;border:1px solid rgba(110,243,255,0.35);background:rgba(4,10,20,0.82);color:#9ad8f5;font-size:10px;letter-spacing:1.2px;pointer-events:none;white-space:nowrap;';
  footerBar.textContent = 'P2P СЕТЬ: ПОДЪЁМ УЗЛА...';
  document.body.appendChild(footerBar);

  function pollP2P(){
    var bodyEl = document.getElementById('dev-body');
    var ready = Boolean(window.__RADA_P2P_HOST_READY__);
    var peers = window.__RADA_P2P_PEERS__ || {};
    var keys = Object.keys(peers);
    var guests = keys.length;

    footerBar.style.borderColor = ready ? 'rgba(71,232,155,0.55)' : 'rgba(255,90,105,0.55)';
    footerBar.style.color = ready ? '#7ef5bc' : '#ff8a96';
    footerBar.textContent = ready
      ? ('P2P СЕТЬ: УЗЕЛ АКТИВЕН • ПОДКЛЮЧЕНО УСТРОЙСТВ: ' + guests + (guests > 0 ? ' (ПРЯМОЙ КАНАЛ)' : ' (ОЖИДАНИЕ ВХОДА)'))
      : 'P2P СЕТЬ: ПОДКЛЮЧЕНИЕ К СИГНАЛИНГУ...';

    if (bodyEl) {
      var listHtml = guests > 0
        ? keys.map(function(k){ return '<div style="color:#47e89b;">• [' + peers[k].dev + '] — P2P КАНАЛ ОТКРЫТ</div>'; }).join('')
        : '<div style="color:#88a4bd;">Сейчас подключённых устройств нет</div>';
      bodyEl.innerHTML =
        '<div><b>P2P Хост:</b> ' + (ready ? '<span style="color:#47e89b;">В СЕТИ (ghostlogic-rada-architect-core-v1)</span>' : '<span style="color:#ff6b7a;">ОЖИДАНИЕ</span>') + '</div>' +
        '<div style="font-size:10px;color:#8ec5e8;margin:4px 0 8px 0;">Прямой WebRTC DataChannel без SSH-туннелей и прокси</div>' +
        '<div><b>Устройств онлайн:</b> <span style="color:#ffd68f;font-weight:700;">' + guests + '</span></div>' +
        '<div style="margin-top:4px;">' + listHtml + '</div>';
    }
  }
  pollP2P();
  setInterval(pollP2P, 1500);
})();
