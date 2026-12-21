(function(){
  var isLocal = (location.protocol === 'file:' || /^(127\.|localhost|192\.168\.|10\.)/i.test(location.hostname));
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
        // Проверяем живость туннеля и принудительно будим чат-соединение
        var chk = await OrigFetch('https://' + tunnelHost + '/health', { cache: 'no-store' });
        if (chk.ok) {
          var stDot = document.getElementById('status-dot');
          var stTxt = document.getElementById('status-text');
          if (stDot) stDot.style.background = '#47e89b';
          if (stTxt) stTxt.textContent = 'ЯДРО В СЕТИ';
          // Переподключаем штатный WebSocket чата, если в index.html есть функция connect()
          if (typeof window.connect === 'function') window.connect();
        }
      }
    } catch(e){}
  }

  resolveAndReconnect();
  setInterval(resolveAndReconnect, 5000);
})();