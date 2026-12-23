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
  var bhCvs = document.createElement('canvas');
  bhCvs.width = 128; bhCvs.height = 128;
  bhCvs.style.cssText = 'display:none;width:100%;height:100%;pointer-events:none;';
  bhEl.appendChild(bhCvs);
  var bhCtx = bhCvs.getContext('2d');
  var curTimer = null, bhAnimId = null;
  function setBoxSize(px){
    var h = Math.round(px * 0.5);
    bhEl.style.width = px + 'px';
    bhEl.style.height = px + 'px';
    bhEl.style.marginLeft = (-h) + 'px';
    bhEl.style.marginTop = (-h) + 'px';
  }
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
    setBoxSize(48);
    bhEl.style.borderRadius = '50%';
    bhEl.style.background = 'radial-gradient(circle, #000 0%, #000 28%, rgba(255,225,165,0.95) 37%, rgba(115,205,255,0.42) 56%, rgba(115,205,255,0) 74%)';
    bhEl.style.boxShadow = '0 0 12px rgba(115,205,255,0.25)';
  }
  var blobs = [];
  for (var bi = 0; bi < 42; bi++) {
    blobs.push({ a: (bi / 42) * Math.PI * 2, r: 21 + (bi % 7) * 4.5, sp: 1.6 + (bi % 5) * 0.35, sz: 1.3 + (bi % 3) * 0.7 });
  }
  function startGargantua(){
    stopAll();
    setBoxSize(104);
    bhCvs.style.display = 'block';
    var t0 = performance.now();
    function frame(now){
      var t = (now - t0) * 0.001;
      var ctx = bhCtx, cx = 64, cy = 64;
      ctx.clearRect(0, 0, 128, 128);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28 + Math.sin(t * 0.9) * 0.03);
      var pulse = 1 + Math.sin(t * 3.2) * 0.06;
      var aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 56 * pulse);
      aura.addColorStop(0, 'rgba(255,200,115,0.52)');
      aura.addColorStop(0.55, 'rgba(255,130,40,0.18)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, 56 * pulse, 0, Math.PI * 2); ctx.fill();
      for (var pass = 0; pass < 2; pass++) {
        ctx.save();
        if (pass === 0) ctx.scale(1, 0.86); else ctx.scale(1, 0.24);
        for (var r = 18; r <= (pass === 0 ? 34 : 54); r += 2.2) {
          var a = (pass === 0 ? 0.36 : 0.48) * (1 - (r - 18) / 40);
          var wave = Math.sin(t * 4.2 - r * 0.42);
          var g = ctx.createLinearGradient(-r, 0, r, 0);
          g.addColorStop(0, 'rgba(255,140,45,' + (a * (0.6 + 0.25 * wave)) + ')');
          g.addColorStop(0.32 + wave * 0.08, 'rgba(255,250,220,' + (a * (1.45 + 0.3 * wave)) + ')');
          g.addColorStop(0.68 - wave * 0.08, 'rgba(255,180,80,' + (a * (1.1 - 0.2 * wave)) + ')');
          g.addColorStop(1, 'rgba(190,85,25,' + (a * 0.5) + ')');
          ctx.strokeStyle = g;
          ctx.lineWidth = pass === 0 ? 2.1 : 2.7;
          ctx.beginPath();
          if (pass === 0) ctx.arc(0, 0, r, Math.PI, Math.PI * 2);
          else ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      for (var k = 0; k < blobs.length; k++) {
        var b = blobs[k];
        var ang = b.a + t * b.sp;
        if (Math.sin(ang) < 0) {
          var bx = Math.cos(ang) * b.r;
          var by = Math.sin(ang) * b.r * 0.24;
          var doppler = 0.45 + 0.55 * (1 - (bx / b.r) * 0.5);
          ctx.fillStyle = 'rgba(255,235,185,' + (0.65 * doppler) + ')';
          ctx.beginPath(); ctx.arc(bx, by, b.sz, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(0, 0, 16.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,245,220,' + (0.82 + 0.16 * Math.sin(t * 5)) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.scale(1, 0.24);
      for (var rf = 20; rf <= 50; rf += 2.8) {
        var w2 = Math.cos(t * 4.5 + rf * 0.35);
        var af = (0.52 + 0.18 * w2) * (1 - (rf - 20) / 34);
        ctx.strokeStyle = 'rgba(255,240,195,' + af + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, rf, 0.06 * Math.PI, 0.94 * Math.PI); ctx.stroke();
      }
      ctx.restore();
      for (var k2 = 0; k2 < blobs.length; k2++) {
        var b2 = blobs[k2];
        var ang2 = b2.a + t * b2.sp;
        if (Math.sin(ang2) >= 0) {
          var bx2 = Math.cos(ang2) * b2.r;
          var by2 = Math.sin(ang2) * b2.r * 0.24;
          var dop2 = 0.5 + 0.5 * (1 - (bx2 / b2.r) * 0.5);
          ctx.fillStyle = 'rgba(255,248,220,' + (0.85 * dop2) + ')';
          ctx.beginPath(); ctx.arc(bx2, by2, b2.sz * 1.15, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
      bhAnimId = requestAnimationFrame(frame);
    }
    bhAnimId = requestAnimationFrame(frame);
  }
  window.setRadaGuiCursor = function(mode, kind){
    bhEl.style.display = 'block';
    if (mode === 'custom' && kind === 'quasar') {
      stopAll();
      setBoxSize(104);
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
