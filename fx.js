// 1. ЖИВЫЕ СТЕКАЮЩИЕ КРОВОПОДТЁКИ С БУКВ
const dripsContainer = document.getElementById('drips-container');

function spawnBloodDrip() {
  if (!dripsContainer) return;

  const drop = document.createElement('div');
  drop.classList.add('blood-drop');

  // Случайная позиция вдоль ширины логотипа (от 4% до 94%)
  const leftPercent = 4 + Math.random() * 90;
  // Случайная толщина и длина капли
  const width = 5 + Math.random() * 7;
  const height = 14 + Math.random() * 16;
  // Случайная скорость стекания (от 3.5 до 6.5 секунд)
  const duration = 3.5 + Math.random() * 3;

  drop.style.left = `${leftPercent}%`;
  drop.style.width = `${width}px`;
  drop.style.height = `${height}px`;
  drop.style.animationDuration = `${duration}s`;

  dripsContainer.appendChild(drop);

  // Удаляем элемент после завершения падения, чтобы не грузить память
  setTimeout(() => {
    drop.remove();
  }, duration * 1000);
}

// Запускаем образование новых капель каждые 650 миллисекунд
setInterval(spawnBloodDrip, 650);
// Первая пара капель сразу при открытии
spawnBloodDrip();
setTimeout(spawnBloodDrip, 300);


// 2. ЖИВОЙ ФОН: ПЛЫВУЩИЙ ТУМАН И СВЕТЛЯЧКИ
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

let width, height;
function resize() {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// Частицы тумана (мягкие полупрозрачные облака)
const fogClouds = [];
for (let i = 0; i < 14; i++) {
  fogClouds.push({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 250 + Math.random() * 350,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.15,
    alpha: 0.03 + Math.random() * 0.04
  });
}

// Светлячки / лесные огоньки
const fireflies = [];
for (let i = 0; i < 45; i++) {
  fireflies.push({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: 1.2 + Math.random() * 2.2,
    vx: (Math.random() - 0.5) * 0.6,
    vy: -0.2 - Math.random() * 0.5, // слегка тянутся вверх
    phase: Math.random() * Math.PI * 2,
    speed: 0.02 + Math.random() * 0.03,
    // Часть огоньков тёплые золотистые, часть мистические бледно-бирюзовые
    color: Math.random() > 0.3 ? '255, 210, 110' : '130, 220, 210'
  });
}

function animate() {
  // Глубокий ночной фон
  ctx.fillStyle = '#050508';
  ctx.fillRect(0, 0, width, height);

  // Отрисовка тумана
  for (const cloud of fogClouds) {
    cloud.x += cloud.vx;
    cloud.y += cloud.vy;

    if (cloud.x - cloud.radius > width) cloud.x = -cloud.radius;
    if (cloud.x + cloud.radius < 0) cloud.x = width + cloud.radius;
    if (cloud.y - cloud.radius > height) cloud.y = -cloud.radius;
    if (cloud.y + cloud.radius < 0) cloud.y = height + cloud.radius;

    const grad = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.radius);
    grad.addColorStop(0, `rgba(38, 42, 58, ${cloud.alpha})`);
    grad.addColorStop(1, 'rgba(5, 5, 8, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cloud.x, cloud.y, cloud.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Отрисовка светлячков
  for (const fly of fireflies) {
    fly.phase += fly.speed;
    fly.x += fly.vx + Math.sin(fly.phase) * 0.35;
    fly.y += fly.vy;

    // Возвращаем светлячка, если улетел за край экрана
    if (fly.y < -20) {
      fly.y = height + 20;
      fly.x = Math.random() * width;
    }
    if (fly.x < -20) fly.x = width + 20;
    if (fly.x > width + 20) fly.x = -20;

    // Плавное мерцание
    const glowAlpha = 0.25 + ((Math.sin(fly.phase) + 1) / 2) * 0.75;

    // Ореол свечения
    const glow = ctx.createRadialGradient(fly.x, fly.y, 0, fly.x, fly.y, fly.radius * 7);
    glow.addColorStop(0, `rgba(${fly.color}, ${glowAlpha * 0.8})`);
    glow.addColorStop(0.4, `rgba(${fly.color}, ${glowAlpha * 0.25})`);
    glow.addColorStop(1, `rgba(${fly.color}, 0)`);

    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, fly.radius * 7, 0, Math.PI * 2);
    ctx.fill();

    // Яркое ядро огонька
    ctx.fillStyle = `rgba(255, 255, 255, ${glowAlpha})`;
    ctx.beginPath();
    ctx.arc(fly.x, fly.y, fly.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  }

  requestAnimationFrame(animate);
}

animate();