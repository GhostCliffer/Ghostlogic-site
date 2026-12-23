(function(){
  if (window._radaScrollGuardOk) return;
  window._radaScrollGuardOk = true;
  var origAdd = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function(type, listener, options){
    if (type === 'wheel' && typeof listener === 'function') {
      var wrapped = function(e){
        var p = document.getElementById('arch-panel');
        if (p && p.style.display === 'flex') return;
        return listener.call(this, e);
      };
      return origAdd.call(this, type, wrapped, options);
    }
    return origAdd.call(this, type, listener, options);
  };
  var origPrevent = WheelEvent.prototype.preventDefault;
  WheelEvent.prototype.preventDefault = function(){
    var p = document.getElementById('arch-panel');
    if (p && p.style.display === 'flex') return;
    return origPrevent.apply(this, arguments);
  };
})();
