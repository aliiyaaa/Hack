import { useEffect, useRef } from 'react';
import styles from './Mirror.module.css';

export type MirrorPhase = 'idle' | 'shattering' | 'loading' | 'rebuilding';

interface MirrorProps {
  phase?: MirrorPhase;
  size?: 'default' | 'small';
}

// Precomputed 12 triangular shards (clockwise from 12 o'clock)
const SHARD_COUNT = 14;
const SHARDS = Array.from({ length: SHARD_COUNT }, (_, i) => {
  const n = SHARD_COUNT;
  const a1 = (i / n) * Math.PI * 2 - Math.PI / 2;
  const a2 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
  const mid = (a1 + a2) / 2;
  const x1 = (50 + 50 * Math.cos(a1)).toFixed(1);
  const y1 = (50 + 50 * Math.sin(a1)).toFixed(1);
  const x2 = (50 + 50 * Math.cos(a2)).toFixed(1);
  const y2 = (50 + 50 * Math.sin(a2)).toFixed(1);
  // Alternate large/small throw distances for chaotic feel
  const dist = i % 2 === 0 ? 240 : 170;
  const rots = [-72, -28, 28, 72, -50, 50];
  return {
    clip: `polygon(50% 50%, ${x1}% ${y1}%, ${x2}% ${y2}%)`,
    tx: `${Math.round(Math.cos(mid) * dist)}px`,
    ty: `${Math.round(Math.sin(mid) * dist)}px`,
    rot: `${rots[i % rots.length]}deg`,
    delay: `${Math.round((i / n) * 120)}ms`,
  };
});

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; sz: number; hue: number; a: number;
}

export default function Mirror({ phase = 'idle', size = 'default' }: MirrorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef({ speedMul: 1, pullMul: 0, parts: [] as Particle[], running: true });

  useEffect(() => {
    const s = stateRef.current;
    if      (phase === 'shattering') { s.speedMul = 7.0; s.pullMul = -1.2; }
    else if (phase === 'loading')    { s.speedMul = 4.5; s.pullMul = 2.2;  }
    else if (phase === 'rebuilding') { s.speedMul = 3.0; s.pullMul = 1.1;  }
    else                             { s.speedMul = 1;   s.pullMul = 0;    }
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const s = stateRef.current;
    s.running = true;
    let w = 0, h = 0, dpr = 1, rafId = 0;

    function resize() {
      const r = canvas!.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas!.width = r.width * dpr;
      canvas!.height = r.height * dpr;
      w = r.width; h = r.height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      spawn();
    }

    function newPart(rand: boolean): Particle {
      const ang = Math.random() * Math.PI * 2;
      const r = (rand ? Math.random() : 1) * Math.max(w, h) * 0.6 + 80;
      return {
        x: w / 2 + Math.cos(ang) * r, y: h / 2 + Math.sin(ang) * r,
        vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3,
        life: 0, max: 200 + Math.random() * 200,
        sz: Math.random() * 1.4 + .3,
        hue: 68 + Math.random() * 28,
        a: Math.random() * .7 + .2,
      };
    }

    function spawn() {
      s.parts = Array.from({ length: 100 }, () => newPart(true));
    }

    function tick() {
      if (!s.running) return;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h * .42;
      for (let i = 0; i < s.parts.length; i++) {
        const p = s.parts[i];
        const dx = cx - p.x, dy = cy - p.y;
        const d = Math.hypot(dx, dy) + .001;
        const pull = 0.0008 + s.pullMul * 0.014;
        p.vx += (dx / d) * pull; p.vy += (dy / d) * pull;
        p.vx *= .985; p.vy *= .985;
        p.x += p.vx * s.speedMul; p.y += p.vy * s.speedMul;
        p.life++;
        const alpha = p.a * (1 - p.life / p.max);
        if (alpha <= 0 || (s.pullMul > 0 && d < 28) || p.life > p.max) {
          s.parts[i] = newPart(false); continue;
        }
        ctx.beginPath();
        ctx.fillStyle = `hsla(${p.hue},95%,55%,${alpha})`;
        ctx.arc(p.x, p.y, p.sz, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(tick);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize(); tick();
    return () => { s.running = false; cancelAnimationFrame(rafId); ro.disconnect(); };
  }, []);

  const ORBITS = [
    { r: 58, speed: 18, size: 2.5, delay: '0s' },
    { r: 70, speed: 28, size: 2, delay: '-6s' },
    { r: 80, speed: 38, size: 1.5, delay: '-14s' },
    { r: 88, speed: 50, size: 2, delay: '-22s' },
    { r: 75, speed: 22, size: 1.5, delay: '-10s' },
  ];

  return (
    <div className={`${styles.mirror} ${styles[phase] ?? ''} ${size === 'small' ? styles.small : ''}`}>
      <canvas ref={canvasRef} className={styles.canvas} />

      {/* orbital particles */}
      {size !== 'small' && (
        <div className={styles.orbits} aria-hidden="true">
          {ORBITS.map((o, i) => (
            <div
              key={i}
              className={styles.orbit}
              style={{
                '--orbit-r': `${o.r}%`,
                '--orbit-speed': `${o.speed}s`,
                '--orbit-size': `${o.size}px`,
                animationDelay: o.delay,
              } as React.CSSProperties}
            />
          ))}
        </div>
      )}

      {/* shatter shards — only visible during shattering / rebuilding */}
      <div className={styles.shards}>
        {SHARDS.map((sh, i) => (
          <div
            key={i}
            className={styles.shard}
            style={{
              '--clip': sh.clip,
              '--tx': sh.tx,
              '--ty': sh.ty,
              '--rot': sh.rot,
              '--delay': sh.delay,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* base mirror surfaces */}
      <div className={styles.mirrorBase}>
        <div className={styles.rim} />
        <div className={styles.glass} />
        <div className={styles.core} />
      </div>
    </div>
  );
}
