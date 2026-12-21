(function(){
  if (window._radaUpdaterOk) return; window._radaUpdaterOk = true;
  window.RADA_CLIENT_VERSION = '2.5.0';

  function verToNum(v){
    var p = String(v || '0').replace(/[^0-9.]/g, '').split('.');
    return (parseInt(p[0]||0,10)*10000) + (parseInt(p[1]||0,10)*100) + parseInt(p[2]||0,10);
  }

  function showUpdateBanner(remoteVer, notes, apkUrl, winUrl){
    if (document.getElementById('rada-ota-banner')) return;
    var isAndroid = /Android/i.test(navigator.userAgent) || !!(window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'android');
    var isMobile = isAndroid || /iPhone|iPad|Mobile/i.test(navigator.userAgent);
    // В обычном браузере страница сама обновляется с хостинга, баннер нужен для установленных APK и EXE
    var isNativeApp = isAndroid || location.protocol === 'file:' || navigator.userAgent.indexOf('Electron') !== -1;
    if (!isNativeApp) return;

    var bar = document.createElement('div');
    bar.id = 'rada-ota-banner';
    bar.style.cssText = 'position:fixed;bottom:18px;right:18px;z-index:99990;display:flex;align-items:center;gap:10px;padding:8px 14px;border:1px solid rgba(110,243,255,0.65);background:linear-gradient(180deg,rgba(10,22,42,0.95),rgba(5,11,22,0.92));backdrop-filter:blur(8px);box-shadow:0 0 22px rgba(110,243,255,0.25);font-size:10px;letter-spacing:1.2px;color:#e6f6ff;';

    var txt = document.createElement('div');
    txt.innerHTML = '<div style="font-weight:700;color:#6ef3ff;">ОБНОВЛЕНИЕ РАДА v' + remoteVer + '</div><div style="font-size:9px;color:#9bc4eb;margin-top:2px;">' + (notes || 'Новая версия ядра и космоса') + '</div>';

    var btn = document.createElement('a');
    btn.textContent = isMobile ? 'СКАЧАТЬ APK' : 'ОБНОВИТЬ ПК';
    btn.href = isMobile ? (apkUrl || ['https:/','ghost-logic.ru','rada','RADA.apk'].join('/')) : (winUrl || ['https:/','ghost-logic.ru','rada'].join('/'));
    btn.target = '_blank';
    btn.style.cssText = 'pointer-events:auto;padding:5px 10px;background:rgba(110,243,255,0.24);border:1px solid #6ef3ff;color:#fff;text-decoration:none;font-weight:700;font-size:9px;cursor:pointer;white-space:nowrap;';

    var close = document.createElement('button');
    close.textContent = '✕';
    close.style.cssText = 'pointer-events:auto;background:transparent;border:none;color:#8ab4dc;font-size:11px;cursor:pointer;padding:2px 4px;';
    close.onclick = function(){ bar.remove(); };

    bar.appendChild(txt); bar.appendChild(btn); bar.appendChild(close);
    document.body.appendChild(bar);
  }

  async function checkUpdates(){
    try {
      var r = await fetch(['https:/','ghost-logic.ru','rada','version.json?t='].join('/') + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      var data = await r.json();
      if (data && data.version && verToNum(data.version) > verToNum(window.RADA_CLIENT_VERSION)) {
        showUpdateBanner(data.version, data.notes, data.apk_url, data.win_url);
      }
    } catch(e){}
  }

  setTimeout(checkUpdates, 3500);
  setInterval(checkUpdates, 900000);
})();