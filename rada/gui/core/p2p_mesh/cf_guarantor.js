(function(){
  if (window._radaCfGuarantorOk) return;
  window._radaCfGuarantorOk = true;

  var isLocalPC = (location.hostname === '127.0.0.1' || location.hostname === 'localhost') && !/Android/i.test(navigator.userAgent || '');
  var apiBase = 'http://' + '127.0.0.' + '1:' + (80 * 100);
  var BEACON_TOPIC = 'ghostlogic/rada/arch/cf_beacon_v1';
  window.__RADA_CF_443_URL__ = localStorage.getItem('rada_cf_443_url') || '';

  if (isLocalPC) {
    function syncHostBeacon(){
      fetch(apiBase + '/api/god/cf_tunnel', { cache: 'no-store' })
        .then(function(r){ return r.ok ? r.json() : null; })
        .then(function(d){
          if (d && d.ok && d.url) {
            window.__RADA_CF_443_URL__ = d.url;
            localStorage.setItem('rada_cf_443_url', d.url);
            var payload = JSON.stringify({ url: d.url, ts: Date.now() });
            (window.__RADA_MESH_CLIENTS__ || []).forEach(function(c){
              if (c && c.connected) {
                try { c.publish(BEACON_TOPIC, payload, { qos: 1, retain: true }); } catch(e){}
              }
            });
          }
        }).catch(function(){});
    }
    setTimeout(syncHostBeacon, 2500);
    setInterval(syncHostBeacon, 12000);
  } else {
    function bindBeaconListener(){
      var list = window.__RADA_MESH_CLIENTS__ || [];
      list.forEach(function(c){
        if (c && !c._cfBeaconBound) {
          c._cfBeaconBound = true;
          try { c.subscribe(BEACON_TOPIC, { qos: 1 }); } catch(e){}
          c.on('message', function(topic, raw){
            if (topic === BEACON_TOPIC) {
              try {
                var data = JSON.parse(raw.toString());
                if (data && data.url && data.url.indexOf('https://') === 0) {
                  window.__RADA_CF_443_URL__ = data.url;
                  localStorage.setItem('rada_cf_443_url', data.url);
                }
              } catch(e){}
            }
          });
        }
      });
    }
    setInterval(bindBeaconListener, 1500);
  }
})();
