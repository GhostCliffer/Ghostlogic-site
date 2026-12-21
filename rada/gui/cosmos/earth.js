(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(420, -25, -680);
  var u = window.RADA_BUS.utils;
  var mat = new THREE.ShaderMaterial({
    uniforms: { uDay:{value:u.loadTex('cosmos_assets/earth_day.jpg')}, uNight:{value:u.loadTex('cosmos_assets/earth_lights.jpg')}, uCloud:{value:u.loadTex('cosmos_assets/earth_clouds.png')}, uSun:{value:new THREE.Vector3(-0.82,0.22,-0.52).normalize()}, uShift:{value:0.0} },
    vertexShader: 'varying vec2 vUv; varying vec3 vW, vV; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vW=normalize(mat3(modelMatrix)*normal); vec4 mv=viewMatrix*wp; vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vW, vV; uniform sampler2D uDay, uNight, uCloud; uniform vec3 uSun; uniform float uShift; void main(){ float ndl=dot(vW,uSun); float dayF=smoothstep(-0.12,0.22,ndl); vec3 dCol=texture2D(uDay,vUv).rgb*(0.14+max(0.0,ndl)*1.18); vec3 nCol=texture2D(uNight,vUv).rgb*vec3(1.5,1.12,0.65)*(1.0-smoothstep(-0.22,0.08,ndl)); float cl=texture2D(uCloud,vec2(fract(vUv.x+uShift),vUv.y)).r; vec3 base=mix(nCol,dCol,dayF); base=mix(base,vec3(0.95,0.97,1.0)*(0.12+max(0.0,ndl)*1.12),cl*0.68); float rim=pow(1.0-max(0.0,dot(normalize(normalMatrix*vW),vV)),3.2); base+=vec3(0.28,0.62,1.0)*rim*(0.2+dayF*0.85); gl_FragColor=vec4(base,1.0); }'
  });
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(7.2, 64, 64), mat));
  u.addAtmo(grp, 7.2, 0x5ab2ff, 3.6);
  window.RADA_BUS.onTick(function(dt){ grp.rotation.y += dt * 0.025; mat.uniforms.uShift.value += dt * 0.0018; });
  window.RADA_BUS.registerBody({ id: 'earth', name: 'ЗЕМЛЯ', category: 'solar', grp: grp, r: 7.2, realKm: 6371, minMult: 1.02 });
})();