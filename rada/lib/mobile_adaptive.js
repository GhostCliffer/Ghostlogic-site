(function(){
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  if (!isTouch && !isAndroid) return;

  var st = document.createElement('style');
  st.textContent = [
    '#top-left { top: 8px !important; left: 8px !important; font-size: 9px !important; gap: 4px !important; z-index: 99980 !important; }',
    '#top-right { top: 8px !important; right: 8px !important; display: flex !important; gap: 4px !important; z-index: 99980 !important; }',
    '#top-right .top-btn { padding: 4px 8px !important; font-size: 9px !important; }',
    '#apk-easter-bar { position: fixed; top: 34px; left: 8px; right: 8px; z-index: 99995; display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 5px; scrollbar-width: none; pointer-events: auto !important; }',
    '#apk-easter-bar::-webkit-scrollbar { display: none; }',
    '#apk-easter-bar button { flex: 0 0 auto; background: rgba(8,18,34,0.88); border: 1px solid rgba(110,243,255,0.45); color: #dff6ff; padding: 5px 10px; font-size: 9px; letter-spacing: 1px; cursor: pointer; white-space: nowrap; pointer-events: auto !important; touch-action: manipulation; }',
    '#apk-easter-bar button.easter-btn { border-color: rgba(255,214,143,0.65); color: #ffd68f; }',
    '#top-ether-zone { top: 66px !important; width: 78vw !important; max-width: 78vw !important; pointer-events: none !important; }',
    '#chat-drawer { width: 340px !important; max-width: 85vw !important; right: 8px !important; top: 64px !important; bottom: 14px !important; z-index: 99996 !important; }'
  ].join('\n');
  document.head.appendChild(st);

  // Отключаем свободное ручное управление камерой пальцем по канвасу (оставляем только кнопки перелёта)
  window.addEventListener('DOMContentLoaded', function(){
    var cvs = document.querySelectorAll('canvas');
    for (var i = 0; i < cvs.length; i++) {
      cvs[i].style.pointerEvents = 'none';
    }
  });
  setTimeout(function(){
    var cvs = document.querySelectorAll('canvas');
    for (var i = 0; i < cvs.length; i++) {
      cvs[i].style.pointerEvents = 'none';
    }
  }, 500);

  // Находим родные кнопки real_universe.js (ЯДРО, ЗЕМЛЯ и др.), прячем их дублирующий ряд и привязываем клики к единой панели
  var nativeMap = {};
  setTimeout(function(){
    var allBtns = document.querySelectorAll('button');
    for (var i = 0; i < allBtns.length; i++) {
      var b = allBtns[i];
      if (b.closest('#apk-easter-bar') || b.closest('#top-right')) continue;
      var txt = (b.textContent || '').trim().toUpperCase();
      if (['ЯДРО','ЗЕМЛЯ','ЛУНА','МАРС','САТУРН','СОЛНЦЕ','МЛЕЧНЫЙ ПУТЬ','TON 618','3C 273','РИГЕЛЬ','OJ 287'].indexOf(txt) !== -1) {
        nativeMap[txt] = b;
        b.style.display = 'none';
      }
    }
  }, 450);

  var nav = document.createElement('div');
  nav.id = 'apk-easter-bar';
  var targets = [
    {id: 'core', name: 'ЯДРО'},
    {id: 'earth', name: 'ЗЕМЛЯ'},
    {id: 'moon', name: 'ЛУНА'},
    {id: 'mars', name: 'МАРС'},
    {id: 'saturn', name: 'САТУРН'},
    {id: 'sun', name: 'СОЛНЦЕ'},
    {id: 'milkyway', name: 'МЛЕЧНЫЙ ПУТЬ'},
    {id: 'TON618', name: 'TON 618', easter: true},
    {id: 'QUASAR', name: '3C 273', easter: true},
    {id: 'RIGEL', name: 'РИГЕЛЬ', easter: true},
    {id: 'ATTRACTOR', name: 'OJ 287', easter: true}
  ];
  targets.forEach(function(t){
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = t.name;
    if (t.easter) b.className = 'easter-btn';
    function triggerFly(e){
      if (e) { e.preventDefault(); e.stopPropagation(); }
      if (nativeMap[t.name]) {
        nativeMap[t.name].click();
      } else if (window.RADA_BUS && typeof window.RADA_BUS.emit === 'function') {
        window.RADA_BUS.emit('nav:fly', t.id);
      }
    }
    b.addEventListener('click', triggerFly);
    b.addEventListener('touchend', triggerFly);
    nav.appendChild(b);
  });
  document.body.appendChild(nav);
})();