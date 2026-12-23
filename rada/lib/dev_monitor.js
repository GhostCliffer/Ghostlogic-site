(function(){
  ['gui/ui/architect_panel/scroll_guard.js', 'gui/ui/architect_panel/panel.js'].forEach(function(src){
    var s = document.createElement('script');
    s.src = src;
    document.head.appendChild(s);
  });
})();
