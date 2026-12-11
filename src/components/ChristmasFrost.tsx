import React, { useState, useEffect, useMemo } from 'react';

// Frosted snow edge shows only in December and the first days of January
export const isHolidaySeason = () => {
  const now = new Date();
  return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 5);
};

const FROST_H = 32;

// Builds ONE continuous snow edge for the full screen width (single layer, no repeating tile)
const buildFrostUrl = (W: number) => {
  const base = 4;
  const f = (n: number) => n.toFixed(1);

  // Seeded random so the snow shape is the same on every load
  let seed = 11;
  const rnd = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Mostly shallow drifts, some medium, and a few deep rounded lobes
  const pts: [number, number][] = [
    [0, base + 2],
    [10, base + 2],
  ];
  let x = 10;
  while (true) {
    x += 12 + rnd() * 20;
    if (x > W - 50) break;
    const r = rnd();
    if (r < 0.14) {
      const d = base + 11 + rnd() * 7;
      pts.push([x - 7, base + 5 + rnd() * 2], [x, d], [x + 7, base + 5 + rnd() * 2]);
      x += 7;
    } else if (r < 0.45) {
      pts.push([x, base + 6 + rnd() * 4]);
    } else {
      pts.push([x, base + 1.5 + rnd() * 3.5]);
    }
  }
  pts.push([W - 10, base + 2], [W, base + 2]);

  // Smooth outline through the points, one closed shape from the left edge to the right edge
  let d = `M0 0 L0 ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [cx, cy] = pts[i];
    const [nx, ny] = pts[i + 1];
    d += ` Q${f(cx)} ${f(cy)} ${f((cx + nx) / 2)} ${f((cy + ny) / 2)}`;
  }
  const last = pts[pts.length - 1];
  d += ` L${W} ${f(last[1])} L${W} 0 Z`;

  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${FROST_H}' viewBox='0 0 ${W} ${FROST_H}'>` +
    `<defs><linearGradient id='s' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='0' y2='${FROST_H}'>` +
    "<stop offset='0' stop-color='#FFFFFF'/>" +
    "<stop offset='0.5' stop-color='#EEF5FC'/>" +
    "<stop offset='1' stop-color='#C9DDF1'/>" +
    '</linearGradient></defs>' +
    `<path d='${d}' fill='url(#s)'/>` +
    '</svg>';

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
};

// Snow width follows the screen width (rounded up to 100px so it rarely regenerates)
const roundedWidth = () => Math.ceil(window.innerWidth / 100) * 100;

// The actual snow edge. Kept separate so its hooks only run when it is shown.
const FrostEdge: React.FC = () => {
  const [frostW, setFrostW] = useState(roundedWidth);
  const frostUrl = useMemo(() => buildFrostUrl(frostW), [frostW]);

  useEffect(() => {
    let raf = 0;
    const onResize = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setFrostW(roundedWidth()));
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-0 right-0 top-full overflow-hidden"
      style={{ height: FROST_H, marginTop: -1 }}
    >
      <style>{`
        @keyframes snowShimmer {
          0%   { background-position: 100% 0; }
          55%  { background-position: 0% 0; }
          100% { background-position: 0% 0; }
        }
        .snow-shimmer { animation: snowShimmer 9s linear infinite; }
        @media (prefers-reduced-motion: reduce) {
          .snow-shimmer { animation: none; opacity: 0; }
        }
      `}</style>

      {/* The snow itself */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: frostUrl,
          backgroundRepeat: 'no-repeat',
          backgroundSize: `${frostW}px ${FROST_H}px`,
        }}
      />

      {/* Shimmer: a soft light that sweeps along the snow, clipped to the snow shape */}
      <div
        className="snow-shimmer absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(100deg, rgba(255,255,255,0) 47%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 53%)',
          backgroundRepeat: 'no-repeat',
          backgroundSize: '500% 100%',
          WebkitMaskImage: frostUrl,
          maskImage: frostUrl,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: `${frostW}px ${FROST_H}px`,
          maskSize: `${frostW}px ${FROST_H}px`,
        }}
      />
    </div>
  );
};

/**
 * Christmas decoration: one continuous frosted snow edge with a soft shimmer.
 * Place it inside a positioned parent (e.g. a fixed/relative header); it hangs
 * just below the parent's bottom edge. Renders nothing outside the holiday season.
 */
export const ChristmasFrost: React.FC = () => {
  if (!isHolidaySeason()) return null;
  return <FrostEdge />;
};