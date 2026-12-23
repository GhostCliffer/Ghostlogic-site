(function(){
  var s1 = document.createElement('script');
  s1.src = 'gui/cursor/sprite_renderer/frames_data.js';
  s1.onload = function(){
    ['gui/cursor/blackhole_lens/lens.js', 'gui/cursor/sprite_renderer/renderer.js'].forEach(function(src){
      var s = document.createElement('script');
      s.src = src;
      document.head.appendChild(s);
    });
  };
  document.head.appendChild(s1);
})();
