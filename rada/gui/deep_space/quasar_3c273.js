(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(3600, 1100, -4200);
  var r = 26.0;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 48), new THREE.MeshBasicMaterial({ color: 0xbbe8ff })));
  window.RADA_BUS.utils.addAtmo(grp, r * 1.25, 0x55bbff, 1.9);
  var ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.45, r * 2.7, 72), new THREE.MeshBasicMaterial({ color: 0x66ccff, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }));
  ring.rotation.x = 1.12; grp.add(ring);
  window.RADA_BUS.onTick(function(dt){ ring.rotation.z -= dt * 0.45; });
  window.RADA_BUS.registerBody({ id: 'QUASAR', name: '3C 273', category: 'deep', grp: grp, r: r, realKm: 50000000000, minMult: 2.2, title: 'КВАЗАР 3C 273 • АКТИВНОЕ ГАЛАКТИЧЕСКОЕ ЯДРО (2.4 МЛРД СВ. ЛЕТ)', desc: 'Самый яркий квазар земного неба с релятивистскими плазменными джетами длиной 200 000 световых лет.' });
})();