(function(){
  var isApk = Boolean(window.Capacitor);
  var isMobile = isApk || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  window.RADA_ENV = { isMobile: isMobile, isDesktop: !isMobile, isApk: isApk };
})();
