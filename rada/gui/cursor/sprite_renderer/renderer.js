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
  bhCvs.width = 160; bhCvs.height = 160;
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
  function startGargantua(){
    stopAll();
    setBoxSize(108);
    bhCvs.style.display = 'block';
    var t0 = performance.now();
    function frame(now){
      var t = (now - t0) * 0.001;
      var ctx = bhCtx, cx = 80, cy = 80;
      ctx.clearRect(0, 0, 160, 160);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.26);
      ctx.globalCompositeOperation = 'lighter';
      var aura = ctx.createRadialGradient(0, 0, 14, 0, 0, 76);
      aura.addColorStop(0, 'rgba(210,242,255,0.55)');
      aura.addColorStop(0.42, 'rgba(75,175,255,0.28)');
      aura.addColorStop(0.75, 'rgba(30,90,210,0.08)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, 76, 0, Math.PI * 2); ctx.fill();
      for (var pass = 0; pass < 2; pass++) {
        ctx.save();
        if (pass === 0) ctx.scale(1, 0.9); else ctx.scale(1, 0.25);
        var rMax = pass === 0 ? 40 : 72;
        for (var r = 20; r <= rMax; r += 1.5) {
          var norm = (r - 20) / (rMax - 20);
          var fade = Math.pow(1 - norm, 1.15);
          var a = (pass === 0 ? 0.42 : 0.55) * fade;
          var g = ctx.createLinearGradient(-r, 0, r, 0);
          g.addColorStop(0, 'rgba(90,185,255,' + (a * 0.8) + ')');
          g.addColorStop(0.24, 'rgba(255,255,255,' + Math.min(1, a * 2.1) + ')');
          g.addColorStop(0.55, 'rgba(130,215,255,' + (a * 1.45) + ')');
          g.addColorStop(0.85, 'rgba(65,140,250,' + (a * 0.85) + ')');
          g.addColorStop(1, 'rgba(25,70,180,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = pass === 0 ? 2.2 : 2.8;
          ctx.beginPath();
          if (pass === 0) ctx.arc(0, 0, r, Math.PI * 1.02, Math.PI * 1.98);
          else ctx.arc(0, 0, r, Math.PI * 0.98, Math.PI * 2.02);
          ctx.stroke();
        }
        for (var arm = 0; arm < 4; arm++) {
          var baseAng = t * 4.4 + arm * (Math.PI * 0.5);
          ctx.beginPath();
          var started = false;
          for (var step = 0; step <= 24; step++) {
            var k = step / 24;
            var sr = 21 + k * (rMax - 22);
            var ang = baseAng + k * 2.3;
            var sx = Math.cos(ang) * sr;
            var sy = Math.sin(ang) * sr;
            var vis = pass === 0 ? (sy < 0) : (sy <= 2);
            if (vis) {
              if (!started) { ctx.moveTo(sx, sy); started = true; }
              else ctx.lineTo(sx, sy);
            } else { started = false; }
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000000';
      ctx.beginPath(); ctx.arc(0, 0, 18.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      var rot = t * 3.8;
      var ringGrad = ctx.createLinearGradient(Math.cos(rot) * 21, Math.sin(rot) * 21, -Math.cos(rot) * 21, -Math.sin(rot) * 21);
      ringGrad.addColorStop(0, 'rgba(255,255,255,1)');
      ringGrad.addColorStop(0.45, 'rgba(130,220,255,0.95)');
      ringGrad.addColorStop(1, 'rgba(65,145,255,0.55)');
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 19.2, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.scale(1, 0.25);
      for (var rf = 21; rf <= 68; rf += 1.6) {
        var fn = (rf - 21) / 47;
        var ffade = Math.pow(1 - fn, 1.1);
        var fa = 0.62 * ffade;
        var fg = ctx.createLinearGradient(-rf, 0, rf, 0);
        fg.addColorStop(0, 'rgba(90,185,255,' + (fa * 0.75) + ')');
        fg.addColorStop(0.24, 'rgba(255,255,255,' + Math.min(1, fa * 2.2) + ')');
        fg.addColorStop(0.56, 'rgba(135,220,255,' + (fa * 1.5) + ')');
        fg.addColorStop(0.88, 'rgba(65,140,250,' + (fa * 0.8) + ')');
        fg.addColorStop(1, 'rgba(25,70,180,0)');
        ctx.strokeStyle = fg;
        ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, rf, 0.02 * Math.PI, 0.98 * Math.PI); ctx.stroke();
      }
      for (var arm2 = 0; arm2 < 4; arm2++) {
        var baseAng2 = t * 4.4 + arm2 * (Math.PI * 0.5);
        ctx.beginPath();
        var st2 = false;
        for (var sp2 = 0; sp2 <= 24; sp2++) {
          var k2 = sp2 / 24;
          var sr2 = 21 + k2 * 46;
          var ang2 = baseAng2 + k2 * 2.3;
          var sx2 = Math.cos(ang2) * sr2;
          var sy2 = Math.sin(ang2) * sr2;
          if (sy2 >= -2) {
            if (!st2) { ctx.moveTo(sx2, sy2); st2 = true; }
            else ctx.lineTo(sx2, sy2);
          } else { st2 = false; }
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 3.0;
        ctx.stroke();
      }
      ctx.restore();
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
