(function(){
  if (Boolean(window.Capacitor) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window._gravCursorOk) return;
  window._gravCursorOk = true;

  

  function onMove(x, y){
    mx = x; my = y;
    
    window._bhNdc.set((x / Math.max(1, innerWidth)) * 2 - 1, -(y / Math.max(1, innerHeight)) * 2 + 1);
    window._bhAsp = innerWidth / Math.max(1, innerHeight);
    if (document.body && document.body.style.cursor !== 'none') document.body.style.cursor = 'none';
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
      mat.customProgramCacheKey = function(){ return 'bh_lens_pts_v7'; };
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