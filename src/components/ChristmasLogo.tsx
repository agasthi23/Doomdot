import React from 'react';

// Christmas decoration shows only in December and the first days of January
export const isHolidaySeason = () => {
  const now = new Date();
  return now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 5);
};

interface XmasIdProps {
  uniqueId: string;
}

interface XmasBulbProps extends XmasIdProps {
  glow: boolean;
}

// Goes inside <defs>, right after the White Dot Glow filter
export const XmasGlowDefs: React.FC<XmasIdProps> = ({ uniqueId }) => (
  <>
    {/* Lime Ornament Glow (matches the D) */}
    <filter id={`ornament-glow-${uniqueId}`} x="-50%" y="-50%" width="200%" height="200%">
      <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#B8E351" floodOpacity="0.85" />
    </filter>
  </>
);

// Goes inside <defs>, right after the Acid Cyber Lime Gradient
export const XmasGradientDefs: React.FC<XmasIdProps> = ({ uniqueId }) => (
  <>
    {/* Lime Ornament Gradient (same lime tones as the D) */}
    <radialGradient id={`ornament-grad-${uniqueId}`} cx="35%" cy="30%" r="80%">
      <stop offset="0%" stopColor="#D8FF6A" />
      <stop offset="55%" stopColor="#B4E834" />
      <stop offset="100%" stopColor="#96D01E" />
    </radialGradient>

    {/* Santa Hat Red Gradient */}
    <linearGradient id={`hat-grad-${uniqueId}`} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#FF4040" />
      <stop offset="100%" stopColor="#D31219" />
    </linearGradient>
  </>
);

// Christmas: big, bold Santa hat on the "D" emblem only (not on the DOOMDOT text)
export const SantaHat: React.FC<XmasIdProps> = ({ uniqueId }) => (
  <g transform="translate(38 28) rotate(-10)">
    {/* Red hat body with the tip drooping to the right */}
    <path
      d="M -24 -2 C -24 -20 -12 -33 6 -35 C 18 -36 27 -31 31 -23 L 22 -2 Z"
      fill={`url(#hat-grad-${uniqueId})`}
      stroke="#050a02"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Thick white fur band */}
    <rect
      x="-30"
      y="-7"
      width="60"
      height="14"
      rx="7"
      fill="#FFFFFF"
      stroke="#050a02"
      strokeWidth="1.6"
    />
    {/* Big white pom-pom */}
    <circle cx="32" cy="-21" r="7.5" fill="#FFFFFF" stroke="#050a02" strokeWidth="1.6" />
  </g>
);

// The Dot as a lime Christmas bulb (replaces the white dot in the holiday season)
export const XmasBulb: React.FC<XmasBulbProps> = ({ uniqueId, glow }) => (
  <g>
    {/* Hanging loop */}
    <circle cx="84" cy="52.5" r="2.6" stroke="#F5C542" strokeWidth="1.6" fill="none" />
    {/* Gold cap */}
    <rect x="79.5" y="55" width="9" height="5" rx="1.5" fill="#F5C542" />
    {/* Bulb ball (same lime as the D) */}
    <circle
      cx="84"
      cy="69"
      r="10.5"
      fill={`url(#ornament-grad-${uniqueId})`}
      filter={glow ? `url(#ornament-glow-${uniqueId})` : undefined}
    />
    {/* Shine highlight */}
    <ellipse
      cx="80"
      cy="65"
      rx="3.4"
      ry="2.2"
      fill="#FFFFFF"
      opacity="0.85"
      transform="rotate(-35 80 65)"
    />
  </g>
);