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

  var curImg = document.createElement('img');
curImg.style.cssText = 'display:none;width:100%;height:100%;pointer-events:none;';
var curTimer = null;
window.setRadaGuiCursor = function(mode, kind){
if (curTimer) { clearInterval(curTimer); curTimer = null; }
if (mode === 'custom' && kind) {
st.textContent = 'html, body, canvas, *, *::before, *::after, input, textarea, button, a, select { cursor: url("blank.cur") 0 0, none !important; }';
var dir = kind === 'quasar' ? 'assets/gui_cursor/quasar/' : 'assets/gui_cursor/blackhole/';
var nf = kind === 'quasar' ? 24 : 1;
var sz = kind === 'quasar' ? 112 : 64;
bhEl.style.background = 'none';
bhEl.style.boxShadow = 'none';
bhEl.style.width = sz + 'px';
bhEl.style.height = sz + 'px';
bhEl.style.marginLeft = (-sz/2) + 'px';
bhEl.style.marginTop = (-sz/2) + 'px';
curImg.onerror = function(){ curImg.style.display = 'none'; bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)'; bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)'; };
if (curImg.parentNode !== bhEl) bhEl.appendChild(curImg);
curImg.style.display = 'block';
var fi = 0;
function showFrame(){ curImg.src = dir + 'f' + ('0' + fi).slice(-2) + '.png'; }
showFrame();
if (nf > 1) curTimer = setInterval(function(){ fi = (fi + 1) % nf; showFrame(); }, 45);
try { localStorage.setItem('rada_gui_cur_kind', kind); } catch(e){}
} else {
curImg.style.display = 'none';
bhEl.style.width = '48px';
bhEl.style.height = '48px';
bhEl.style.marginLeft = '-24px';
bhEl.style.marginTop = '-24px';
bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)';
bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)';
st.textContent = 'html, body, canvas, *, *::before, *::after, input, textarea, button, a, select { cursor: url("blank.cur") 0 0, none !important; }';
try { localStorage.removeItem('rada_gui_cur_kind'); } catch(e){}
}
};
var savedKind = '';
try { savedKind = localStorage.getItem('rada_gui_cur_kind') || ''; } catch(e){}
window.setRadaGuiCursor(savedKind ? 'custom' : 'default', savedKind);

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