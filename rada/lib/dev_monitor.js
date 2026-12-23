(function(){
  var v = '?v=20261223';
  ['gui/ui/architect_panel/scroll_guard.js' + v, 'gui/ui/architect_panel/panel.js' + v].forEach(function(src){
    var s = document.createElement('script');
    s.src = src;
    document.head.appendChild(s);
  });
})();
