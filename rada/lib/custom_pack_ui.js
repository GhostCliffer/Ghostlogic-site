(function(){
  ['gui/ui/pack_showcase/showcase.js', 'gui/ui/architect_presence/presence.js'].forEach(function(src){
    var s = document.createElement('script');
    s.src = src;
    document.head.appendChild(s);
  });
})();
