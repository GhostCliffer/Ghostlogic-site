(function(){
  if (window._coreWakeupOk) return; window._coreWakeupOk = true;

    var activeTunnelHost = '';
  var OrigWS = window.WebSocket;
  window.WebSocket = function(url, protocols){
    var targetUrl = url;
    if (activeTunnelHost && String(url).indexOf('/ws') !== -1) {
      targetUrl = 'wss://' + activeTunnelHost + '/ws';
    }
    return protocols ? new OrigWS(targetUrl, protocols) : new OrigWS(targetUrl);
  };
  window.WebSocket.prototype = OrigWS.prototype;
  var wasOnline = false;
  var dotEl = document.getElementById('dot');

  function triggerCoreAwakening(){
    // 1. Возвращаем HUD, если он был скрыт по H / Tab / СКРЫТЬ HUD
    var hudBtn = Array.from(document.querySelectorAll('#real-nav-hud button')).find(function(b){ return b.textContent.indexOf('HUD') !== -1; });
    if (hudBtn && hudBtn.textContent.indexOf('ПОКАЗАТЬ') !== -1) hudBtn.click();

    // 2. Мгновенный телепорт обратно к Ядру в (0, 0, CAMZ), где бы в галактике ни находился пользователь
    if (typeof window.flyToTarget === 'function') window.flyToTarget('core');
    window.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

    // 3. Запускаем агрессивную реакцию ядра и жезла (имитация цикл-вспышки без отправки текста в чат)
    var testBtn = document.getElementById('btn-test-agg');
    if (testBtn) testBtn.click();

    // 4. После проигрывания агрессии (~7.5 сек) выводим голографическое уведомление о восстановлении связи
    setTimeout(function(){
      var banner = document.createElement('div');
      banner.style.cssText = 'position:fixed;top:48px;left:50%;transform:translateX(-50%);z-index:99995;padding:10px 22px;border:1px solid rgba(71,232,155,0.75);background:linear-gradient(180deg,rgba(8,24,20,0.92),rgba(4,12,10,0.88));backdrop-filter:blur(8px);box-shadow:0 0 24px rgba(71,232,155,0.35);font-size:11px;font-weight:700;letter-spacing:2.6px;color:#8affc8;text-align:center;opacity:0;transition:opacity 0.5s ease;';
      banner.textContent = 'ХОСТ ВОССТАНОВЛЕН • СВЯЗЬ УСТАНОВЛЕНА • ЯДРО В СЕТИ';
      document.body.appendChild(banner);
      requestAnimationFrame(function(){ banner.style.opacity = '1'; });
      setTimeout(function(){ banner.style.opacity = '0'; setTimeout(function(){ banner.remove(); }, 600); }, 7000);
    }, 7600);
  }

  // Наблюдатель за реальным переходом статуса ядра: не в сети -> в сети (online)
  setInterval(function(){
    var isNowOnline = !!(dotEl && dotEl.classList.contains('online'));
    if (isNowOnline && !wasOnline) {
      wasOnline = true;
      triggerCoreAwakening();
    } else if (!isNowOnline && dotEl && !dotEl.classList.contains('busy') && !dotEl.classList.contains('answer')) {
      wasOnline = false;
    }
  }, 400);

  // Автоподхват актуального внешнего хоста из host.json (для любого браузера в мире без ручного ввода ссылки)
  setInterval(async function(){
    if (wasOnline) return;
    try {
      var r = await fetch(['https:/','ghost-logic.ru','rada','host.json?t='].join('/') + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      var d = await r.json();
      if (d && d.host) {
        var clean = d.host.replace(/^https?:\/\//i,'').replace(/^wss?:\/\//i,'').replace(/\/+$/,'');
        var cur = ''; try { cur = localStorage.getItem('rada_host') || ''; } catch(e){}
        activeTunnelHost = clean; if (clean && clean !== cur) {
          try { localStorage.setItem('rada_host', clean); } catch(e){}
        }
      }
    } catch(e){}
  }, 5000);
})();