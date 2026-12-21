(function(){
  if (!window.radaDesktop) return;
  var topRight = document.getElementById('top-right');
  if (!topRight) return;

  var isOverlay = false;
  var btn = document.createElement('button');
  btn.textContent = 'В СФЕРУ';
  btn.title = 'Выгрузить космос и оставить только Сферу поверх рабочего стола';
  btn.style.cssText = 'background:rgba(12,26,48,0.85);border:1px solid rgba(255,214,143,0.6);color:#ffd68f;padding:4px 7px;font-size:9px;letter-spacing:1px;cursor:pointer;margin-right:4px;';
  topRight.insertBefore(btn, topRight.firstChild);

  // Зона захвата сферы и компактный оверлей-чат (появляются только в режиме оверлея)
  var hitZone = document.createElement('div');
  hitZone.id = 'rada-overlay-hit';
  hitZone.title = 'ЛКМ — чат / перетащить • Двойной клик — вернуть космос';
  hitZone.style.cssText = 'position:fixed;top:15px;left:45px;width:250px;height:250px;border-radius:50%;z-index:99998;cursor:grab;display:none;';
  document.body.appendChild(hitZone);

  var miniHud = document.createElement('div');
  miniHud.id = 'rada-overlay-hud';
  miniHud.style.cssText = 'position:fixed;top:268px;left:15px;width:310px;z-index:99999;background:rgba(5,12,24,0.92);border:1px solid rgba(110,243,255,0.5);padding:8px 10px;color:#e6f6ff;font-size:11px;display:none;backdrop-filter:blur(6px);';
  miniHud.innerHTML = '<div style="display:flex;justify-content:space-between;margin-bottom:4px;font-size:9px;color:#6ef3ff;letter-spacing:1px;"><span>РАДА • ОВЕРЛЕЙ</span><span id="ov-expand-btn" style="cursor:pointer;color:#ffd68f;">[ВЕРНУТЬ КОСМОС]</span></div><div id="ov-ans" style="max-height:64px;overflow-y:auto;margin-bottom:6px;color:#b8e8ff;line-height:1.35;">Я здесь. Перетащи меня или задай вопрос.</div><div style="display:flex;gap:4px;"><input id="ov-in" type="text" placeholder="Спросить..." style="flex:1;background:rgba(10,24,44,0.9);border:1px solid rgba(110,243,255,0.4);color:#fff;font-size:11px;padding:4px 6px;outline:none;" /><button id="ov-send" type="button" style="background:rgba(110,243,255,0.2);border:1px solid rgba(110,243,255,0.55);color:#6ef3ff;font-size:10px;padding:4px 8px;cursor:pointer;">➤</button></div>';
  document.body.appendChild(miniHud);

  var ovStyle = document.createElement('style');
  ovStyle.id = 'rada-overlay-css';
  ovStyle.textContent = '';
  document.head.appendChild(ovStyle);

  var dragging = false, startX = 0, startY = 0, moved = false;

  [hitZone, miniHud].forEach(function(el){
    el.addEventListener('mouseenter', function(){ if (isOverlay) window.radaDesktop.setIgnoreMouse(false); });
    el.addEventListener('mouseleave', function(){ if (isOverlay && !dragging) window.radaDesktop.setIgnoreMouse(true); });
  });

  hitZone.addEventListener('mousedown', function(e){
    if (!isOverlay) return;
    dragging = true; moved = false; startX = e.screenX; startY = e.screenY;
    hitZone.style.cursor = 'grabbing';
    window.radaDesktop.setIgnoreMouse(false);
  });
  window.addEventListener('mousemove', function(e){
    if (!dragging || !isOverlay) return;
    var dx = e.screenX - startX, dy = e.screenY - startY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
    startX = e.screenX; startY = e.screenY;
    window.radaDesktop.moveOverlay(dx, dy);
  });
  window.addEventListener('mouseup', function(){
    dragging = false;
    hitZone.style.cursor = 'grab';
  });

  hitZone.addEventListener('click', function(){
    if (!isOverlay || moved) return;
    miniHud.style.display = (miniHud.style.display === 'none') ? 'block' : 'none';
    if (miniHud.style.display === 'block') setTimeout(function(){ document.getElementById('ov-in').focus(); }, 30);
  });
  hitZone.addEventListener('dblclick', function(){ if (isOverlay) exitOverlay(); });
  document.getElementById('ov-expand-btn').onclick = exitOverlay;

  function sendOvMsg(){
    var inp = document.getElementById('ov-in');
    var txt = (inp.value || '').trim();
    if (!txt) return;
    inp.value = '';
    if (typeof window.startCycle === 'function') window.startCycle(txt, false);
  }
  document.getElementById('ov-send').onclick = sendOvMsg;
  document.getElementById('ov-in').addEventListener('keydown', function(e){ if (e.key === 'Enter') sendOvMsg(); });

  // Синхронизируем текст ответа из верхнего эфира в мини-оверлей, пока открыт оверлей
  setInterval(function(){
    if (!isOverlay) return;
    var ea = document.getElementById('ether-a');
    var oa = document.getElementById('ov-ans');
    if (ea && oa && ea.textContent.trim()) oa.textContent = ea.textContent;
  }, 200);

  function toggleHeavyModules(paused){
    // Ставим на паузу тяжёлый рендер планет, звёзд и курсора, чтобы разгрузить GPU/CPU в оверлее
    window.__RADA_OVERLAY_PAUSED__ = paused;
    if (window.RADA_BUS && typeof window.RADA_BUS.emit === 'function') {
      window.RADA_BUS.emit('overlay:mode', paused);
    }
    if (window.scene && window.scene.children) { for (var k = 9; k < window.scene.children.length; k++) { window.scene.children[k].visible = !paused; } }
    var cvsList = document.querySelectorAll('canvas');
    for (var i = 0; i < cvsList.length; i++) {
      // Оставляем только главный WebGL-канвас Сферы (первый canvas на странице), остальные скрываем
      if (i > 0) cvsList[i].style.display = paused ? 'none' : 'block';
    }
  }

  function enterOverlay(){
    if (isOverlay) return;
    isOverlay = true;
    document.body.style.transition = 'transform 0.35s ease, opacity 0.32s ease';
    document.body.style.transform = 'scale(0.15)';
    document.body.style.opacity = '0';

    setTimeout(function(){
      toggleHeavyModules(true);
      ovStyle.textContent = [
        'html, body { background: transparent !important; overflow: hidden !important; }',
        '#top-left, #top-right, #top-ether-zone, #bottom-bar, #chat-drawer, #dev-live-footer, #lore-card, #hud-nav-bar, .nav-hud-bar { display: none !important; }',
        'canvas:first-of-type { position: fixed !important; top: 0 !important; left: 0 !important; width: 340px !important; height: 340px !important; background: transparent !important; }'
      ].join('\n');
      hitZone.style.display = 'block';
      window.radaDesktop.setOverlayMode(true);

      setTimeout(function(){
        window.dispatchEvent(new Event('resize'));
        document.body.style.transition = 'opacity 0.25s ease';
        document.body.style.transform = 'scale(1)';
        document.body.style.opacity = '1';
      }, 60);
    }, 330);
  }

  function exitOverlay(){
    if (!isOverlay) return;
    isOverlay = false;
    hitZone.style.display = 'none';
    miniHud.style.display = 'none';
    ovStyle.textContent = '';
    toggleHeavyModules(false);
    window.radaDesktop.setOverlayMode(false);
    setTimeout(function(){ window.dispatchEvent(new Event('resize')); }, 80);
  }

  btn.onclick = enterOverlay;
})();