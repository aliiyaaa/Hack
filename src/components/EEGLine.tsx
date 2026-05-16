import { useEffect, useRef } from 'react';
import styles from './EEGLine.module.css';

interface EEGLineProps {
  active?: boolean;
  intensity?: number; // 0–1, drives amplitude
}

export default function EEGLine({ active = false, intensity = 0.3 }: EEGLineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const intensityRef = useRef(intensity);

  useEffect(() => { activeRef.current = active; }, [active]);
  useEffect(() => { intensityRef.current = intensity; }, [intensity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    let t = 0;
    let rafId = 0;
    let running = true;

    function resize() {
      const parent = canvas!.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = 56;
      canvas!.style.width = w + 'px';
      canvas!.style.height = h + 'px';
      canvas!.width = w * dpr;
      canvas!.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function getY(xFrac: number, time: number, amp: number): number {
      // Alpha wave (slow, large)
      const alpha = Math.sin(xFrac * Math.PI * 3.2 + time * 1.4) * (8 * amp);
      // Beta wave (fast, small)
      const beta = Math.sin(xFrac * Math.PI * 18 + time * 5.5) * (2.5 * amp);
      // Theta wave (medium)
      const theta = Math.cos(xFrac * Math.PI * 7.5 + time * 0.9) * (5 * amp);
      // Moving spike (travels left to right every ~3 sec)
      const spikePos = (time * 0.12) % 1.0;
      const spikeDist = Math.abs(xFrac - spikePos);
      const spike = spikeDist < 0.025
        ? Math.exp(-spikeDist * 500) * (22 * amp)
        : 0;
      return alpha + beta + theta + spike;
    }

    function draw() {
      if (!running) return;
      const w = canvas!.clientWidth;
      const h = canvas!.clientHeight;
      if (w === 0) { rafId = requestAnimationFrame(draw); return; }
      ctx.clearRect(0, 0, w, h);

      const isActive = activeRef.current;
      const raw = intensityRef.current;
      const amp = 0.25 + raw * 0.75 + (isActive ? 0.4 : 0);
      const speed = isActive ? 3.5 : 1.8;
      const alpha = isActive ? 0.85 : 0.38 + raw * 0.25;

      // Gradient along the line
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, `rgba(200,255,0,0)`);
      grad.addColorStop(0.1, `rgba(200,255,0,${alpha})`);
      grad.addColorStop(0.9, `rgba(200,255,0,${alpha})`);
      grad.addColorStop(1, `rgba(200,255,0,0)`);

      ctx.beginPath();
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.shadowBlur = isActive ? 10 : 5;
      ctx.shadowColor = `rgba(200,255,0,${alpha * 0.6})`;

      const STEPS = 240;
      const cy = h / 2;
      for (let i = 0; i <= STEPS; i++) {
        const xFrac = i / STEPS;
        const x = xFrac * w;
        const y = cy + getY(xFrac, t, amp);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();

      t += 0.016 * speed;
      rafId = requestAnimationFrame(draw);
    }

    resize();
    draw();

    const ro = new ResizeObserver(resize);
    const parent = canvas.parentElement;
    if (parent) ro.observe(parent);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.canvas} />;
}
