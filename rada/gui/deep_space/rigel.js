(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(-2400, -950, 3100);
  var r = 30.0;
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 48), new THREE.MeshBasicMaterial({ color: 0x99d2ff })));
  window.RADA_BUS.utils.addAtmo(grp, r * 1.3, 0x66b2ff, 1.8);
  window.RADA_BUS.onTick(function(dt){ grp.rotation.y += dt * 0.04; });
  window.RADA_BUS.registerBody({ id: 'RIGEL', name: 'РИГЕЛЬ', category: 'deep', grp: grp, r: r, realKm: 55000000, minMult: 2.2, title: 'РИГЕЛЬ • БЕТА ОРИОНА (860 СВ. ЛЕТ)', desc: 'Голубой сверхгигант спектрального класса B8, излучающий в 120 000 раз больше энергии, чем Солнце.' });
})();