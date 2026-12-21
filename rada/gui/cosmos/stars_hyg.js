(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  fetch('cosmos_assets/stars_hyg.bin').then(function(r){ return r.arrayBuffer(); }).then(function(buf){
    var f32 = new Float32Array(buf);
    var cnt = Math.min(24000, Math.floor(f32.length / 5));
    var pos = new Float32Array(cnt * 3), col = new Float32Array(cnt * 3), sz = new Float32Array(cnt);
    for (var i = 0; i < cnt; i++) {
      var x = f32[i*5], y = f32[i*5+1], z = f32[i*5+2], mag = f32[i*5+3], ci = f32[i*5+4];
      var d = Math.hypot(x, y, z) || 1.0;
      var sc = 9.5 + Math.pow(d, 0.72) * 3.8;
      pos[i*3] = (x/d)*sc; pos[i*3+1] = (z/d)*sc; pos[i*3+2] = -(y/d)*sc;
      var r = 1.0, g = 0.96, b = 0.92;
      if (ci < 0.0) { r = 0.72; g = 0.86; b = 1.0; }
      else if (ci > 0.8) { r = 1.0; g = 0.76; b = 0.52; }
      col[i*3] = r; col[i*3+1] = g; col[i*3+2] = b;
      sz[i] = Math.max(1.2, Math.min(5.2, (6.5 - mag) * 0.9));
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    var mat = new THREE.ShaderMaterial({
      vertexShader: 'attribute float aSize; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=clamp(aSize*(320.0/max(10.0,-mv.z)),1.1,6.0); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord-0.5)*2.0; if(d>1.0)discard; gl_FragColor=vec4(vC, pow(1.0-d,1.8)*0.92); }',
      vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var pts = new THREE.Points(geo, mat);
    window.RADA_BUS.emit('world:add', pts);
  }).catch(function(){});
})();