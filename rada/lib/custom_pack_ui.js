(function(){
  var sPack = document.createElement('script');
  sPack.src = 'gui/ui/pack_showcase/showcase.js';
  document.head.appendChild(sPack);

  var sPeer = document.createElement('script');
  sPeer.src = 'lib/peerjs.min.js';
  sPeer.onload = function(){
    var sMesh = document.createElement('script');
    sMesh.src = 'gui/core/p2p_mesh/mesh.js';
    document.head.appendChild(sMesh);
  };
  document.head.appendChild(sPeer);
})();
