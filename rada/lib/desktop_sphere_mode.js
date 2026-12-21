(function(){
  if (!window.radaDesktop) return;
  var topRight = document.getElementById('top-right');
  if (!topRight) return;

  var btn = document.createElement('button');
  btn.textContent = 'В СФЕРУ';
  btn.title = 'Свернуть космос в летающую сферу поверх рабочего стола';
  btn.style.cssText = 'background:rgba(12,26,48,0.85);border:1px solid rgba(255,214,143,0.6);color:#ffd68f;padding:4px 7px;font-size:9px;letter-spacing:1px;cursor:pointer;margin-right:4px;';
  topRight.insertBefore(btn, topRight.firstChild);

  function collapseToSphere(){
    document.body.style.transition = 'transform 0.42s cubic-bezier(0.22,1,0.36,1), opacity 0.38s ease';
    document.body.style.transform = 'scale(0.06)';
    document.body.style.opacity = '0';
    setTimeout(function(){
      window.radaDesktop.collapseToSphere();
      setTimeout(function(){
        document.body.style.transition = 'none';
        document.body.style.transform = 'scale(1)';
        document.body.style.opacity = '1';
      }, 200);
    }, 380);
  }
  btn.onclick = collapseToSphere;
})();