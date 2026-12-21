(function(){
  if (!window.scene || !window.THREE) return;
  var cfg = [{tilt: 0.65, rad: 1.24, sp: 0.35}, {tilt: -0.65, rad: 1.24, sp: -0.35}];
  var list = cfg.map(function(c){
    var cnt = 6000, pos = new Float32Array(cnt*3), angs = new Float32Array(cnt), rads = new Float32Array(cnt), zs = new Float32Array(cnt);
    for (var i=0; i<cnt; i++){
      angs[i] = Math.random()*Math.PI*2;
      rads[i] = c.rad + (Math.random()-0.5)*0.055;
      zs[i] = (Math.random()-0.5)*0.03;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var m = new THREE.PointsMaterial({color:0xbdd8f8, size:0.022, transparent:true, opacity:0.78, blending:THREE.AdditiveBlending, depthWrite:false});
    var pts = new THREE.Points(g, m);
    pts.rotation.set(1.22, 0, c.tilt);
    pts.userData = {angs:angs, rads:rads, zs:zs, sp:c.sp, cnt:cnt};
    window.scene.add(pts);
    return pts;
  });
  window.updateRings = function(dt, sh, cur){
    list.forEach(function(pts){
      var u = pts.userData, arr = pts.geometry.attributes.position.array;
      for (var i=0; i<u.cnt; i++){
        u.angs[i] += dt * u.sp;
        arr[i*3] = Math.cos(u.angs[i]) * u.rads[i];
        arr[i*3+1] = Math.sin(u.angs[i]) * u.rads[i];
        arr[i*3+2] = u.zs[i];
      }
      pts.geometry.attributes.position.needsUpdate = true;
      var s = Math.max(0.25, sh);
      pts.scale.set(s, s, s);
      pts.material.color.setRGB(cur.col[0], cur.col[1], cur.col[2]);
      pts.material.opacity = 0.78 * (1 + cur.blast*0.35);
    });
  };
})();

