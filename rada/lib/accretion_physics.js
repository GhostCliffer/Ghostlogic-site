(function(){
  if (window._accretionOk) return; window._accretionOk = true;
  if (!window.scene) return;

  var count = 900;
  var geo = new THREE.BufferGeometry();
  var pos = new Float32Array(count * 3);
  var vel = new Float32Array(count * 3);
  var col = new Float32Array(count * 3);

  function respawn(i, far){
    var r = far ? (3.2 + Math.random() * 5.5) : (1.15 + Math.random() * 6.5);
    var th = Math.random() * Math.PI * 2;
    var ph = Math.acos(2 * Math.random() - 1);
    pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
    pos[i*3+1] = r * Math.sin(ph) * Math.sin(th) * 0.65;
    pos[i*3+2] = r * Math.cos(ph);
    vel[i*3] = vel[i*3+1] = vel[i*3+2] = 0;
  }
  for (var i = 0; i < count; i++) {
    respawn(i, false);
    col[i*3] = 0.65; col[i*3+1] = 0.88; col[i*3+2] = 1.0;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  var mat = new THREE.PointsMaterial({
    size: 0.032, vertexColors: true, transparent: true, opacity: 0.72,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  var pts = new THREE.Points(geo, mat);
  pts.userData.isStarWind = true;
  window.scene.add(pts);

  var stEl = document.getElementById('st-txt');
  var pullPower = 0.0, pt = performance.now();

  function tickAccretion(){
    var now = performance.now(), dt = Math.min(0.05, (now - pt) * 0.001); pt = now;
    var txt = stEl ? (stEl.textContent || '').toUpperCase() : '';
    var isThinking = txt.indexOf('ДУМАЕТ') !== -1 || txt.indexOf('ГЕНЕРАЦ') !== -1 || txt.indexOf('ОТВЕТ') !== -1 || txt.indexOf('ЗАГРУЗ') !== -1;
    var targetPull = isThinking ? 1.0 : 0.08;
    pullPower += (targetPull - pullPower) * Math.min(1, dt * 3.5);

    // Синхронизируем центр аккреции с текущим положением ядра в мире
    if (window.scene) {
      window.scene.children.forEach(function(ch){
        if (window.RADA_BUS && window.RADA_BUS.coreGroup) { pts.position.copy(window.RADA_BUS.coreGroup.position); } else if (false) {
          pts.position.copy(ch.position);
        }
      });
    }

    for (var i = 0; i < count; i++) {
      var x = pos[i*3], y = pos[i*3+1], z = pos[i*3+2];
      var r = Math.sqrt(x*x + y*y + z*z) + 0.0001;

      // Спиральное затягивание (воровство частиц из окружающего космоса в ядро)
      var pull = (0.35 + pullPower * 2.8) / (r * 0.75 + 0.4);
      var swirl = (0.45 + pullPower * 2.4) / (r * 0.6 + 0.5);

      var ax = (-x / r) * pull + (-z / r) * swirl;
      var ay = (-y / r) * pull * 1.35;
      var az = (-z / r) * pull + (x / r) * swirl;

      vel[i*3]   = vel[i*3] * 0.92 + ax * dt;
      vel[i*3+1] = vel[i*3+1] * 0.92 + ay * dt;
      vel[i*3+2] = vel[i*3+2] * 0.92 + az * dt;

      x += vel[i*3] * dt; y += vel[i*3+1] * dt; z += vel[i*3+2] * dt;
      pos[i*3] = x; pos[i*3+1] = y; pos[i*3+2] = z;

      // Нагрев частиц от ледяного голубого к золотому/багровому при падении на ядро
      var heat = Math.max(0, Math.min(1, (2.6 - r) / 1.7)) * (0.25 + pullPower * 0.75);
      col[i*3]   = 0.62 + heat * 0.38;
      col[i*3+1] = 0.88 - heat * 0.38;
      col[i*3+2] = 1.00 - heat * 0.68;

      if (r < 0.92 || r > 9.5) respawn(i, true);
    }

    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    mat.opacity = 0.42 + pullPower * 0.48;
    requestAnimationFrame(tickAccretion);
  }
  requestAnimationFrame(tickAccretion);
})();