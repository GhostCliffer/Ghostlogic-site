(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var coreGroup = new THREE.Group();
  var grouped = false;
  window.RADA_BUS.coreGroup = coreGroup;

  function bindCore(){
    if (grouped || !window.scene) return;
    var toMove = [];
    window.scene.children.forEach(function(ch){
      if (ch === coreGroup || ch === window.camera || (ch.userData && ch.userData.isGuiWorld)) return;
      if (ch.type === 'Points' && ch.geometry) {
        if (!ch.geometry.boundingSphere) ch.geometry.computeBoundingSphere();
        if (ch.geometry.boundingSphere && ch.geometry.boundingSphere.radius > 10.0) return;
      }
      toMove.push(ch);
    });
    if (toMove.length > 0) {
      window.scene.add(coreGroup);
      for (var i = 0; i < toMove.length; i++) coreGroup.add(toMove[i]);
      grouped = true;
    }
  }

  window.RADA_BUS.onTick(function(){ bindCore(); });
  window.RADA_BUS.registerBody({ id: 'core', name: 'ЯДРО', category: 'core', grp: coreGroup, r: 1.0, realKm: 1000, minMult: 1.38 });
})();