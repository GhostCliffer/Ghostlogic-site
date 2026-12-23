(function(){
  var v = '?v=20261223_14';
  [
    'gui/ui/architect_panel/scroll_guard.js' + v,
    'gui/ui/architect_panel/panel.js' + v,
    'gui/ui/architect_panel/smart_net_logs.js' + v,
    'gui/ui/architect_panel/self_healer.js' + v,
    'gui/ui/architect_panel/js_guardian.js' + v,
    'gui/ui/architect_panel/live_hud_tools.js' + v
  ].forEach(function(src){
    var s = document.createElement('script');
    s.src = src;
    document.head.appendChild(s);
  });
})();
