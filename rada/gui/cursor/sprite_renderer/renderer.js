(function(){
  if (Boolean(window.Capacitor) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window._radaCurRendererOk) return;
  window._radaCurRendererOk = true;
  var st = document.getElementById('rada-gui-cur-style') || document.createElement('style');
  st.id = 'rada-gui-cur-style';
  st.textContent = 'html, body, canvas, *, *::before, *::after, input, textarea, button, a, select { cursor: url("blank.cur") 0 0, none !important; }';
  if (!st.parentNode) document.head.appendChild(st);
  var bhEl = document.getElementById('rada-bh-cursor') || document.createElement('div');
  bhEl.id = 'rada-bh-cursor';
  bhEl.style.cssText = 'position:fixed;top:0;left:0;width:36px;height:36px;margin-left:-18px;margin-top:-18px;pointer-events:none;z-index:999999;will-change:transform;display:block;';
  if (!bhEl.parentNode) document.body.appendChild(bhEl);
  var curImg = document.createElement('img');
  curImg.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;';
  bhEl.appendChild(curImg);
  var cache = { quasar: [], blackhole: [] };
  for (var i = 0; i < 24; i++) {
    var imQ = new Image();
    imQ.src = 'assets/gui_cursor/quasar/f' + ('0' + i).slice(-2) + '.png';
    cache.quasar.push(imQ);
  }
  var imB = new Image();
  imB.src = 'assets/gui_cursor/blackhole/f00.png';
  cache.blackhole.push(imB);
  var curTimer = null;
  function setDefaultGradient(){
    curImg.style.display = 'none';
    bhEl.style.borderRadius = '50%';
    bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)';
    bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)';
  }
  window.setRadaGuiCursor = function(mode, kind){
    if (curTimer) { clearInterval(curTimer); curTimer = null; }
    bhEl.style.display = 'block';
    bhEl.style.width = '36px';
    bhEl.style.height = '36px';
    bhEl.style.marginLeft = '-18px';
    bhEl.style.marginTop = '-18px';
    if (mode === 'custom' && (kind === 'quasar' || kind === 'blackhole')) {
      bhEl.style.background = 'none';
      bhEl.style.boxShadow = 'none';
      bhEl.style.borderRadius = '0';
      var list = cache[kind];
      var fi = 0;
      curImg.onerror = setDefaultGradient;
      curImg.style.display = 'block';
      curImg.src = list[0].src;
      if (list.length > 1) {
        curTimer = setInterval(function(){
          fi = (fi + 1) % list.length;
          curImg.src = list[fi].src;
        }, 45);
      }
      try { localStorage.setItem('rada_gui_cur_kind', kind); localStorage.removeItem('rada_gui_custom'); } catch(e){}
    } else {
      setDefaultGradient();
      try { localStorage.removeItem('rada_gui_cur_kind'); localStorage.removeItem('rada_gui_custom'); } catch(e){}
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
