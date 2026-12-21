(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(2900, -1300, 3400);
  var r = 28.0;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 48), new THREE.MeshBasicMaterial({ color: 0x08060c })));
  window.RADA_BUS.utils.addAtmo(grp, r * 1.15, 0xff7744, 2.1);
  var disk = new THREE.Mesh(new THREE.RingGeometry(r * 1.4, r * 2.9, 72), new THREE.MeshBasicMaterial({ color: 0xff7744, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }));
  disk.rotation.x = 1.25; grp.add(disk);
  window.RADA_BUS.onTick(function(dt){ disk.rotation.z += dt * 0.5; });
  window.RADA_BUS.registerBody({ id: 'ATTRACTOR', name: 'OJ 287', category: 'deep', grp: grp, r: r, realKm: 90000000000, minMult: 2.2, title: 'OJ 287 • ДВОЙНАЯ СВЕРХМАССИВНАЯ ЧЁРНАЯ ДЫРА (3.5 МЛРД СВ. ЛЕТ)', desc: 'Двойная система сверхмассивных чёрных дыр в созвездии Рака с периодом обращения 12 лет.' });
})();