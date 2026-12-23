(function(){
  if (window._radaAntiDpiOk) return;
  window._radaAntiDpiOk = true;

  function schedulePulse(){
    var jitterMs = 4200 + Math.floor(Math.random() * 2800);
    setTimeout(function(){
      var list = window.__RADA_MESH_CLIENTS__ || [];
      var pad = 'x'.repeat(8 + Math.floor(Math.random() * 24));
      var payload = JSON.stringify({ t: 'hb', ts: Date.now(), p: pad });
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c && c.connected) {
          try { c.publish('ghostlogic/rada/arch/hb_v3', payload, { qos: 1 }); } catch(e){}
        }
      }
      schedulePulse();
    }, jitterMs);
  }
  schedulePulse();
})();
