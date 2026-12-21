(function(){
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  var isLocal = !isAndroid && (location.protocol === 'file:' || /^(127\.|localhost|192\.168\.|10\.)/i.test(location.hostname));
  if (isLocal) return; // Для локального EXE не делаем ничего — он сам хозяин

  var tunnelHost = '';
  var OrigFetch = window.fetch.bind(window);
  window.fetch = function(input, init){
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (tunnelHost && url.indexOf('127.0.0.1:8000') !== -1) {
      url = url.replace(/https?:\/\/127\.0\.0\.1:8000/g, 'https://' + tunnelHost);
      if (typeof input === 'string') input = url;
    }
    return OrigFetch(input, init);
  };

  var OrigWS = window.WebSocket;
  window.WebSocket = function(url, protocols){
    var u = String(url);
    if (u.indexOf('/ws') !== -1 && tunnelHost) {
      u = 'wss://' + tunnelHost + '/ws';
    }
    return protocols ? new OrigWS(u, protocols) : new OrigWS(u);
  };
  window.WebSocket.prototype = OrigWS.prototype;

  async function resolveAndReconnect(){
    try {
      var hr = await OrigFetch(['https:/','ghost-logic.ru','rada','host.json'].join('/') + '?t=' + Date.now(), { cache: 'no-store' });
      if (!hr.ok) return;
      var hd = await hr.json();
      if (!hd || !hd.host) return;
      var clean = hd.host.replace(/^https?:\/\//i,'').replace(/^wss?:\/\//i,'').replace(/\/+$/,'');
      if (clean && clean !== tunnelHost) {
        tunnelHost = clean;
        window.__RADA_TUNNEL_HOST__ = clean;
        // Проверяем живость туннеля и принудительно будим чат-соединение
        var chk = await OrigFetch('https://' + tunnelHost + '/health', { cache: 'no-store' });
        if (chk.ok) {
          var stDot = document.getElementById('status-dot');
          var stTxt = document.getElementById('status-text');
          if (stDot) stDot.style.background = '#47e89b';
          if (stTxt) stTxt.textContent = 'ЯДРО В СЕТИ';
          var cid = sessionStorage.getItem('rada_cid') || ('g_' + Math.random().toString(36).slice(2,8));
          sessionStorage.setItem('rada_cid', cid);
          var pingFn = function(){ OrigFetch('https://' + tunnelHost + '/client_ping', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({cid: cid, source: /Android/i.test(navigator.userAgent) ? 'ANDROID_APK' : 'WEB_BROWSER'}) }).catch(function(){}); };
          pingFn(); setInterval(pingFn, 5000);
          // Переподключаем штатный WebSocket чата, если в index.html есть функция connect()
          if (window.ws) { try { window.ws.onclose = null; window.ws.close(); } catch(e){} }
          if (typeof window.connectWS === 'function') window.connectWS();
        }
      }
    } catch(e){}
  }

  resolveAndReconnect();
  setInterval(resolveAndReconnect, 5000);
})();