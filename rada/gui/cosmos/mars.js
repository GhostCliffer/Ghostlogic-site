(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(-540, 35, -820);
  var u = window.RADA_BUS.utils;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(3.85, 48, 48), new THREE.MeshBasicMaterial({ map: u.loadTex('cosmos_assets/mars.jpg') })));
  u.addAtmo(grp, 3.85, 0xe87b4a, 4.2);
  window.RADA_BUS.onTick(function(dt){ grp.rotation.y += dt * 0.022; });
  window.RADA_BUS.registerBody({ id: 'mars', name: 'МАРС', category: 'solar', grp: grp, r: 3.85, realKm: 3389, minMult: 1.02 });
})();