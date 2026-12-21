(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var grp = new THREE.Group(); grp.position.set(-1600, 80, -1950);
  var mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: window.RADA_BUS.utils.loadTex('cosmos_assets/sun.jpg') }, uT: { value: 0.0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv=uv; vN=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
    fragmentShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform sampler2D uMap; uniform float uT; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} void main(){ float g=n(vUv*65.0+vec2(uT*0.18,-uT*0.12))*0.5+n(vUv*140.0-uT*0.25)*0.5; vec3 tex=texture2D(uMap,vUv+(g-0.5)*0.012).rgb; float limb=pow(max(0.0,dot(vN,vV)),0.55); vec3 col=mix(vec3(0.95,0.28,0.04),vec3(1.0,0.92,0.65),limb)*(0.65+tex.r*0.75+g*0.35); gl_FragColor=vec4(col,1.0); }'
  });
  grp.add(new THREE.Mesh(new THREE.SphereGeometry(48.0, 64, 64), mat));
  window.RADA_BUS.utils.addAtmo(grp, 51.0, 0xff9429, 2.4);
  window.RADA_BUS.onTick(function(dt){ mat.uniforms.uT.value += dt; grp.rotation.y += dt * 0.015; });
  window.RADA_BUS.registerBody({ id: 'sun', name: 'СОЛНЦЕ', category: 'solar', grp: grp, r: 48.0, realKm: 696340, minMult: 1.48 });
})();