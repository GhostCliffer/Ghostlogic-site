(function(){
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var isNarrow = window.innerWidth <= 1024;
  if (!isTouch && !isNarrow) return;

  if (isTouch) {
    var cvs = document.querySelectorAll('canvas');
    for (var i = 0; i < cvs.length; i++) {
      if (cvs[i].style.zIndex === '99999') cvs[i].style.display = 'none';
    }
  }

  var st = document.createElement('style');
  st.textContent = [
    '#top-left { top: 8px !important; left: 8px !important; font-size: 9px !important; gap: 4px !important; max-width: 44vw !important; overflow: hidden !important; white-space: nowrap !important; }',
    '#top-left .tel-wrap, #tele-wind-bar { display: none !important; }',
    '#top-right { top: 6px !important; right: 6px !important; display: flex !important; gap: 4px !important; }',
    '#top-right .top-btn { padding: 4px 7px !important; font-size: 9px !important; letter-spacing: 0.6px !important; }',
    '#btn-chat, #chat-drawer { display: none !important; visibility: hidden !important; pointer-events: none !important; }',
    '#hud-nav-bar, .nav-hud-bar { top: 36px !important; left: 0 !important; right: 0 !important; width: 100vw !important; transform: none !important; display: flex !important; flex-wrap: nowrap !important; overflow-x: auto !important; -webkit-overflow-scrolling: touch !important; justify-content: flex-start !important; padding: 4px 8px !important; gap: 5px !important; background: rgba(4,10,20,0.75) !important; border-top: 1px solid rgba(110,243,255,0.2) !important; border-bottom: 1px solid rgba(110,243,255,0.2) !important; scrollbar-width: none !important; }',
    '#hud-nav-bar::-webkit-scrollbar, .nav-hud-bar::-webkit-scrollbar { display: none !important; }',
    '#hud-nav-bar button, .nav-hud-bar button { flex: 0 0 auto !important; padding: 5px 9px !important; font-size: 9px !important; white-space: nowrap !important; }',
    '#top-ether-zone { top: 76px !important; width: 92vw !important; max-width: 92vw !important; pointer-events: auto !important; }',
    '#ether-a { font-size: 14px !important; line-height: 1.45 !important; max-height: 24vh !important; }',
    '#lore-card { width: 92vw !important; max-width: 92vw !important; bottom: 68px !important; padding: 10px 12px !important; font-size: 11px !important; }'
  ].join('\n');
  document.head.appendChild(st);

  setTimeout(function(){
    var btns = document.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      if (btns[i].textContent && btns[i].textContent.indexOf('ЗЕМЛЯ') !== -1 && btns[i].parentElement) {
        btns[i].parentElement.id = 'hud-nav-bar';
        break;
      }
    }
  }, 400);

  var mBar = document.createElement('div');
  mBar.id = 'mobile-quick-bar';
  mBar.style.cssText = 'position:fixed;bottom:12px;left:4vw;right:4vw;z-index:99985;display:flex;gap:6px;align-items:center;background:rgba(6,14,28,0.9);border:1px solid rgba(110,243,255,0.55);padding:6px 10px;backdrop-filter:blur(6px);pointer-events:auto;';
  mBar.innerHTML = '<input id="mob-q-in" type="text" autocomplete="off" placeholder="Написать РАДЕ..." style="flex:1;background:transparent;border:none;outline:none;color:#e6f6ff;font-size:14px;padding:4px 6px;" /><button id="mob-q-send" type="button" style="background:rgba(110,243,255,0.22);border:1px solid rgba(110,243,255,0.65);color:#6ef3ff;padding:6px 14px;font-size:13px;font-weight:700;cursor:pointer;">➤</button>';
  document.body.appendChild(mBar);

  var lastSendTs = 0;
  function sendMobileMsg(e){
    if (e) { e.preventDefault(); e.stopPropagation(); }
    var now = Date.now();
    if (now - lastSendTs < 350) return;
    lastSendTs = now;
    var inp = document.getElementById('mob-q-in');
    var txt = (inp && inp.value || '').trim();
    if (!txt) return;
    inp.value = '';
    inp.blur();
    if (typeof window.startCycle === 'function') {
      window.startCycle(txt, false);
    }
  }
  var sBtn = document.getElementById('mob-q-send');
  sBtn.addEventListener('click', sendMobileMsg);
  sBtn.addEventListener('touchend', sendMobileMsg);
  document.getElementById('mob-q-in').addEventListener('keydown', function(e){
    if (e.key === 'Enter') sendMobileMsg(e);
  });
})();