(function(){
  if (Boolean(window.Capacitor) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window._radaCurRendererOk) return;
  window._radaCurRendererOk = true;
  var st = document.getElementById('rada-gui-cur-style') || document.createElement('style');
  st.id = 'rada-gui-cur-style';
  st.textContent = 'html, body, canvas, *, *::before, *::after, input, textarea, button, a, select { cursor: url("blank.cur") 0 0, none !important; }';
  if (!st.parentNode) document.head.appendChild(st);
  var bhEl = document.getElementById('rada-bh-cursor') || document.createElement('div');
  bhEl.id = 'rada-bh-cursor';
  bhEl.style.cssText = 'position:fixed;top:0;left:0;width:48px;height:48px;margin-left:-24px;margin-top:-24px;pointer-events:none;z-index:999999;will-change:transform;display:block;';
  if (!bhEl.parentNode) document.body.appendChild(bhEl);
  var curImg = document.createElement('img');
  curImg.style.cssText = 'display:none;width:100%;height:100%;object-fit:contain;pointer-events:none;';
  bhEl.appendChild(curImg);
  var curTimer = null;
  function setBoxSize(px){
    var h = Math.round(px * 0.5);
    bhEl.style.width = px + 'px';
    bhEl.style.height = px + 'px';
    bhEl.style.marginLeft = (-h) + 'px';
    bhEl.style.marginTop = (-h) + 'px';
  }
  function setDefaultGradient(){
    if (curTimer) { clearInterval(curTimer); curTimer = null; }
    curImg.style.display = 'none';
    setBoxSize(48);
    bhEl.style.borderRadius = '50%';
    bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)';
    bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)';
  }
  window.setRadaGuiCursor = function(mode, kind){
    if (curTimer) { clearInterval(curTimer); curTimer = null; }
    bhEl.style.display = 'block';
    var frames = window.RADA_CURSOR_FRAMES || {};
    var list = frames[kind] || [];
    if (mode === 'custom' && list.length > 0) {
      setBoxSize(104);
      bhEl.style.background = 'none';
      bhEl.style.boxShadow = 'none';
      bhEl.style.borderRadius = '0';
      var fi = 0;
      curImg.style.display = 'block';
      curImg.src = list[0];
      if (list.length > 1) {
        curTimer = setInterval(function(){
          fi = (fi + 1) % list.length;
          curImg.src = list[fi];
        }, 45);
      }
      try { localStorage.setItem('rada_gui_cur_kind', kind); } catch(e){}
    } else {
      setDefaultGradient();
      try { localStorage.removeItem('rada_gui_cur_kind'); } catch(e){}
    }
  };
  var savedKind = '';
  try { savedKind = localStorage.getItem('rada_gui_cur_kind') || ''; } catch(e){}
  window.setRadaGuiCursor(savedKind ? 'custom' : 'default', savedKind);
  bhEl.style.transform = 'translate3d(' + (innerWidth * 0.5) + 'px,' + (innerHeight * 0.5) + 'px,0)';
  function onMove(x, y){
    bhEl.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    if (typeof window.updateRadaLensPos === 'function') window.updateRadaLensPos(x, y);
  }
  window.addEventListener('pointermove', function(e){ onMove(e.clientX, e.clientY); }, { passive: true, capture: true });
  window.addEventListener('mousemove', function(e){ onMove(e.clientX, e.clientY); }, { passive: true, capture: true });
})();
