(function(){
  if (!window.RADA_BUS) return;
  var bar = document.createElement('div');
  bar.id = 'modular-nav-hud';
  bar.style.cssText = 'position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:99980;display:flex;flex-wrap:wrap;justify-content:center;gap:5px;pointer-events:auto;';
  document.body.appendChild(bar);

  function rebuildButtons(list){
    bar.innerHTML = '';
    for (var i = 0; i < list.length; i++) {
      (function(b){
        var btn = document.createElement('button');
        btn.textContent = b.name;
        btn.style.cssText = 'background:rgba(8,18,34,0.82);border:1px solid rgba(110,243,255,0.45);color:#dff6ff;padding:4px 9px;font-size:9px;letter-spacing:1.2px;cursor:pointer;';
        btn.onclick = function(){ window.RADA_BUS.emit('nav:fly', b.id); };
        bar.appendChild(btn);
      })(list[i]);
    }
  }
  window.RADA_BUS.on('bodies:updated', rebuildButtons);
  rebuildButtons(window.RADA_BUS.bodies || []);

  var loreBox = document.createElement('div');
  loreBox.style.cssText = 'position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:99975;max-width:620px;padding:10px 18px;border:1px solid rgba(110,243,255,0.45);background:rgba(5,12,24,0.88);color:#e6f6ff;font-size:10px;line-height:1.45;display:none;pointer-events:none;text-align:center;';
  document.body.appendChild(loreBox);
  var loreTimer = null;
  window.RADA_BUS.on('hud:lore', function(info){
    clearInterval(loreTimer);
    loreBox.style.display = 'block';
    loreBox.innerHTML = '<div style="color:#6ef3ff;font-weight:700;letter-spacing:1.5px;margin-bottom:4px;">' + info.title + '</div><div id="lore-t-body"></div>';
    var tgt = document.getElementById('lore-t-body'), idx = 0, txt = info.desc || '';
    loreTimer = setInterval(function(){
      if (!tgt || idx >= txt.length) { clearInterval(loreTimer); setTimeout(function(){ loreBox.style.display = 'none'; }, 7500); return; }
      tgt.textContent += txt[idx++];
    }, 18);
  });

  var hudHidden = false;
  function toggleHud(){
    hudHidden = !hudHidden;
    ['top-left','top-right','top-ether-zone','bottom-bar','modular-nav-hud'].forEach(function(id){
      var el = document.getElementById(id);
      if (el) el.style.display = hudHidden ? 'none' : '';
    });
  }
  window.addEventListener('keydown', function(e){
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && (e.code === 'KeyH' || e.code === 'Tab')) {
      e.preventDefault(); toggleHud();
    }
  });
})();