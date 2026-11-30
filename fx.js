/* =========================================================
   fx.js — лёгкий параллакс фона + защита от тормозов
   ========================================================= */

(function () {
    'use strict';

    // Не делаем ничего, если пользователь отключил анимации
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Не делаем параллакс на тач-устройствах (телефоны/планшеты)
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouch) return;

    const body = document.body;
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let ticking = false;

    // Сила сдвига (в процентах). Маленькое число = еле заметный эффект
    const PARALLAX_STRENGTH = 1.5;

    document.addEventListener('mousemove', (e) => {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        // Нормализуем в диапазон [-1, 1]
        targetX = (e.clientX - cx) / cx;
        targetY = (e.clientY - cy) / cy;

        if (!ticking) {
            requestAnimationFrame(update);
            ticking = true;
        }
    });

    function update() {
        // Плавное приближение к цели (интерполяция)
        currentX += (targetX - currentX) * 0.08;
        currentY += (targetY - currentY) * 0.08;

        const shiftX = currentX * PARALLAX_STRENGTH;
        const shiftY = currentY * PARALLAX_STRENGTH;

        body.style.backgroundPosition = `calc(50% + ${shiftX}%) calc(50% + ${shiftY}%)`;

        // Продолжаем цикл только если мышь двигалась недавно
        if (Math.abs(targetX - currentX) > 0.001 || Math.abs(targetY - currentY) > 0.001) {
            requestAnimationFrame(update);
        } else {
            ticking = false;
        }
    }
})();