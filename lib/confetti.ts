'use client';

// High-performance canvas-based Flipkart-style party cracker / confetti burst
export function triggerCelebrationCrackers() {
  if (typeof window === 'undefined') return;

  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '999999';
  document.body.appendChild(canvas);

  const context = canvas.getContext('2d');
  if (!context) {
    canvas.remove();
    return;
  }
  const ctx = context;

  const dpr = window.devicePixelRatio || 1;
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.scale(dpr, dpr);

  // Vibrant Flipkart-style confetti palette (Golds, Cyans, Magentas, Bright Greens, Royal Blues)
  const colors = [
    '#00f2fe',
    '#4facfe',
    '#ffbd2e',
    '#ff5f56',
    '#27c93f',
    '#a855f7',
    '#ec4899',
    '#f59e0b',
    '#ffffff',
  ];

  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    angularVelocity: number;
    color: string;
    width: number;
    height: number;
    opacity: number;
    shape: 'rect' | 'circle' | 'ribbon';
    gravity: number;
    drag: number;
  }

  const particles: Particle[] = [];
  const particleCount = 200;

  // Two party cracker blast cannons: one from bottom-left, one from bottom-right, plus center burst
  const origins = [
    { x: width * 0.15, y: height * 0.85, angleSpread: Math.PI / 4, baseAngle: -Math.PI / 3 },
    { x: width * 0.85, y: height * 0.85, angleSpread: Math.PI / 4, baseAngle: (-2 * Math.PI) / 3 },
    { x: width * 0.5, y: height * 0.55, angleSpread: Math.PI * 2, baseAngle: 0 },
  ];

  origins.forEach((origin) => {
    const count = origin.x === width * 0.5 ? 80 : 60;
    for (let i = 0; i < count; i++) {
      const angle =
        origin.baseAngle + (Math.random() - 0.5) * origin.angleSpread;
      const speed = Math.random() * 18 + 12;
      const shapeType = Math.random() > 0.4 ? 'rect' : Math.random() > 0.5 ? 'circle' : 'ribbon';

      particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        angle: Math.random() * 360,
        angularVelocity: (Math.random() - 0.5) * 15,
        color: colors[Math.floor(Math.random() * colors.length)],
        width: Math.random() * 8 + 6,
        height: shapeType === 'ribbon' ? Math.random() * 16 + 12 : Math.random() * 8 + 6,
        opacity: 1,
        shape: shapeType,
        gravity: 0.35,
        drag: 0.985,
      });
    }
  });

  let animationFrameId: number;
  const startTime = Date.now();
  const maxDurationMs = 4500; // 4.5 seconds of cracker celebration

  function animate() {
    const elapsed = Date.now() - startTime;
    if (elapsed > maxDurationMs || particles.length === 0) {
      cancelAnimationFrame(animationFrameId);
      canvas.remove();
      return;
    }

    ctx?.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.angle += p.angularVelocity;

      // Start fade out after 2.5 seconds
      if (elapsed > 2500) {
        p.opacity = Math.max(0, 1 - (elapsed - 2500) / 2000);
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.angle * Math.PI) / 180);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;

      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.width / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
      }
      ctx.restore();

      // Remove particles off screen
      if (p.y > height + 50 || p.opacity <= 0) {
        particles.splice(i, 1);
      }
    }

    animationFrameId = requestAnimationFrame(animate);
  }

  animate();
}
