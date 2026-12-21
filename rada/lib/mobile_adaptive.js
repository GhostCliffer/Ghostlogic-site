(function(){
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  if (!isTouch && !isAndroid) return;

  // Скрываем паразитный канвас курсора чёрной дыры на тач-экранах
  var cvs = document.querySelectorAll('canvas');
  for (var i = 0; i < cvs.length; i++) {
    if (cvs[i].style.zIndex === '99999') cvs[i].style.display = 'none';
  }

  // Компактная полоса перелётов к планетам и 4 пасхалкам в одном стиле с HUD
  var st = document.createElement('style');
  st.textContent = [
    '#top-left { top: 8px !important; left: 8px !important; font-size: 9px !important; gap: 4px !important; }',
    '#top-right { top: 8px !important; right: 8px !important; display: flex !important; gap: 4px !important; }',
    '#top-right .top-btn { padding: 4px 8px !important; font-size: 9px !important; }',
    '#apk-easter-bar { position: fixed; top: 34px; left: 8px; right: 8px; z-index: 99975; display: flex; flex-wrap: nowrap; overflow-x: auto; gap: 4px; scrollbar-width: none; pointer-events: auto; }',
    '#apk-easter-bar::-webkit-scrollbar { display: none; }',
    '#apk-easter-bar button { flex: 0 0 auto; background: rgba(8,18,34,0.78); border: 1px solid rgba(110,243,255,0.38); color: #dff6ff; padding: 3px 8px; font-size: 9px; letter-spacing: 1px; cursor: pointer; white-space: nowrap; }',
    '#apk-easter-bar button.easter-btn { border-color: rgba(255,214,143,0.55); color: #ffd68f; }',
    '#top-ether-zone { top: 64px !important; width: 78vw !important; max-width: 78vw !important; }',
    '#chat-drawer { width: 340px !important; max-width: 85vw !important; right: 8px !important; top: 62px !important; bottom: 14px !important; }'
  ].join('\n');
  document.head.appendChild(st);

  var nav = document.createElement('div');
  nav.id = 'apk-easter-bar';
  var targets = [
    {id: 'core', name: 'ЯДРО'},
    {id: 'earth', name: 'ЗЕМЛЯ'},
    {id: 'moon', name: 'ЛУНА'},
    {id: 'mars', name: 'МАРС'},
    {id: 'saturn', name: 'САТУРН'},
    {id: 'sun', name: 'СОЛНЦЕ'},
    {id: 'TON618', name: 'TON 618', easter: true},
    {id: 'QUASAR', name: '3C 273', easter: true},
    {id: 'RIGEL', name: 'РИГЕЛЬ', easter: true},
    {id: 'ATTRACTOR', name: 'OJ 287', easter: true}
  ];
  targets.forEach(function(t){
    var b = document.createElement('button');
    b.textContent = t.name;
    if (t.easter) b.className = 'easter-btn';
    b.onclick = function(){
      if (window.RADA_BUS && typeof window.RADA_BUS.emit === 'function') window.RADA_BUS.emit('nav:fly', t.id);
      if (typeof window.flyToBody === 'function') window.flyToBody(t.id);
    };
    nav.appendChild(b);
  });
  document.body.appendChild(nav);
})();