(function(){
  if (window._deepSpaceClean) return;
  window._deepSpaceClean = true;
  window._infiniteSpaceActive = true;
  window._savedCore = [];
  window._savedCamKids = [];

  var spaceGroup = new THREE.Group();
  if (window.scene) window.scene.add(spaceGroup);

  var baseZ = (typeof CAMZ !== 'undefined') ? CAMZ : 3.83;
  var camTarget = new THREE.Vector3(0, 0, baseZ);
  var camCurrent = new THREE.Vector3(0, 0, baseZ);
  var isDragging = false, lastMX = 0, lastMY = 0, coreVisible = true;

  var topLeft = document.getElementById('top-left');
  var navHud = document.createElement('div');
  navHud.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-left:10px;padding:4px 10px;border:1px solid rgba(255,212,121,0.4);background:rgba(10,16,28,0.85);font-size:10px;letter-spacing:1.5px;color:#ffe4a8;';
  var sectorLbl = document.createElement('span');
  sectorLbl.textContent = 'СЕКТОР [0:0:0]';
  var homeBtn = document.createElement('button');
  homeBtn.textContent = 'СКРЫТЬ ЯДРО';
  homeBtn.style.cssText = 'pointer-events:auto;position:relative;z-index:20;background:rgba(255,212,121,0.2);border:1px solid rgba(255,212,121,0.55);color:#fff;font-family:inherit;font-size:9px;padding:2px 7px;cursor:pointer;';
  navHud.appendChild(sectorLbl); navHud.appendChild(homeBtn);
  if (topLeft) topLeft.appendChild(navHud);

  var scanHud = document.createElement('div');
  scanHud.style.cssText = 'position:fixed;bottom:14vh;left:50%;transform:translateX(-50%);pointer-events:none;z-index:12;padding:8px 18px;border:1px solid rgba(145,205,255,0.45);background:rgba(6,12,24,0.88);text-align:center;opacity:0;transition:opacity 0.35s;';
  var scanTitle = document.createElement('div');
  scanTitle.style.cssText = 'font-size:12px;font-weight:700;letter-spacing:2.5px;color:#eef7ff;';
  var scanSub = document.createElement('div');
  scanSub.style.cssText = 'font-size:10px;letter-spacing:1.5px;color:#8cc4f5;margin-top:3px;';
  scanHud.appendChild(scanTitle); scanHud.appendChild(scanSub);
  document.body.appendChild(scanHud);

  function setCoreVisibility(vis){
    if (!vis && window._savedCore.length === 0 && window.scene) {
      window.scene.children.forEach(function(ch){
        if (ch === spaceGroup || ch === window.camera) return;
        if (ch.type === 'Points' && ch.geometry && ch.geometry.attributes && ch.geometry.attributes.position && ch.geometry.attributes.position.count >= 7000) return;
        window._savedCore.push(ch);
      });
      if (window.camera) window.camera.children.forEach(function(k){ window._savedCamKids.push(k); });
    }
    coreVisible = vis;
    homeBtn.textContent = coreVisible ? 'СКРЫТЬ ЯДРО' : 'ПОКАЗАТЬ ЯДРО';
    homeBtn.style.background = coreVisible ? 'rgba(255,212,121,0.18)' : 'rgba(110,243,255,0.28)';
    homeBtn.style.borderColor = coreVisible ? 'rgba(255,212,121,0.55)' : 'rgba(110,243,255,0.75)';
    for (var i = 0; i < window._savedCore.length; i++) window._savedCore[i].visible = coreVisible;
    for (var j = 0; j < window._savedCamKids.length; j++) window._savedCamKids[j].visible = coreVisible;
  }
  homeBtn.onclick = function(e){ if (e) e.stopPropagation(); setCoreVisibility(!coreVisible); };

  function returnHome(){
    var bz = (typeof getCamZ === 'function') ? getCamZ() : ((typeof CAMZ !== 'undefined') ? CAMZ : 3.83);
    camTarget.set(0, 0, bz);
    if (!coreVisible) setCoreVisibility(true);
  }

  window.addEventListener('wheel', function(e){
    if (window._isWarping) return;
    var dir = (e.deltaY < 0) ? -1 : 1;
    var step = Math.max(0.55, Math.min(9.0, Math.abs(camTarget.z) * 0.16 + 0.65));
    camTarget.z += dir * step;
  }, { passive: true });

  window.addEventListener('mousedown', function(e){
    if (e.button === 0 && !window._isWarping && e.target && e.target.tagName === 'CANVAS') {
      isDragging = true; lastMX = e.clientX; lastMY = e.clientY;
    }
  });
  window.addEventListener('mousemove', function(e){
    if (!isDragging || window._isWarping) return;
    var panScale = 0.0085 * Math.max(0.85, Math.min(7.5, Math.abs(camCurrent.z) * 0.22 + 0.85));
    camTarget.x -= (e.clientX - lastMX) * panScale;
    camTarget.y += (e.clientY - lastMY) * panScale;
    lastMX = e.clientX; lastMY = e.clientY;
  });
  window.addEventListener('mouseup', function(){ isDragging = false; });

  window.addEventListener('touchstart', function(e){
    if (!window._isWarping && e.touches && e.touches.length === 1 && e.target && e.target.tagName === 'CANVAS') {
      isDragging = true; lastMX = e.touches[0].clientX; lastMY = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchmove', function(e){
    if (isDragging && !window._isWarping && e.touches && e.touches.length === 1) {
      camTarget.x -= (e.touches[0].clientX - lastMX) * 0.014;
      camTarget.y += (e.touches[0].clientY - lastMY) * 0.014;
      lastMX = e.touches[0].clientX; lastMY = e.touches[0].clientY;
    }
  }, { passive: true });
  window.addEventListener('touchend', function(){ isDragging = false; }, { passive: true });
  window.addEventListener('dblclick', function(e){ if (e.target && e.target.tagName === 'CANVAS' && !window._isWarping) returnHome(); });

  function hash3(x, y, z){ var n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123; return n - Math.floor(n); }      Object.keys(chunks).forEach(function(k){ if (!need[k]) { spaceGroup.remove(chunks[k].group); chunks[k].disp.forEach(function(d){ if(d&&d.dispose) d.dispose(); }); delete chunks[k]; } });
    }
    var near = null, minD = 18.0;
    Object.keys(chunks).forEach(function(k){
      chunks[k].objects.forEach(function(o){
        o.uniforms.uT.value += dt;
        var d = camCurrent.distanceTo(o.pos);
        if (d < minD) { minD = d; near = o; }
      });
    });
    if (near && !window._isWarping) { scanTitle.textContent = near.name; scanSub.textContent = near.sub + ' • ДИСТ. ' + (Math.round(minD*10)/10) + ' Пк'; scanHud.style.opacity = '1'; }
    else scanHud.style.opacity = '0';
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();