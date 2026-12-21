(function(){
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  var isLocal = !isAndroid && (location.protocol === 'file:' || /^(127\.|localhost|192\.168\.|10\.)/i.test(location.hostname));
  if (isLocal) return;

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
      var srcTag = isAndroid ? 'ANDROID_APK' : 'WEB_BROWSER';
      u = 'wss://' + tunnelHost + '/ws?src=' + srcTag;
    }
    return protocols ? new OrigWS(u, protocols) : new OrigWS(u);
  };
  window.WebSocket.prototype = OrigWS.prototype;

  var cid = sessionStorage.getItem('rada_cid') || ('g_' + Math.random().toString(36).slice(2,8));
  sessionStorage.setItem('rada_cid', cid);

  function sendGuestPing(host){
    var srcTag = isAndroid ? 'ANDROID_APK' : 'WEB_BROWSER';
    OrigFetch('https://' + host + '/client_ping', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', 'Bypass-Tunnel-Reminder': 'true'},
      body: JSON.stringify({cid: cid, source: srcTag})
    }).catch(function(){});
  }

  async function fetchLiveHost(){
    var urls = [
      'https://githubusercontent.com' + Date.now(),
      'https://ghost-logic.ru' + Date.now()
    ];
    for (var i = 0; i < urls.length; i++) {
      try {
        var r = await OrigFetch(urls[i], { cache: 'no-store' });
        if (r.ok) {
          var d = await r.json();
          if (d && d.host) return d.host.replace(/^https?:\/\//i,'').replace(/^wss?:\/\//i,'').replace(/\/+$/,'');
        }
      } catch(e){}
    }
    return '';
  }

  async function resolveAndReconnect(){
    try {
      var clean = await fetchLiveHost();
      if (!clean) return;
      var chk = await OrigFetch('https://' + clean + '/health', { cache: 'no-store', headers: {'Bypass-Tunnel-Reminder': 'true'} });
      if (chk.ok) {
        tunnelHost = clean;
        window.__RADA_TUNNEL_HOST__ = clean;
        var stDot = document.getElementById('status-dot');
        var stTxt = document.getElementById('status-text');
        if (stDot) stDot.style.background = '#47e89b';
        if (stTxt && stTxt.textContent.toLowerCase().indexOf('не в сети') !== -1) stTxt.textContent = 'ОЖИДАНИЕ';
        sendGuestPing(clean);
        if (!window.ws || window.ws.readyState !== 1) {
          if (window.ws) { try { window.ws.onclose = null; window.ws.close(); } catch(e){} }
          if (typeof window.connectWS === 'function') window.connectWS();
        }
      }
    } catch(e){}
  }

  resolveAndReconnect();
  setInterval(resolveAndReconnect, 4000);
})();