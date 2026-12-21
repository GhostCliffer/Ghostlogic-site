(function(){
  if (Boolean(window.Capacitor) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window._gravCursorOk) return;

  var st = document.createElement('style');
  st.textContent = 'html, body, canvas, *, *::before, *::after, input, textarea, button, a { cursor: none !important; }';
  document.head.appendChild(st);

  var ov = document.createElement('canvas');
  ov.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99999;';
  document.body.appendChild(ov);
  var ctx = ov.getContext('2d');
  function fitOv(){
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    ov.width = Math.round(innerWidth * dpr);
    ov.height = Math.round(innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fitOv();
  window.addEventListener('resize', fitOv);

  window._bhNdc = new THREE.Vector2(0, 0);
  window._bhAsp = innerWidth / Math.max(1, innerHeight);
  var mx = innerWidth * 0.5, my = innerHeight * 0.5, trail = [], pt = performance.now();

  function onMove(x, y){
    mx = x; my = y;
    window._bhNdc.set((x / Math.max(1, innerWidth)) * 2 - 1, -(y / Math.max(1, innerHeight)) * 2 + 1);
    window._bhAsp = innerWidth / Math.max(1, innerHeight);
    trail.push({ x: x, y: y, age: 0 });
    if (trail.length > 26) trail.shift();
  }
  window.addEventListener('mousemove', function(e){ onMove(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchmove', function(e){ if (e.touches && e.touches.length) onMove(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  var glslLens = [
    'vec2 _ndc = gl_Position.xy / max(0.0001, gl_Position.w);',
    'vec2 _d = vec2((_ndc.x - uBhNdc.x) * uBhAsp, _ndc.y - uBhNdc.y);',
    'float _r = length(_d);',
    'if (_r < 0.17 && _r > 0.00001) {',
    '  float _tr = 0.056 + pow(_r / 0.17, 1.55) * (0.17 - 0.056);',
    '  vec2 _newNdc = uBhNdc + vec2((_d.x * (_tr / _r)) / uBhAsp, _d.y * (_tr / _r));',
    '  gl_Position.xy = _newNdc * gl_Position.w;',
    '}'
  ].join('\n');

  function patchMat(mat){
    if (!mat || mat.userData._bhPatched) return;
    mat.userData._bhPatched = true;
    if (mat.isShaderMaterial && mat.vertexShader) {
      mat.uniforms = mat.uniforms || {};
      mat.uniforms.uBhNdc = { value: window._bhNdc };
      mat.uniforms.uBhAsp = { value: window._bhAsp };
      if (!mat.vertexShader.includes('uBhNdc')) {
        mat.vertexShader = 'uniform vec2 uBhNdc;\nuniform float uBhAsp;\n' + mat.vertexShader;
        mat.vertexShader = mat.vertexShader.replace(/gl_Position\s*=\s*([^;]+);/, 'gl_Position = $1;\n' + glslLens);
        mat.needsUpdate = true;
      }
    } else if (mat.isPointsMaterial) {
      mat.onBeforeCompile = function(sh){
        sh.uniforms.uBhNdc = { value: window._bhNdc };
        sh.uniforms.uBhAsp = { value: window._bhAsp };
        sh.vertexShader = 'uniform vec2 uBhNdc;\nuniform float uBhAsp;\n' + sh.vertexShader;
        sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + glslLens);
      };
      mat.customProgramCacheKey = function(){ return 'bh_lens_pts_v6'; };
      mat.needsUpdate = true;
    }
  }

  function scanMats(){
    if (!window.scene) return;
    window.scene.traverse(function(o){
      if (o.type === 'Points' && o.material) {
        patchMat(o.material);
        if (o.material.uniforms && o.material.uniforms.uBhAsp) o.material.uniforms.uBhAsp.value = window._bhAsp;
      }
    });
  }

  function renderGrav(){
    var now = performance.now(), dt = Math.min(0.05, (now - pt) * 0.001); pt = now;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    scanMats();

    for (var i = trail.length - 1; i >= 0; i--) {
      trail[i].age += dt * 2.6;
      if (trail[i].age >= 1.0) { trail.splice(i, 1); continue; }
      var k = 1.0 - trail[i].age;
      ctx.beginPath(); ctx.arc(trail[i].x, trail[i].y, 4.0 + k * 12.0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(130, 215, 255, ' + (k * 0.25) + ')'; ctx.lineWidth = 1.1; ctx.stroke();
    }

    var g = ctx.createRadialGradient(mx, my, 4, mx, my, 26);
    g.addColorStop(0.0, 'rgba(0,0,0,1)'); g.addColorStop(0.32, 'rgba(0,0,0,0.99)');
    g.addColorStop(0.42, 'rgba(255,225,165,0.95)'); g.addColorStop(0.62, 'rgba(115,205,255,0.4)'); g.addColorStop(1.0, 'rgba(115,205,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(mx, my, 8.2, 0, Math.PI * 2); ctx.fill();

    requestAnimationFrame(renderGrav);
  }
  requestAnimationFrame(renderGrav);
})();
