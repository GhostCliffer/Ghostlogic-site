(function(){
  var isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  var isAndroid = Boolean(window.Capacitor) || /Android/i.test(navigator.userAgent);
  if (!isTouch && !isAndroid) return;

  var st = document.createElement('style');
  st.textContent = '#top-left{top:7px!important;left:10px!important;font-size:9px!important;z-index:99980!important}#top-left .tel-wrap,#tele-wind-bar,.tel-box,#btn-chat,#chat-drawer{display:none!important}#top-right{top:5px!important;right:8px!important;display:flex!important;gap:4px!important;z-index:99985!important}#top-right .top-btn{padding:4px 8px!important;font-size:9px!important}#apk-easter-bar{position:fixed;top:5px;left:28px;right:168px;z-index:99995;display:flex;flex-wrap:nowrap;overflow-x:auto;gap:5px;scrollbar-width:none;pointer-events:auto!important}#apk-easter-bar::-webkit-scrollbar{display:none}#apk-easter-bar button{flex:0 0 auto;background:rgba(8,18,34,0.88);border:1px solid rgba(110,243,255,0.45);color:#dff6ff;padding:5px 10px;font-size:9px;letter-spacing:1px;cursor:pointer;white-space:nowrap;pointer-events:auto!important;touch-action:manipulation}#apk-easter-bar button.easter-btn{border-color:rgba(255,214,143,0.65);color:#ffd68f}#top-ether-zone{top:38px!important;width:82vw!important;max-width:82vw!important;min-height:38px!important;pointer-events:auto!important;cursor:text!important;border-bottom:1px solid rgba(110,243,255,0.28)!important;padding-bottom:6px!important}#ether-a{font-size:14px!important;line-height:1.4!important;max-height:24vh!important}';
  document.head.appendChild(st);

  function lockCanvas(){ document.querySelectorAll('canvas').forEach(function(c){ c.style.pointerEvents = 'none'; }); }
  window.addEventListener('DOMContentLoaded', lockCanvas); setTimeout(lockCanvas, 500);

  var nativeMap = {};
  setTimeout(function(){
    document.querySelectorAll('button').forEach(function(b){
      if (b.closest('#apk-easter-bar') || b.closest('#top-right') || b.closest('#top-ether-zone')) return;
      var txt = (b.textContent || '').trim().toUpperCase();
      if (['ЯДРО','ЗЕМЛЯ','ЛУНА','МАРС','САТУРН','СОЛНЦЕ','МЛЕЧНЫЙ ПУТЬ','СКРЫТЬ HUD','TON 618','3C 273','РИГЕЛЬ','OJ 287'].indexOf(txt) !== -1) { nativeMap[txt] = b; b.style.display = 'none'; }
    });
    var spans = document.querySelectorAll('#top-left > div, #top-left > span');
    for (var j = 1; j < spans.length; j++) spans[j].style.display = 'none';
  }, 450);

  var baseLore = {
    'core': { t: 'ЯДРО РАДЫ • СИНГУЛЯРНОСТЬ УЗЛА', d: 'Центральный вычислительный контур автономного ядра. Координирует нейросетевой синтез, телеметрию и навигацию по трёхмерному атласу.' },
    'earth': { t: 'ЗЕМЛЯ • ТРЕТЬЯ ПЛАНЕТА ОТ СОЛНЦА (1.0 А.Е.)', d: 'Диаметр 12 742 км. Единственная известная планета с жидкой гидросферой и плотной азотно-кислородной атмосферой.' },
    'moon': { t: 'ЛУНА • ЕСТЕСТВЕННЫЙ СПУТНИК ЗЕМЛИ', d: 'Диаметр 3 474 км, расстояние 384 400 км. Стабилизирует наклон земной оси и формирует приливные циклы океанов.' },
    'mars': { t: 'МАРС • ЧЕТВЁРТАЯ ПЛАНЕТА (1.52 А.Е.)', d: 'Диаметр 6 779 км. Обладает крупнейшим вулканом Солнечной системы (Олимп, высота 21.9 км) и разрежённой атмосферой.' },
    'saturn': { t: 'САТУРН • ГАЗОВЫЙ ГИГАНТ (9.58 А.Е.)', d: 'Диаметр 116 460 км. Окружён системой ледяных колец шириной до 282 000 км при толщине менее 1 км.' },
    'sun': { t: 'СОЛНЦЕ • ЖЁЛТЫЙ КАРЛИК G2V (0.0 А.Е.)', d: 'Диаметр 1 392 700 км, температура ядра ~15 млн К. Содержит 99.86% всей массы Солнечной системы.' }
  };

  var mLoreBox = document.createElement('div');
  mLoreBox.style.cssText = 'position:fixed;bottom:14vh;left:50%;transform:translateX(-50%);z-index:99992;width:540px;max-width:90vw;padding:10px 16px;border:1px solid rgba(110,243,255,0.45);background:rgba(5,12,24,0.88);backdrop-filter:blur(6px);color:#e6f6ff;font-size:11px;line-height:1.45;text-align:center;display:none;pointer-events:auto;';
  document.body.appendChild(mLoreBox);

  function showBaseLore(id){
    var item = baseLore[id];
    if (!item || id === 'core') { mLoreBox.style.display = 'none'; return; }
    mLoreBox.style.display = 'block';
    mLoreBox.innerHTML = '<div style="color:#6ef3ff;font-size:10px;font-weight:700;letter-spacing:1.8px;margin-bottom:4px;">' + item.t + '</div><div style="color:#dcebf9;margin-bottom:6px;">' + item.d + '</div><button id="mob-back-core" type="button" style="background:rgba(110,243,255,0.16);border:1px solid rgba(110,243,255,0.55);color:#fff;padding:3px 10px;font-size:9px;letter-spacing:1px;cursor:pointer;">← ВЕРНУТЬСЯ К ЯДРУ</button>';
    document.getElementById('mob-back-core').onclick = function(){ mLoreBox.style.display = 'none'; if (nativeMap['ЯДРО']) nativeMap['ЯДРО'].click(); };
  }

  var nav = document.createElement('div'); nav.id = 'apk-easter-bar';
  [{id:'core',name:'ЯДРО',base:true},{id:'earth',name:'ЗЕМЛЯ',base:true},{id:'moon',name:'ЛУНА',base:true},{id:'mars',name:'МАРС',base:true},{id:'saturn',name:'САТУРН',base:true},{id:'sun',name:'СОЛНЦЕ',base:true},{id:'TON618',name:'TON 618',easter:true},{id:'QUASAR',name:'3C 273',easter:true},{id:'RIGEL',name:'РИГЕЛЬ',easter:true},{id:'ATTRACTOR',name:'OJ 287',easter:true}].forEach(function(t){
    var b = document.createElement('button'); b.type = 'button'; b.textContent = t.name; if (t.easter) b.className = 'easter-btn';
    function fn(e){ if (e){e.preventDefault();e.stopPropagation();} if (t.base) showBaseLore(t.id); else mLoreBox.style.display='none'; if (nativeMap[t.name]) nativeMap[t.name].click(); else if (typeof window.flyToTarget==='function') window.flyToTarget(t.id); }
    b.addEventListener('click', fn); b.addEventListener('touchend', fn); nav.appendChild(b);
  });
  document.body.appendChild(nav);

  // Ввод текста и вызов клавиатуры — строго по нажатию на верхнюю полосу эфира (#top-ether-zone)
  var ethZone = document.getElementById('top-ether-zone');
  var ethInputWrap = document.createElement('div');
  ethInputWrap.style.cssText = 'display:none;justify-content:center;align-items:center;gap:6px;margin-top:4px;pointer-events:auto;';
  ethInputWrap.innerHTML = '<input id="eth-mob-in" type="text" autocomplete="off" placeholder="Введите запрос..." style="width:64vw;max-width:460px;background:rgba(6,16,32,0.92);border:1px solid rgba(110,243,255,0.6);color:#e6f6ff;font-size:13px;padding:5px 10px;outline:none;text-align:center;" /><button id="eth-mob-send" type="button" style="background:rgba(110,243,255,0.22);border:1px solid rgba(110,243,255,0.65);color:#6ef3ff;padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;">➤</button>';
  if (ethZone) {
    ethZone.appendChild(ethInputWrap);
    function openEtherInput(e){
      if (e && (e.target.id === 'eth-mob-in' || e.target.id === 'eth-mob-send')) return;
      ethInputWrap.style.display = 'flex';
      var inp = document.getElementById('eth-mob-in');
      if (inp) setTimeout(function(){ inp.focus(); }, 30);
    }
    ethZone.addEventListener('click', openEtherInput);
    ethZone.addEventListener('touchend', openEtherInput);
  }

  var lastTs = 0;
  function sendEthMsg(e){
    if (e){e.preventDefault();e.stopPropagation();} if (Date.now()-lastTs<350) return; lastTs=Date.now();
    var inp = document.getElementById('eth-mob-in'); var txt = (inp && inp.value || '').trim();
    ethInputWrap.style.display = 'none';
    if (!txt) return;
    inp.value = ''; inp.blur();
    if (typeof window.startCycle === 'function') window.startCycle(txt, false);
  }
  var sBtn = document.getElementById('eth-mob-send');
  if (sBtn) { sBtn.addEventListener('click', sendEthMsg); sBtn.addEventListener('touchend', sendEthMsg); }
  var eInp = document.getElementById('eth-mob-in');
  if (eInp) {
    eInp.addEventListener('keydown', function(e){ if (e.key === 'Enter') sendEthMsg(e); });
    eInp.addEventListener('blur', function(){ setTimeout(function(){ if (!eInp.value.trim()) ethInputWrap.style.display = 'none'; }, 180); });
  }
})();