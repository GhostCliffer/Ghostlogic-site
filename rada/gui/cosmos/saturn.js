(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(1120, 95, -1550);
  var u = window.RADA_BUS.utils;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(16.5, 48, 48), new THREE.MeshBasicMaterial({ map: u.loadTex('cosmos_assets/saturn.jpg') })));
  var rg = new THREE.RingGeometry(19.5, 38.0, 96);
  var pos = rg.attributes.position, uv = rg.attributes.uv;
  for (var i = 0; i < pos.count; i++) { var r = Math.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - 19.5) / 18.5, 0.5); }
  var rm = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: u.loadTex('cosmos_assets/saturn_ring.png'), side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
  rm.rotation.x = 1.18; rm.rotation.y = 0.25; grp.add(rm);
  u.addAtmo(grp, 16.5, 0xf3d49b, 4.0);
  window.RADA_BUS.onTick(function(dt){ grp.rotation.y += dt * 0.018; });
  window.RADA_BUS.registerBody({ id: 'saturn', name: 'САТУРН', category: 'solar', grp: grp, r: 16.5, realKm: 58232, minMult: 1.04 });
})();