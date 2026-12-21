(function(){
  if (Boolean(window.Capacitor) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window._gravCursorOk) return;
  window._gravCursorOk = true;

  var st = document.createElement('style');
  st.id = 'rada-gui-cur-style';
  document.head.appendChild(st);

  var bhEl = document.createElement('div');
  bhEl.id = 'rada-bh-cursor';
  bhEl.style.cssText = 'position:fixed;top:0;left:0;width:48px;height:48px;margin-left:-24px;margin-top:-24px;border-radius:50%;pointer-events:none;z-index:999999;will-change:transform;background:radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%);box-shadow:0 0 12px rgba(115,205,255,0.25);';
  document.body.appendChild(bhEl);

  window.setRadaGuiCursor = function(mode, customKind){
    if (mode === 'custom' && customKind) {
      bhEl.style.display = 'block';
      if (customKind === 'quasar') { bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 16%, rgba(255,200,100,0.95) 26%, rgba(255,160,60,0.7) 40%, rgba(255,100,40,0.3) 56%, rgba(115,205,255,0) 78%)'; bhEl.style.boxShadow = '0 0 18px rgba(255,160,60,0.5)'; } else { bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)'; bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)'; }
bhEl.style.display = 'block';
      try { localStorage.setItem('rada_gui_cur_mode', 'custom'); localStorage.setItem('rada_gui_cur_kind', customKind); } catch(e){}
    } else {
      bhEl.style.display = 'block';
      st.textContent = 'html, body, canvas, *, *::before, *::after { cursor: none !important; }';
      try { localStorage.removeItem('rada_gui_cur_mode'); localStorage.removeItem('rada_gui_cur_kind'); } catch(e){}
    }
  };

  var savedMode = '', savedUrl = '';
  try { savedMode = localStorage.getItem('rada_gui_cur_mode') || ''; savedUrl = localStorage.getItem('rada_gui_cur_kind') || ''; } catch(e){}
  window.setRadaGuiCursor(savedMode, savedUrl);

  window._bhNdc = new THREE.Vector2(0, 0);
  window._bhAsp = innerWidth / Math.max(1, innerHeight);
  bhEl.style.transform = 'translate3d(' + (innerWidth * 0.5) + 'px,' + (innerHeight * 0.5) + 'px,0)';

  function onMove(x, y){
    if (bhEl.style.display !== 'none') bhEl.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (window._bhNdc) window._bhNdc.set((x / Math.max(1, innerWidth)) * 2 - 1, -(y / Math.max(1, innerHeight)) * 2 + 1);
    window._bhAsp = innerWidth / Math.max(1, innerHeight);
  }
  window.addEventListener('pointermove', function(e){ onMove(e.clientX, e.clientY); }, { passive: true, capture: true });
  window.addEventListener('mousemove', function(e){ onMove(e.clientX, e.clientY); }, { passive: true, capture: true });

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
      mat.customProgramCacheKey = function(){ return 'bh_lens_pts_v9'; };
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
  scanMats();
  setInterval(scanMats, 1500);
})();