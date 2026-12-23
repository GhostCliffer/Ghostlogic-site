(function(){
  ['gui/cursor/blackhole_lens/lens.js', 'gui/cursor/sprite_renderer/renderer.js'].forEach(function(src){
    var s = document.createElement('script');
    s.src = src;
    document.head.appendChild(s);
  });
})();
