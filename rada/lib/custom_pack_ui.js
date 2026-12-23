(function(){
  var v = '?v=20261223_19';
  var sPack = document.createElement('script');
  sPack.src = 'gui/ui/pack_showcase/showcase.js' + v;
  document.head.appendChild(sPack);

  var sMqtt = document.createElement('script');
  sMqtt.src = 'lib/mqtt.min.js' + v;
  sMqtt.onload = function(){
    var sMesh = document.createElement('script');
    sMesh.src = 'gui/core/p2p_mesh/mesh.js' + v;
    sMesh.onload = function(){
      ['gui/core/p2p_mesh/anti_dpi_pulse.js', 'gui/core/p2p_mesh/cf_guarantor.js'].forEach(function(u){
        var sc = document.createElement('script');
        sc.src = u + v;
        document.head.appendChild(sc);
      });
    };
    document.head.appendChild(sMesh);
  };
  document.head.appendChild(sMqtt);
})();
