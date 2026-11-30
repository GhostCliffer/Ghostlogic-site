// fx.js — живые эффекты для ghostlogic.dev

document.addEventListener('DOMContentLoaded', () => {

    // 1. Мерцание "фонарика" у камня — случайные всполохи
    const stone = document.getElementById('stone');
    if (stone) {
        const glow = stone.querySelector('.stone-glow');
        const flicker = () => {
            const intensity = 0.3 + Math.random() * 0.7;
            const duration = 200 + Math.random() * 600;
            glow.style.transition = `opacity ${duration}ms ease`;
            glow.style.opacity = intensity;
            setTimeout(flicker, 800 + Math.random() * 2500);
        };
        flicker();
    }

    // 2. Параллакс тумана при движении мыши
    const fog1 = document.querySelector('.fog-layer-1');
    const fog2 = document.querySelector('.fog-layer-2');
    let mouseX = 0, mouseY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    const parallaxLoop = () => {
        if (fog1) {
            fog1.style.transform = `translate(${mouseX * 20}px, ${mouseY * 15}px)`;
        }
        if (fog2) {
            fog2.style.transform = `translate(${-mouseX * 15}px, ${-mouseY * 10}px)`;
        }
        requestAnimationFrame(parallaxLoop);
    };
    parallaxLoop();

    // 3. Плавное появление секций при скролле
    const observerOptions = {
        threshold: 0.15,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    document.querySelectorAll('.phil-card, .project-card').forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
        observer.observe(el);
    });

    // 4. Клик по камню — плавный скролл к секции (если добавишь позже)
    if (stone) {
        stone.addEventListener('click', () => {
            const target = document.getElementById('stone');
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        });
    }

    // 5. Лёгкое "дыхание" заголовка — едва заметное изменение прозрачности
    const title = document.querySelector('.hero-title em');
    if (title) {
        let phase = 0;
        const breathe = () => {
            phase += 0.02;
            const glow = 0.6 + Math.sin(phase) * 0.4;
            title.style.textShadow = `0 0 ${20 + glow * 20}px rgba(201, 185, 122, ${glow * 0.5})`;
            requestAnimationFrame(breathe);
        };
        breathe();
    }

});