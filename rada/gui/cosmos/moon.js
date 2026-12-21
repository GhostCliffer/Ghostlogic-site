(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(485, -18, -710);
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(1.96, 48, 48), new THREE.MeshBasicMaterial({ map: window.RADA_BUS.utils.loadTex('cosmos_assets/moon.jpg') })));
  window.RADA_BUS.onTick(function(dt){ grp.rotation.y += dt * 0.01; });
  window.RADA_BUS.registerBody({ id: 'moon', name: 'ЛУНА', category: 'solar', grp: grp, r: 1.96, realKm: 1737, minMult: 1.03 });
})();