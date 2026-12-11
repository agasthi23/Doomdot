import React, { useEffect, useRef } from 'react';

interface SnowFallProps {
  /** 1 = default amount, 0.5 = lighter, 2 = heavier */
  density?: number;
  /** Share of flakes drawn as detailed snowflakes (0 to 1). 0 = round dots only. */
  crystalRatio?: number;
  /** Size multiplier for the detailed snowflakes. 1 = default, 1.3 = bigger. */
  crystalSize?: number;
  /** Pixels from the top of the screen where the snow starts (e.g. the navbar height). */
  topOffset?: number;
}

interface Flake {
  x: number;
  y: number;
  /** Dot radius, or half of the snowflake size */
  r: number;
  size: number;
  speed: number;
  sway: number;
  phase: number;
  opacity: number;
  crystal: boolean;
  sprite: number;
  rot: number;
  spin: number;
}

const SPRITE = 64;
const VARIANTS = 4;
const COLORS = ['#FFFFFF', '#CFEAFF'];

// Draws one snowflake design once on a small hidden canvas; it is reused for every flake
const makeSprite = (variant: number, color: string): HTMLCanvasElement => {
  const c = document.createElement('canvas');
  c.width = SPRITE;
  c.height = SPRITE;
  const g = c.getContext('2d')!;
  const R = SPRITE / 2 - 3;

  g.translate(SPRITE / 2, SPRITE / 2);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = 3;

  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * Math.PI) / 3);
    g.beginPath();
    g.moveTo(0, 0);

    if (variant === 0) {
      // Classic branched crystal
      g.lineTo(0, -R);
      for (const [p, l] of [[0.38, 0.3], [0.66, 0.22]]) {
        const y = -R * p;
        const b = R * l;
        g.moveTo(-b, y - b);
        g.lineTo(0, y);
        g.lineTo(b, y - b);
      }
    } else if (variant === 1) {
      // Star with diamond tips
      g.lineTo(0, -R * 0.78);
      g.moveTo(0, -R * 0.78);
      g.lineTo(R * 0.14, -R * 0.89);
      g.lineTo(0, -R);
      g.lineTo(-R * 0.14, -R * 0.89);
      g.closePath();
      const y = -R * 0.42;
      g.moveTo(-R * 0.2, y - R * 0.2);
      g.lineTo(0, y);
      g.lineTo(R * 0.2, y - R * 0.2);
    } else if (variant === 2) {
      // Icon style with V branches and round ends
      g.lineTo(0, -R * 0.88);
      const y = -R * 0.52;
      g.moveTo(-R * 0.26, y - R * 0.26);
      g.lineTo(0, y);
      g.lineTo(R * 0.26, y - R * 0.26);
      g.moveTo(R * 0.12, -R * 0.88);
      g.arc(0, -R * 0.88, R * 0.12, 0, Math.PI * 2);
    } else {
      // Short arms inside a hexagon ring
      g.lineTo(0, -R);
      const y = -R * 0.72;
      g.moveTo(-R * 0.18, y - R * 0.18);
      g.lineTo(0, y);
      g.lineTo(R * 0.18, y - R * 0.18);
    }

    g.stroke();
    g.restore();
  }

  if (variant === 3) {
    g.lineWidth = 2.4;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      const x = Math.cos(a) * R * 0.46;
      const y = Math.sin(a) * R * 0.46;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    g.stroke();
  }

  // Center dot
  g.beginPath();
  g.arc(0, 0, 3.4, 0, Math.PI * 2);
  g.fill();

  return c;
};

export const SnowFall: React.FC<SnowFallProps> = ({
  density = 1,
  crystalRatio = 0.3,
  crystalSize = 1,
  topOffset = 0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const sprites: HTMLCanvasElement[] = [];
    for (const color of COLORS) {
      for (let v = 0; v < VARIANTS; v++) sprites.push(makeSprite(v, color));
    }

    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let flakes: Flake[] = [];

    const makeFlake = (randomY: boolean): Flake => {
      const crystal = Math.random() < crystalRatio;
      const size = (Math.random() * 12 + 10) * crystalSize; // snowflake size in px
      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -24,
        r: crystal ? size / 2 : Math.random() * 2.5 + 0.8,
        size,
        // Snowflakes fall slower than the round dots
        speed: crystal ? Math.random() * 0.6 + 0.3 : Math.random() * 0.9 + 0.4,
        sway: Math.random() * 0.6 + 0.2,
        phase: Math.random() * Math.PI * 2,
        opacity: crystal ? Math.random() * 0.35 + 0.6 : Math.random() * 0.5 + 0.4,
        crystal,
        sprite: Math.floor(Math.random() * sprites.length),
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.02,
      };
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = Math.max(window.innerHeight - topOffset, 1); // snow area starts below the navbar
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const count = Math.min(220, Math.floor(((w * h) / 12000) * density));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    };

    const tick = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#fff';

      for (const f of flakes) {
        f.y += f.speed;
        f.x += Math.sin(t / 1000 + f.phase) * f.sway;
        f.rot += f.spin;

        const margin = f.crystal ? f.size : 12;
        if (f.y > h + margin || f.x < -margin || f.x > w + margin) {
          Object.assign(f, makeFlake(false));
        }

        ctx.globalAlpha = f.opacity;
        if (f.crystal) {
          const cos = Math.cos(f.rot) * dpr;
          const sin = Math.sin(f.rot) * dpr;
          ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr);
          ctx.drawImage(sprites[f.sprite], -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [density, crystalRatio, crystalSize, topOffset]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed left-0 z-40 pointer-events-none"
      style={{ top: topOffset }}
    />
  );
};