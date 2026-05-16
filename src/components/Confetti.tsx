import { useEffect, useRef } from 'react';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number; color: string;
  life: number; max: number; rot: number; rotV: number;
}

interface ConfettiProps {
  active: boolean;
}

const COLORS = ['#c8ff00', '#ffffff', '#d4ff55', '#aaffaa', '#ffffa0', '#c8ff00'];

export default function Confetti({ active }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const cx = canvas.width * 0.62;
    const cy = canvas.height * 0.42;

    const origins = [[cx, cy], [cx - 160, cy + 40], [cx + 120, cy - 20]];
    const particles: Particle[] = [];

    for (const [ox, oy] of origins) {
      for (let j = 0; j < 28; j++) {
        const angle = (Math.random() * Math.PI * 1.4) - Math.PI * 1.1;
        const speed = Math.random() * 16 + 6;
        particles.push({
          x: ox, y: oy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3,
          w: Math.random() * 7 + 3,
          h: Math.random() * 4 + 2,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          life: 0,
          max: 75 + Math.random() * 50,
          rot: Math.random() * Math.PI * 2,
          rotV: (Math.random() - 0.5) * 0.22,
        });
      }
    }

    let rafId = 0;

    function tick() {
      ctx.clearRect(0, 0, canvas!.width, canvas!.height);
      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.vx *= 0.985;
        p.rot += p.rotV;
        p.life++;
        const alpha = Math.max(0, 1 - p.life / p.max);
        if (alpha <= 0) continue;
        alive = true;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (alive) rafId = requestAnimationFrame(tick);
    }

    tick();
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 90 }}
    />
  );
}
