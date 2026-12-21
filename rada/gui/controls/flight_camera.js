(function(){
  if (!window.RADA_BUS || !window.THREE) return;
  var worldGrp = new THREE.Group();
  worldGrp.userData.isGuiWorld = true;
  window.RADA_BUS.worldGrp = worldGrp;

  window.RADA_BUS.on('bodies:updated', function(list){
    if (window.scene && !worldGrp.parent) window.scene.add(worldGrp);
    for (var i = 0; i < list.length; i++) {
      if (list[i].grp && list[i].id !== 'core' && !list[i].grp.parent) worldGrp.add(list[i].grp);
    }
  });
  window.RADA_BUS.on('world:add', function(obj){
    if (window.scene && !worldGrp.parent) window.scene.add(worldGrp);
    if (obj && !obj.parent) worldGrp.add(obj);
  });

  var bz = 4.5, camC = new THREE.Vector3(0, 0, bz), camT = new THREE.Vector3(0, 0, bz);
  var lookYaw = 0, lookPitch = 0, curYaw = 0, curPitch = 0, keys = {};

  function enforceBarriers(pos){
    var wCam = new THREE.Vector3(pos.x, pos.y, pos.z - bz);
    var list = window.RADA_BUS.bodies || [];
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (!b.grp || b.id === 'galaxy') continue;
      var minR = b.r * (b.minMult || 1.05);
      var dist = wCam.distanceTo(b.grp.position);
      if (dist < minR) {
        var dir = wCam.clone().sub(b.grp.position);
        if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
        dir.normalize();
        wCam.copy(b.grp.position).addScaledVector(dir, minR);
        pos.set(wCam.x, wCam.y, wCam.z + bz);
      }
    }
  }

  window.addEventListener('keydown', function(e){
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    keys[e.code] = true;
    if (['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ','Space'].indexOf(e.code) !== -1) e.stopImmediatePropagation();
  }, true);
  window.addEventListener('keyup', function(e){ keys[e.code] = false; }, true);
  window.addEventListener('keypress', function(e){
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && ['KeyW','KeyA','KeyS','KeyD','KeyE','KeyQ'].indexOf(e.code) !== -1) {
      e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);

  window.addEventListener('wheel', function(e){
    e.preventDefault(); e.stopImmediatePropagation();
    var dir = (e.deltaY < 0) ? 1 : -1;
    var fwd = new THREE.Vector3(-Math.sin(curYaw), 0, -Math.cos(curYaw));
    camT.addScaledVector(fwd, 0.35 * dir);
    enforceBarriers(camT);
  }, { capture: true, passive: false });

  window.addEventListener('dblclick', function(e){
    if (e.target && e.target.tagName === 'CANVAS') window.RADA_BUS.emit('nav:fly', 'core');
  });

  window.RADA_BUS.on('nav:fly', function(id){
    var b = window.RADA_BUS.getBody(id);
    if (!b || !b.grp) return;
    lookYaw = 0; lookPitch = 0;
    if (id === 'core') { camT.set(0, 0, bz); return; }
    var stopD = b.r * (b.minMult ? b.minMult + 0.55 : 2.1);
    camT.set(b.grp.position.x, b.grp.position.y, b.grp.position.z + stopD + bz);
    if (b.title) window.RADA_BUS.emit('hud:lore', { title: b.title, desc: b.desc });
  });

  var prevT = performance.now();
  function loop(now){
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, (now - prevT) * 0.001); prevT = now;
    if (window.scene && !worldGrp.parent) window.scene.add(worldGrp);

    var turn = (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) - (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0);
    if (turn !== 0) lookYaw += turn * 0.65 * dt;

    var move = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    var lift = (keys['KeyE'] || keys['Space'] ? 1 : 0) - (keys['KeyQ'] || keys['ControlLeft'] ? 1 : 0);
    var boost = (keys['ShiftLeft'] || keys['ShiftRight']) ? 2.6 : 1.0;
    if (move !== 0 || lift !== 0) {
      var spd = 1.65 * boost * dt;
      var fwd = new THREE.Vector3(-Math.sin(curYaw), 0, -Math.cos(curYaw));
      camT.addScaledVector(fwd, move * spd);
      camT.y += lift * spd;
      enforceBarriers(camT);
    }

    curYaw += (lookYaw - curYaw) * Math.min(1, dt * 8);
    curPitch += (lookPitch - curPitch) * Math.min(1, dt * 8);
    camC.lerp(camT, Math.min(1, dt * 4.2));

    if (window.camera) {
      window.camera.position.set(0, 0, bz);
      window.camera.rotation.order = 'YXZ';
      window.camera.rotation.set(curPitch, curYaw, 0);
    }
    worldGrp.position.set(-camC.x, -camC.y, -(camC.z - bz));
    if (window.RADA_BUS.coreGroup) window.RADA_BUS.coreGroup.position.set(-camC.x, -camC.y, -(camC.z - bz));
    window.RADA_BUS.runTicks(dt, now);
  }
  requestAnimationFrame(loop);
})();