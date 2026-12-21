(function(){
  if (window._localOllamaBridge) return; window._localOllamaBridge = true;
  var OrigWS = window.WebSocket;
  window.WebSocket = function(url, protocols){
    var u = String(url).indexOf('/ws') !== -1 ? ('ws://' + '127.0.0.1:8000/ws') : url;
    return protocols ? new OrigWS(u, protocols) : new OrigWS(u);
  };
  window.WebSocket.prototype = OrigWS.prototype;
})();