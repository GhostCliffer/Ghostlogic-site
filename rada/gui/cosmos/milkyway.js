(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var n = 12000, pos = new Float32Array(n*3), col = new Float32Array(n*3);
  for (var i = 0; i < n; i++) {
    var rad = Math.pow(Math.random(), 0.7) * 5800;
    var arm = (i % 4) * (Math.PI * 0.5) + rad * 0.0014 + (Math.random() - 0.5) * 0.55;
    pos[i*3] = Math.cos(arm) * rad;
    pos[i*3+1] = (Math.random() - 0.5) * (260 * Math.exp(-rad / 2400) + 40);
    pos[i*3+2] = Math.sin(arm) * rad - 1800;
    var coreMix = Math.exp(-rad / 1500);
    col[i*3] = 0.72 + coreMix * 0.28; col[i*3+1] = 0.82 + coreMix * 0.14; col[i*3+2] = 1.0 - coreMix * 0.25;
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  var pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 8.5, vertexColors: true, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }));
  var grp = new THREE.Group(); grp.add(pts); grp.position.set(0, 0, -1800);
  window.RADA_BUS.emit('world:add', pts);
  window.RADA_BUS.registerBody({ id: 'galaxy', name: 'МЛЕЧНЫЙ ПУТЬ', category: 'galaxy', grp: grp, r: 950.0, realKm: 5e17, minMult: 2.8 });
})();