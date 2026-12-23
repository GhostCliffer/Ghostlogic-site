(function(){
  var v = '?v=20261223_3';
  var sPack = document.createElement('script');
  sPack.src = 'gui/ui/pack_showcase/showcase.js' + v;
  document.head.appendChild(sPack);

  var sMqtt = document.createElement('script');
  sMqtt.src = 'lib/mqtt.min.js' + v;
  sMqtt.onload = function(){
    var sMesh = document.createElement('script');
    sMesh.src = 'gui/core/p2p_mesh/mesh.js' + v;
    document.head.appendChild(sMesh);
  };
  document.head.appendChild(sMqtt);
})();

