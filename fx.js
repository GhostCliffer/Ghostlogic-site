(function() {
  var glow = document.querySelector('.glow');
  
  // Случайные вспышки фонарика
  setInterval(function() {
    if (Math.random() < 0.3 && glow) {
      glow.style.animationDuration = '0.3s';
      setTimeout(function() {
        glow.style.animationDuration = '4s';
      }, 300);
    }
  }, 2500);
})();