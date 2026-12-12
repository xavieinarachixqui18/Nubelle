import React from 'react';

interface PixelHeartProps {
  color?: string;
  size?: number;
  className?: string;
}

/** Crisp 9x8 pixel-art mini heart used in the rainbow arch and window title bar */
export const MiniPixelHeart: React.FC<PixelHeartProps> = ({
  color = '#ff4b6e',
  size = 20,
  className = '',
}) => (
  <svg
    width={size}
    height={Math.round((size * 8) / 9)}
    viewBox="0 0 9 8"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <path
      fill={color}
      d="M1 0h2v1h1v1h1V1h1V0h2v1h1v3H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V1h1V0z"
    />
  </svg>
);

const RAINBOW_BANDS = [
  '#ff2f4f', // Red
  '#ff8a1f', // Orange
  '#ffe438', // Yellow
  '#6be23b', // Green
  '#2d9cff', // Blue
  '#9547ff', // Violet
];

/** Iconic black-outlined 15x13 Rainbow Pixel Heart with flowing rainbow colors */
export const RainbowPixelHeart: React.FC<{
  size?: number;
  className?: string;
  animated?: boolean;
  boosted?: boolean;
}> = ({ size = 104, className = '', animated = true, boosted = false }) => {
  const [shift, setShift] = React.useState(0);

  React.useEffect(() => {
    if (!animated) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const interval = window.setInterval(
      () => {
        setShift((prev) => (prev + 1) % RAINBOW_BANDS.length);
      },
      boosted ? 120 : 260
    );
    return () => window.clearInterval(interval);
  }, [animated, boosted]);

  const bandColor = (index: number) =>
    RAINBOW_BANDS[(index + shift) % RAINBOW_BANDS.length];

  return (
    <svg
      width={size}
      height={Math.round((size * 13) / 15)}
      viewBox="0 0 15 13"
      shapeRendering="crispEdges"
      className={className}
      aria-label="Corazón pixel arcoíris"
    >
      {/* Black pixel border */}
      <path
        fill="#1b141a"
        d="M2 0h4v1h1v1h1V1h1V0h4v1h1v1h1v4h-1v2h-1v1h-1v1h-1v1H9v1H8v1H7v-1H6v-1H5v-1H4V9H3V8H2V6H1V2h1V1h0V0z"
      />
      {/* Band 1 */}
      <path
        fill={bandColor(0)}
        className="transition-colors duration-200"
        d="M2 1h4v1H2V1zm7 0h4v1H9V1zM1 2h6v1H1V2zm7 0h6v1H8V2z"
      />
      {/* Band 2 */}
      <path
        fill={bandColor(1)}
        className="transition-colors duration-200"
        d="M1 3h13v2H1V3z"
      />
      {/* Band 3 */}
      <path
        fill={bandColor(2)}
        className="transition-colors duration-200"
        d="M2 5h11v2H2V5z"
      />
      {/* Band 4 */}
      <path
        fill={bandColor(3)}
        className="transition-colors duration-200"
        d="M3 7h9v2H3V7z"
      />
      {/* Band 5 */}
      <path
        fill={bandColor(4)}
        className="transition-colors duration-200"
        d="M5 9h5v2H5V9z"
      />
      {/* Band 6 */}
      <path
        fill={bandColor(5)}
        className="transition-colors duration-200"
        d="M7 11h1v1H7v-1z"
      />
      {/* White shine highlight */}
      <path fill="#ffffff" d="M3 2h1v1H3V2zM2 3h1v1H2V3z" />
    </svg>
  );
};

/** Crisp pixel-art rainbow star (11x11) with multi-band rainbow fill & white twinkle core */
export const RainbowPixelStar: React.FC<{
  size?: number;
  colorOffset?: number;
  className?: string;
}> = ({ size = 28, colorOffset = 0, className = '' }) => {
  const c = (idx: number) =>
    RAINBOW_BANDS[(idx + colorOffset) % RAINBOW_BANDS.length];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 11 11"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Top tip */}
      <path fill={c(0)} d="M5 0h1v2H5V0zM4 2h3v1H4V2z" />
      {/* Upper arms */}
      <path fill={c(1)} d="M0 3h11v1H0V3zM1 4h9v1H1V4z" />
      {/* Center */}
      <path fill={c(2)} d="M2 5h7v1H2V5z" />
      {/* Lower body */}
      <path fill={c(3)} d="M3 6h5v1H3V6z" />
      {/* Legs */}
      <path fill={c(4)} d="M2 7h3v1H2V7zm4 0h3v1H6V7z" />
      <path fill={c(5)} d="M1 8h2v2H1V8zm7 0h2v2H8V8z" />
      {/* White sparkle center */}
      <path fill="#ffffff" d="M5 4h1v2H5V4zM4 5h3v1H4V5z" />
    </svg>
  );
};

interface PopStarSlot {
  id: number;
  top: string;
  left: string;
  size: number;
  delay: number;
  duration: number;
  colorOffset: number;
}

const RAINBOW_STAR_SLOTS: PopStarSlot[] = [
  { id: 1, top: '7%', left: '54%', size: 22, delay: 0, duration: 2.6, colorOffset: 0 },
  { id: 2, top: '12%', left: '78%', size: 28, delay: 0.7, duration: 3.1, colorOffset: 2 },
  { id: 3, top: '23%', left: '63%', size: 20, delay: 1.4, duration: 2.4, colorOffset: 4 },
  { id: 4, top: '28%', left: '84%', size: 26, delay: 0.3, duration: 2.9, colorOffset: 1 },
  { id: 5, top: '39%', left: '8%', size: 24, delay: 1.1, duration: 2.7, colorOffset: 3 },
  { id: 6, top: '46%', left: '86%', size: 22, delay: 1.9, duration: 2.5, colorOffset: 5 },
  { id: 7, top: '58%', left: '10%', size: 28, delay: 0.5, duration: 3.0, colorOffset: 2 },
  { id: 8, top: '63%', left: '81%', size: 24, delay: 1.6, duration: 2.8, colorOffset: 0 },
  { id: 9, top: '73%', left: '18%', size: 22, delay: 0.9, duration: 2.4, colorOffset: 4 },
  { id: 10, top: '75%', left: '72%', size: 28, delay: 2.1, duration: 3.2, colorOffset: 1 },
  { id: 11, top: '86%', left: '28%', size: 24, delay: 0.2, duration: 2.7, colorOffset: 5 },
  { id: 12, top: '84%', left: '62%', size: 20, delay: 1.3, duration: 2.5, colorOffset: 3 },
  { id: 13, top: '91%', left: '46%', size: 26, delay: 1.8, duration: 2.9, colorOffset: 2 },
  { id: 14, top: '49%', left: '16%', size: 18, delay: 2.4, duration: 2.3, colorOffset: 1 },
];

/** Appearing & disappearing rainbow pixel stars floating across the screen */
export const RainbowAppearingStars: React.FC = () => {
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setTick((t) => (t + 1) % 6);
    }, 650);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-[5]"
      aria-hidden="true"
    >
      {RAINBOW_STAR_SLOTS.map((star) => (
        <div
          key={star.id}
          style={{
            top: star.top,
            left: star.left,
            animationDelay: `${star.delay}s`,
            animationDuration: `${star.duration}s`,
          }}
          className="absolute animate-rainbow-pop"
        >
          <RainbowPixelStar
            size={star.size}
            colorOffset={star.colorOffset + tick}
          />
        </div>
      ))}
    </div>
  );
};

/** Crisp pixel hand pointer cursor hovering over the OK button */
export const PixelHandCursor: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    width="52"
    height="56"
    viewBox="0 0 18 20"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* White fill */}
    <path
      fill="#ffffff"
      d="M6 1h2v7h2V6h2v1h2v1h2v1h1v6h-1v2h-1v2H6v-2H5v-2H4v-2H2v-2H1v-2h2v1h2v1h1V1z"
    />
    {/* Black pixel outline */}
    <path
      fill="#111111"
      d="M6 0h2v1H6V0zm-1 1h1v7H5V1zm3 0h1v6H8V1zm1 5h3v1H9V6zm3 1h2v1h-2V7zm2 1h2v1h-2V8zm2 1h1v6h-1V9zm-1 6h1v2h-1v-2zm-1 2h1v2h-1v-2zM6 19h8v1H6v-1zm-1-2h1v2H5v-2zm-1-2h1v2H4v-2zm-1-2h1v2H3v-2zm-1-2h1v2H2v-2zm-1-2h1v2H1v-2zm1-1h2v1H2v-1zm2 1h1v1H4v-1zm5-3h1v3H9V7zm3 1h1v3h-1V8zm2 1h1v3h-1V9z"
    />
  </svg>
);

/** Pixel dotted bow shape inspired by the soft white bows in the video background */
const DottedPixelBow: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 110,
}) => (
  <svg
    width={size}
    height={Math.round(size * 0.72)}
    viewBox="0 0 22 16"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    {/* Dotted pixel bow */}
    <g fill="#ffffff" fillOpacity="0.88">
      {/* Left wing */}
      <rect x="2" y="2" width="1" height="1" />
      <rect x="4" y="2" width="1" height="1" />
      <rect x="1" y="4" width="1" height="1" />
      <rect x="3" y="4" width="1" height="1" />
      <rect x="5" y="4" width="1" height="1" />
      <rect x="7" y="4" width="1" height="1" />
      <rect x="1" y="6" width="1" height="1" />
      <rect x="3" y="6" width="1" height="1" />
      <rect x="5" y="6" width="1" height="1" />
      <rect x="7" y="6" width="1" height="1" />
      <rect x="2" y="8" width="1" height="1" />
      <rect x="4" y="8" width="1" height="1" />
      <rect x="6" y="8" width="1" height="1" />
      {/* Center knot */}
      <rect x="9" y="5" width="4" height="4" rx="0.5" fillOpacity="0.95" />
      {/* Right wing */}
      <rect x="17" y="2" width="1" height="1" />
      <rect x="19" y="2" width="1" height="1" />
      <rect x="14" y="4" width="1" height="1" />
      <rect x="16" y="4" width="1" height="1" />
      <rect x="18" y="4" width="1" height="1" />
      <rect x="20" y="4" width="1" height="1" />
      <rect x="14" y="6" width="1" height="1" />
      <rect x="16" y="6" width="1" height="1" />
      <rect x="18" y="6" width="1" height="1" />
      <rect x="20" y="6" width="1" height="1" />
      <rect x="15" y="8" width="1" height="1" />
      <rect x="17" y="8" width="1" height="1" />
      <rect x="19" y="8" width="1" height="1" />
      {/* Ribbons */}
      <rect x="8" y="10" width="1" height="1" />
      <rect x="7" y="12" width="1" height="1" />
      <rect x="6" y="14" width="1" height="1" />
      <rect x="13" y="10" width="1" height="1" />
      <rect x="14" y="12" width="1" height="1" />
      <rect x="15" y="14" width="1" height="1" />
    </g>
  </svg>
);

/** Dotted large star silhouette matching the sparkling white pixel stars in the video */
const DottedPixelStar: React.FC<{ className?: string; size?: number }> = ({
  className = '',
  size = 136,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    shapeRendering="crispEdges"
    className={className}
    aria-hidden="true"
  >
    <g fill="#ffffff" fillOpacity="0.86">
      <rect x="11" y="1" width="2" height="1" />
      <rect x="10" y="3" width="1" height="1" />
      <rect x="13" y="3" width="1" height="1" />
      <rect x="9" y="5" width="1" height="1" />
      <rect x="14" y="5" width="1" height="1" />
      <rect x="8" y="7" width="1" height="1" />
      <rect x="15" y="7" width="1" height="1" />
      <rect x="2" y="8" width="2" height="1" />
      <rect x="5" y="8" width="2" height="1" />
      <rect x="17" y="8" width="2" height="1" />
      <rect x="20" y="8" width="2" height="1" />
      <rect x="4" y="10" width="1" height="1" />
      <rect x="19" y="10" width="1" height="1" />
      <rect x="6" y="12" width="1" height="1" />
      <rect x="17" y="12" width="1" height="1" />
      <rect x="7" y="14" width="1" height="1" />
      <rect x="16" y="14" width="1" height="1" />
      <rect x="6" y="16" width="1" height="1" />
      <rect x="11" y="16" width="2" height="1" />
      <rect x="17" y="16" width="1" height="1" />
      <rect x="5" y="18" width="1" height="1" />
      <rect x="9" y="18" width="1" height="1" />
      <rect x="14" y="18" width="1" height="1" />
      <rect x="18" y="18" width="1" height="1" />
      <rect x="4" y="21" width="2" height="1" />
      <rect x="18" y="21" width="2" height="1" />
    </g>
  </svg>
);

/** Hand-drawn pastel outline star (yellow, blue, pink) from the video */
const PastelOutlineStar: React.FC<{
  stroke: string;
  fill?: string;
  size?: number;
  className?: string;
}> = ({ stroke, fill = 'transparent', size = 48, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M18 3L21.9 12.2L31.8 13.1L24.2 19.6L26.5 29.4L18 24.2L9.5 29.4L11.8 19.6L4.2 13.1L14.1 12.2L18 3Z"
      fill={fill}
      stroke={stroke}
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
  </svg>
);

/** Full pastel-pink kawaii retro sky background matching the attached video */
export const PastelGameBackdrop: React.FC = () => {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 50% 44%, #fff6fb 0%, #ffd8ed 38%, #ffbde0 78%, #ffb0d9 100%)',
      }}
      aria-hidden="true"
    >
      {/* Large white dotted bows and stars */}
      <DottedPixelBow
        size={128}
        className="absolute -top-3 left-[42%] opacity-90 animate-float-slow"
      />
      <DottedPixelStar
        size={150}
        className="absolute top-[11%] -right-10 opacity-85 animate-twinkle-star"
      />
      <DottedPixelBow
        size={118}
        className="absolute top-[29%] left-[36%] opacity-85 animate-float-slow"
      />
      <DottedPixelStar
        size={142}
        className="absolute top-[42%] -left-14 opacity-80 animate-twinkle-star"
      />
      <DottedPixelStar
        size={168}
        className="absolute top-[52%] -right-6 opacity-90 animate-twinkle-star"
      />
      <DottedPixelBow
        size={124}
        className="absolute bottom-[4%] left-[5%] opacity-80 animate-float-slow"
      />
      <DottedPixelStar
        size={110}
        className="absolute bottom-[10%] right-[12%] opacity-75 animate-twinkle-star"
      />

      {/* Pastel outline & filled stars (yellow, baby blue, pink) */}
      <PastelOutlineStar
        stroke="#fff3a1"
        size={56}
        className="absolute top-[2%] left-[12%] rotate-12 animate-twinkle-star"
      />
      <PastelOutlineStar
        stroke="#9ed5ff"
        size={52}
        className="absolute top-[3%] right-[4%] -rotate-12 animate-float-slow"
      />
      <PastelOutlineStar
        stroke="#ffe678"
        fill="#fff1a8"
        size={46}
        className="absolute top-[21%] left-[4%] -rotate-6 animate-twinkle-star"
      />
      <PastelOutlineStar
        stroke="#ff7eb6"
        fill="#ff7eb6"
        size={34}
        className="absolute top-[14%] right-[2%] rotate-12 animate-float-slow"
      />
      <PastelOutlineStar
        stroke="#a7dbff"
        size={48}
        className="absolute top-[36%] right-[16%] rotate-6 animate-twinkle-star"
      />
      <PastelOutlineStar
        stroke="#a3d8ff"
        size={54}
        className="absolute bottom-[20%] left-[8%] -rotate-12 animate-float-slow"
      />
      <PastelOutlineStar
        stroke="#fff099"
        size={50}
        className="absolute bottom-[3%] right-[18%] rotate-12 animate-twinkle-star"
      />
    </div>
  );
};
