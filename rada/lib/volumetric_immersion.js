(function(){
  if (window._volImmersionOk) return; window._volImmersionOk = true;
  if (!window.scene || !window.camera) return;

  // 1. Ближнее 3D-поле мерных частиц (бесконечный wrap-around объём вокруг наблюдателя)
  var count = 2200;
  var BOX = 18.0;
  var geo = new THREE.BufferGeometry();
  var pos = new Float32Array(count * 3);
  var seed = new Float32Array(count * 3); // size, phase, tint

  for (var i = 0; i < count; i++) {
    pos[i*3]   = (Math.random() - 0.5) * BOX;
    pos[i*3+1] = (Math.random() - 0.5) * BOX;
    pos[i*3+2] = (Math.random() - 0.5) * BOX;
    seed[i*3]   = 0.35 + Math.pow(Math.random(), 2.2) * 1.65;
    seed[i*3+1] = Math.random() * 6.283;
    seed[i*3+2] = Math.random();
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  var dustMat = new THREE.ShaderMaterial({
    uniforms: {
      uT: { value: 0 },
      uOff: { value: new THREE.Vector3() },
      uBox: { value: BOX },
      uPR: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: [
      'attribute vec3 aSeed;',
      'uniform float uT, uBox, uPR;',
      'uniform vec3 uOff;',
      'varying float vAlpha, vTint, vBlur;',
      'void main(){',
      '  vec3 drift = vec3(sin(uT*0.25+aSeed.y)*0.35, cos(uT*0.2+aSeed.y*1.3)*0.35, uT*0.18*aSeed.x);',
      '  vec3 p = mod(position + uOff + drift + uBox*0.5, uBox) - uBox*0.5;',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
      '  gl_Position = projectionMatrix * mv;',
      '  float dist = max(0.25, -mv.z);',
      '  float nearFade = smoothstep(0.35, 1.8, dist);',
      '  float farFade = smoothstep(uBox*0.5, uBox*0.22, dist);',
      '  vBlur = smoothstep(2.6, 0.5, dist);',
      '  vAlpha = nearFade * farFade * (0.28 + 0.55 * aSeed.x);',
      '  vTint = aSeed.z;',
      '  gl_PointSize = ((10.0 + aSeed.x * 16.0 + vBlur * 18.0) * uPR) / dist;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'varying float vAlpha, vTint, vBlur;',
      'void main(){',
      '  float d = length(gl_PointCoord - vec2(0.5));',
      '  if (d > 0.5) discard;',
      '  float edge = mix(0.06, 0.42, vBlur);',
      '  float core = smoothstep(0.5, edge, d);',
      '  vec3 c = mix(vec3(0.62, 0.86, 1.0), vec3(1.0, 0.84, 0.58), smoothstep(0.65, 1.0, vTint));',
      '  gl_FragColor = vec4(c, core * vAlpha * mix(1.0, 0.45, vBlur));',
      '}'
    ].join('\n'),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
  });
  var dustPts = new THREE.Points(geo, dustMat);
  dustPts.frustumCulled = false; window.scene.add(dustPts);
  // 2. Объёмные полупрозрачные слои космической материи (туманные облака, сквозь которые ты проплываешь)
  var cloudGroup = new THREE.Group();
  window.scene.add(cloudGroup);
  var clouds = [];
  var cMatBase = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uOp: { value: 0.14 } },
    vertexShader: 'varying vec2 vUv; varying float vViewZ; void main(){ vUv=uv*2.0-1.0; vec4 mv=modelViewMatrix*vec4(position,1.0); vViewZ=-mv.z; gl_Position=projectionMatrix*mv; }',
    fragmentShader: [
      'varying vec2 vUv; varying float vViewZ; uniform float uT, uOp;',
      'float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }',
      'float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
      'float fbm(vec2 p){ float v=0.0,a=0.5; for(int i=0;i<3;i++){ v+=a*n(p); p*=2.03; a*=0.5; } return v; }',
      'void main(){',
      '  float r = length(vUv); if (r > 1.0) discard;',
      '  float camFade = smoothstep(0.6, 3.2, vViewZ) * smoothstep(24.0, 9.0, vViewZ);',
      '  if (camFade <= 0.005) discard;',
      '  float m = fbm(vUv * 2.4 + vec2(uT * 0.04, -uT * 0.03));',
      '  float m2 = fbm(vUv * 4.5 - vec2(uT * 0.06, uT * 0.05));',
      '  float dens = smoothstep(1.0, 0.12, r) * smoothstep(0.32, 0.78, m * 0.65 + m2 * 0.35);',
      '  vec3 c = mix(vec3(0.22, 0.56, 0.88), vec3(0.78, 0.45, 0.85), m2);',
      '  gl_FragColor = vec4(c, dens * camFade * uOp);',
      '}'
    ].join('\n'),
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
  });

  var C_BOX = 26.0;
  for (var j = 0; j < 5; j++) {
    var cm = cMatBase.clone();
    cm.uniforms.uT.value = j * 13.7;
    var plane = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 14.0), cm);
    var basePos = new THREE.Vector3((Math.random()-0.5)*C_BOX, (Math.random()-0.5)*C_BOX, (Math.random()-0.5)*C_BOX);
    plane.position.copy(basePos);
    plane.rotation.set((Math.random()-0.5)*0.6, (Math.random()-0.5)*0.6, Math.random()*6.28);
    cloudGroup.add(plane);
    clouds.push({ mesh: plane, base: basePos, mat: cm });
  }

  var prevT = performance.now(), curOff = new THREE.Vector3();
  function tickImmersion(){
    var now = performance.now(), dt = Math.min(0.05, (now - prevT) * 0.001); prevT = now;
    dustMat.uniforms.uT.value += dt;

    // Синхронизируем поток материи со сдвигом Вселенной (из deep_space_explorer.js) + мягкое фоновое плавание
    var worldShift = new THREE.Vector3(0, 0, 0);
    if (window.scene) {
      window.scene.children.forEach(function(ch){
        if (window.RADA_BUS && window.RADA_BUS.coreGroup) { worldShift.copy(window.RADA_BUS.coreGroup.position); } else if (false) {
          worldShift.copy(ch.position);
        }
      });
    }
    curOff.lerp(worldShift, Math.min(1, dt * 8.0));
    dustMat.uniforms.uOff.value.copy(curOff);

    // Бесконечное обтекание туманных пластов вокруг наблюдателя
    var halfC = C_BOX * 0.5;
    for (var k = 0; k < clouds.length; k++) {
      var cl = clouds[k];
      cl.mat.uniforms.uT.value += dt;
      var wx = ((((cl.base.x + curOff.x + halfC) % C_BOX) + C_BOX) % C_BOX) - halfC;
      var wy = ((((cl.base.y + curOff.y + halfC) % C_BOX) + C_BOX) % C_BOX) - halfC;
      var wz = ((((cl.base.z + curOff.z + halfC) % C_BOX) + C_BOX) % C_BOX) - halfC;
      cl.mesh.position.set(wx, wy, wz);
    }

    requestAnimationFrame(tickImmersion);
  }
  requestAnimationFrame(tickImmersion);
})();