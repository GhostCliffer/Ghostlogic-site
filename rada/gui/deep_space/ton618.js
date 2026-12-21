(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(-3200, 1400, -4500);
  var r = 35.0;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 48), new THREE.MeshBasicMaterial({ color: 0x050508 })));
  window.RADA_BUS.utils.addAtmo(grp, r * 1.12, 0xffaa44, 2.2);
  var disk = new THREE.Mesh(new THREE.RingGeometry(r * 1.4, r * 3.1, 72), new THREE.MeshBasicMaterial({ color: 0xffaa44, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }));
  disk.rotation.x = 1.18; grp.add(disk);
  window.RADA_BUS.onTick(function(dt){ disk.rotation.z += dt * 0.35; });
  window.RADA_BUS.registerBody({ id: 'TON618', name: 'TON 618', category: 'deep', grp: grp, r: r, realKm: 190000000000, minMult: 2.2, title: 'TON 618 • УЛЬТРАМАССИВНАЯ ЧЁРНАЯ ДЫРА (10.4 МЛРД СВ. ЛЕТ)', desc: 'Одна из самых массивных известных чёрных дыр во Вселенной (66 миллиардов масс Солнца).' });
})();