/* =========================================================
   ghostlogic.dev — эффекты главного экрана
   Без библиотек. Можно править цифры в комментариях.
   ========================================================= */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- 1. Параллакс: фон и свет чуть сдвигаются за мышью ---- */
  var bg = document.querySelector("[data-parallax]");
  var glow = document.querySelector('[data-parallax="2"]');
  if (!reduce && bg) {
    var mx = 0, my = 0, tx = 0, ty = 0;
    window.addEventListener("mousemove", function (e) {
      mx = (e.clientX / window.innerWidth - 0.5);
      my = (e.clientY / window.innerHeight - 0.5);
    });
    (function loop() {
      tx += (mx - tx) * 0.05;
      ty += (my - ty) * 0.05;
      bg.style.transform = "scale(1.06) translate(" + (-tx * 18) + "px," + (-ty * 12) + "px)";
      if (glow) glow.style.marginLeft = (tx * 30) + "px";
      requestAnimationFrame(loop);
    })();
  }

  /* ---- 2. Случайные «вспышки» фонарика ---- */
  if (!reduce && glow) {
    setInterval(function () {
      if (Math.random() < 0.25) {
        glow.classList.add("surge");
        setTimeout(function () { glow.classList.remove("surge"); }, 350);
      }
    }, 2600);
  }

  /* ---- 3. Появление секций при скролле ---- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* ---- 4. Тост‑«шёпот» ---- */
  var toast = document.getElementById("toast");
  var toastTimer;
  function whisper(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 3200);
  }

  /* ---- 5. «Ложные следы» в лесу ---- */
  document.querySelectorAll(".ghost-spot").forEach(function (spot) {
    spot.addEventListener("click", function () {
      whisper(spot.getAttribute("data-whisper") || "Ничего. Или ты уверен?");
    });
  });

  /* ---- 6. Камень Первых: клик «оживляет» имена ---- */
  var monument = document.getElementById("monument");
  var names = document.getElementById("names");
  if (monument && names) {
    function toggle() {
      var lit = monument.classList.toggle("lit");
      names.hidden = !lit;
      if (lit) whisper("Камень вспомнил.");
    }
    monument.addEventListener("click", toggle);
    monument.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  }

  /* ---- 7. Кнопка «В желаемое» ---- */
  ["wishlistBtn", "wishlistBtn2"].forEach(function (id) {
    var b = document.getElementById(id);
    if (b) b.addEventListener("click", function () {
      whisper("Ты в списке первых из первых. Камень запомнит.");
    });
  });

  /* ---- 8. Год в подвале ---- */
  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();

  /* ---- 9. Пасхалка для детективов в консоли ---- */
  try {
    console.log("%c◈ ghostlogic.dev", "font:700 22px serif;color:#e9d9a8");
    console.log("%cЕсли ты читаешь это — ты уже один из первых. Ищи Камень.", "color:#9b968a;font-style:italic");
  } catch (e) {}
})();