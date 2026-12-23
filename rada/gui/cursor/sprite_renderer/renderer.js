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
    setBoxSize(104);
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
      var aura = ctx.createRadialGradient(0, 0, 16, 0, 0, 72);
      aura.addColorStop(0, 'rgba(180,225,255,0.26)');
      aura.addColorStop(0.45, 'rgba(70,155,255,0.12)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.fill();
      for (var pass = 0; pass < 2; pass++) {
        ctx.save();
        if (pass === 0) ctx.scale(1, 0.88); else ctx.scale(1, 0.22);
        var rMax = pass === 0 ? 38 : 68;
        for (var r = 21; r <= rMax; r += 1.4) {
          var norm = (r - 21) / (rMax - 21);
          var fade = Math.pow(1 - norm, 1.35);
          var flow = 0.72 + 0.28 * Math.sin(t * 3.4 - r * 0.45);
          var a = (pass === 0 ? 0.22 : 0.28) * fade * flow;
          var g = ctx.createLinearGradient(-r, 0, r, 0);
          g.addColorStop(0, 'rgba(40,115,220,' + (a * 0.45) + ')');
          g.addColorStop(0.28, 'rgba(225,246,255,' + (a * 1.65) + ')');
          g.addColorStop(0.55, 'rgba(120,195,255,' + (a * 1.1) + ')');
          g.addColorStop(0.85, 'rgba(55,130,235,' + (a * 0.55) + ')');
          g.addColorStop(1, 'rgba(20,60,140,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = pass === 0 ? 1.8 : 2.3;
          ctx.beginPath();
          if (pass === 0) ctx.arc(0, 0, r, Math.PI * 1.03, Math.PI * 1.97);
          else ctx.arc(0, 0, r, Math.PI * 0.98, Math.PI * 2.02);
          ctx.stroke();
        }
        for (var s = 0; s < 14; s++) {
          var sr = 23 + (s * 3.1) % (rMax - 24);
          var spd = (1.9 - (sr - 23) * 0.025) * (s % 2 === 0 ? 1 : 0.82);
          var a0 = (t * spd + s * 1.7) % (Math.PI * 2);
          var span = 0.55 + (s % 4) * 0.22;
          var sa = 0.24 * (1 - (sr - 23) / (rMax - 21));
          ctx.strokeStyle = 'rgba(220,245,255,' + sa + ')';
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          if (pass === 0) ctx.arc(0, 0, sr, Math.PI + (a0 % Math.PI), Math.PI + Math.min(Math.PI, (a0 % Math.PI) + span));
          else ctx.arc(0, 0, sr, a0, a0 + span);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
      var coreGrad = ctx.createRadialGradient(0, 0, 14, 0, 0, 20.5);
      coreGrad.addColorStop(0, '#000000');
      coreGrad.addColorStop(0.86, '#000000');
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath(); ctx.arc(0, 0, 20.5, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      var ringGrad = ctx.createLinearGradient(-20, -10, 20, 10);
      ringGrad.addColorStop(0, 'rgba(235,250,255,0.92)');
      ringGrad.addColorStop(0.5, 'rgba(130,205,255,0.65)');
      ringGrad.addColorStop(1, 'rgba(70,145,240,0.35)');
      ctx.strokeStyle = ringGrad;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, 19.6, 0, Math.PI * 2); ctx.stroke();
      ctx.save();
      ctx.scale(1, 0.22);
      for (var rf = 22; rf <= 64; rf += 1.5) {
        var fn = (rf - 22) / 42;
        var ffade = Math.pow(1 - fn, 1.3);
        var fflow = 0.72 + 0.28 * Math.cos(t * 3.6 + rf * 0.42);
        var fa = 0.34 * ffade * fflow;
        var fg = ctx.createLinearGradient(-rf, 0, rf, 0);
        fg.addColorStop(0, 'rgba(40,115,220,' + (fa * 0.4) + ')');
        fg.addColorStop(0.28, 'rgba(235,250,255,' + (fa * 1.75) + ')');
        fg.addColorStop(0.58, 'rgba(125,200,255,' + (fa * 1.15) + ')');
        fg.addColorStop(0.88, 'rgba(55,130,235,' + (fa * 0.5) + ')');
        fg.addColorStop(1, 'rgba(20,60,140,0)');
        ctx.strokeStyle = fg;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, rf, 0.03 * Math.PI, 0.97 * Math.PI); ctx.stroke();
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
