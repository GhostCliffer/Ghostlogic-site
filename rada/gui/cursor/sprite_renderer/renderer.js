(function(){
  if (Boolean(window.Capacitor) || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || window._radaCurRendererOk) return;
  window._radaCurRendererOk = true;
  var st = document.getElementById('rada-gui-cur-style') || document.createElement('style');
  st.id = 'rada-gui-cur-style';
  st.textContent = 'html, body, canvas, *, *::before, *::after, input, textarea, button, a, select { cursor: url("blank.cur") 0 0, none !important; }';
  if (!st.parentNode) document.head.appendChild(st);
  var bhEl = document.getElementById('rada-bh-cursor') || document.createElement('div');
  bhEl.id = 'rada-bh-cursor';
  bhEl.style.cssText = 'position:fixed;top:0;left:0;width:104px;height:104px;margin-left:-52px;margin-top:-52px;pointer-events:none;z-index:999999;will-change:transform;display:block;';
  if (!bhEl.parentNode) document.body.appendChild(bhEl);
  var curImg = document.createElement('img');
  curImg.style.cssText = 'display:none;width:100%;height:100%;object-fit:contain;pointer-events:none;';
  bhEl.appendChild(curImg);
  var bhCvs = document.createElement('canvas');
  bhCvs.width = 128; bhCvs.height = 128;
  bhCvs.style.cssText = 'display:none;width:100%;height:100%;pointer-events:none;';
  bhEl.appendChild(bhCvs);
  var bhCtx = bhCvs.getContext('2d');
  var curTimer = null, bhAnimId = null;
  function stopAll(){
    if (curTimer) { clearInterval(curTimer); curTimer = null; }
    if (bhAnimId) { cancelAnimationFrame(bhAnimId); bhAnimId = null; }
    curImg.style.display = 'none';
    bhCvs.style.display = 'none';
    bhEl.style.background = 'none';
    bhEl.style.boxShadow = 'none';
    bhEl.style.borderRadius = '0';
  }
  function setDefaultGradient(){
    stopAll();
    bhEl.style.borderRadius = '50%';
    bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)';
    bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)';
  }
  function startGargantua(){
    stopAll();
    bhCvs.style.display = 'block';
    var t0 = performance.now();
    function frame(now){
      var t = (now - t0) * 0.0025;
      var ctx = bhCtx, cx = 64, cy = 64;
      ctx.clearRect(0, 0, 128, 128);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28);
      var aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 56);
      aura.addColorStop(0, 'rgba(255,190,100,0.45)');
      aura.addColorStop(0.55, 'rgba(255,130,40,0.16)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill();
      for (var pass = 0; pass < 2; pass++) {
        ctx.save();
        if (pass === 0) ctx.scale(1, 0.86); else ctx.scale(1, 0.24);
        for (var r = 18; r <= (pass === 0 ? 33 : 54); r += 2.2) {
          var a = (pass === 0 ? 0.34 : 0.45) * (1 - (r - 18) / 40);
          var shift = Math.sin(t + r * 0.35) * 0.35;
          var g = ctx.createLinearGradient(-r, 0, r, 0);
          g.addColorStop(0, 'rgba(255,140,45,' + (a * 0.6) + ')');
          g.addColorStop(0.35 + shift * 0.1, 'rgba(255,245,210,' + (a * 1.4) + ')');
          g.addColorStop(0.7, 'rgba(255,175,75,' + a + ')');
          g.addColorStop(1, 'rgba(190,85,25,' + (a * 0.5) + ')');
          ctx.strokeStyle = g;
          ctx.lineWidth = pass === 0 ? 2.1 : 2.6;
          ctx.beginPath();
          if (pass === 0) ctx.arc(0, 0, r, Math.PI, Math.PI * 2);
          else ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(0, 0, 16.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,245,220,0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.scale(1, 0.24);
      for (var rf = 20; rf <= 50; rf += 3) {
        var af = 0.52 * (1 - (rf - 20) / 34);
        ctx.strokeStyle = 'rgba(255,235,185,' + af + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, rf, 0.08 * Math.PI, 0.92 * Math.PI); ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
      bhAnimId = requestAnimationFrame(frame);
    }
    bhAnimId = requestAnimationFrame(frame);
  }
  window.setRadaGuiCursor = function(mode, kind){
    bhEl.style.display = 'block';
    bhEl.style.width = '104px';
    bhEl.style.height = '104px';
    bhEl.style.marginLeft = '-52px';
    bhEl.style.marginTop = '-52px';
    if (mode === 'custom' && kind === 'quasar') {
      stopAll();
      var frames = window.RADA_CURSOR_FRAMES || {};
      var list = frames.quasar || [];
      if (list.length > 0) {
        var fi = 0;
        curImg.style.display = 'block';
        curImg.src = list[0];
        if (list.length > 1) {
          curTimer = setInterval(function(){
            fi = (fi + 1) % list.length;
            curImg.src = list[fi];
          }, 45);
        }
        try { localStorage.setItem('rada_gui_cur_kind', 'quasar'); } catch(e){}
      } else { setDefaultGradient(); }
    } else if (mode === 'custom' && kind === 'blackhole') {
      startGargantua();
      try { localStorage.setItem('rada_gui_cur_kind', 'blackhole'); } catch(e){}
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
