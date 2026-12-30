import { useId } from 'react';

interface Props {
  variant?: 'badge' | 'lg';
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  title?: string;
}

/**
 * Pure inline SVG + CSS 3D glossy square badge matching Saha Pulse exact proportions:
 * 56px x 52px (viewBox 112 x 104, exact 56:52 ratio), border-radius 13.5px.
 * Vertical stack:
 *  1) Large bold "SP" monogram with horizontal ECG/pulse zigzag line
 *  2) Small centered "Paradise" subtitle
 *  3) Bold uppercase "SAHA PULSE" title
 *  4) Small centered "Music Player" subtitle
 * Live-bound to --logo-bg (Logo F.), --logo-fg (Logo R.), and contrast-safe --logo-sub.
 */
function SahaPulseBadgeSvg() {
  const uid = useId().replace(/:/g, '');
  const bgId = `sp-bg-${uid}`;
  const frameId = `sp-frame-${uid}`;
  const domeId = `sp-dome-${uid}`;
  const clipId = `sp-clip-${uid}`;
  const fgGradId = `sp-fg-${uid}`;
  const glowId = `sp-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 112 104"
      className="block h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        {/* Outer thin metallic 3D chrome bevel */}
        <linearGradient id={frameId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="28%" stopColor="#94a8be" />
          <stop offset="56%" stopColor="#263242" />
          <stop offset="82%" stopColor="#7288a1" />
          <stop offset="100%" stopColor="#e2ecf7" />
        </linearGradient>

        {/* Background fill driven live by --logo-bg (light or dark preserved) */}
        <radialGradient id={bgId} cx="50%" cy="22%" r="86%">
          <stop offset="0%" stopColor="var(--logo-bg-top, var(--logo-bg, #1b4f8c))" />
          <stop offset="62%" stopColor="var(--logo-bg, #133863)" />
          <stop offset="100%" stopColor="var(--logo-bg-bottom, #071628)" />
        </radialGradient>

        {/* Glossy upper curved dome glass reflection */}
        <linearGradient id={domeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.68)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.18)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>

        {/* Foreground metallic gradient driven live by --logo-fg */}
        <linearGradient id={fgGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--logo-fg-bright, #b7f5ff)" />
          <stop offset="48%" stopColor="var(--logo-fg, #00e5ff)" />
          <stop offset="100%" stopColor="var(--logo-fg-deep, #0097b2)" />
        </linearGradient>

        <filter id={glowId} x="-30%" y="-40%" width="160%" height="180%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <clipPath id={clipId}>
          <rect x="4.5" y="4.5" width="103" height="95" rx="22" />
        </clipPath>
      </defs>

      {/* Outer metallic chrome frame */}
      <rect x="0.5" y="0.5" width="111" height="103" rx="26" fill={`url(#${frameId})`} />
      <rect x="3.2" y="3.2" width="105.6" height="97.6" rx="23.5" fill="rgba(5,9,15,0.86)" />

      {/* Clipped inner 3D glossy badge face */}
      <g clipPath={`url(#${clipId})`}>
        {/* Live --logo-bg face */}
        <rect x="4.5" y="4.5" width="103" height="95" rx="22" fill={`url(#${bgId})`} />

        {/* Subtle center aura behind SP */}
        <ellipse
          cx="56"
          cy="34"
          rx="42"
          ry="22"
          fill="var(--logo-fg, #00e5ff)"
          opacity="0.16"
        />

        {/* Upper arched glossy dome reflection */}
        <path
          d="M 4 4 H 108 V 38 Q 56 58 4 38 Z"
          fill={`url(#${domeId})`}
        />

        {/* 1) Large bold sharp SP monogram (shadow + live --logo-fg fill) */}
        <text
          x="56"
          y="50.5"
          textAnchor="middle"
          fontFamily="'Barlow Condensed', 'Arial Narrow', Impact, system-ui, sans-serif"
          fontWeight="900"
          fontSize="50"
          letterSpacing="2.5"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.58))"
          transform="translate(0, 1.8)"
        >
          SP
        </text>
        <text
          x="56"
          y="50.5"
          textAnchor="middle"
          fontFamily="'Barlow Condensed', 'Arial Narrow', Impact, system-ui, sans-serif"
          fontWeight="900"
          fontSize="50"
          letterSpacing="2.5"
          fill={`url(#${fgGradId})`}
          stroke="var(--logo-fg-stroke, rgba(0,0,0,0.35))"
          strokeWidth="0.9"
          paintOrder="stroke fill"
        >
          SP
        </text>

        {/* Horizontal continuous ECG / pulse zigzag cutting sharply across SP */}
        <g filter={`url(#${glowId})`}>
          <path
            d="M 4 33.5 L 38 33.5 L 44.5 22 L 52 49 L 59.5 15.5 L 66 41.5 L 71.5 33.5 L 108 33.5"
            fill="none"
            stroke="var(--logo-fg, #00e5ff)"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 4 33.5 L 38 33.5 L 44.5 22 L 52 49 L 59.5 15.5 L 66 41.5 L 71.5 33.5 L 108 33.5"
            fill="none"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* 2) Small centered "Paradise" subtitle between SP and SAHA PULSE */}
        <text
          x="56"
          y="63.5"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="10.2"
          letterSpacing="0.6"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.52))"
          transform="translate(0, 0.8)"
        >
          Paradise
        </text>
        <text
          x="56"
          y="63.5"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="10.2"
          letterSpacing="0.6"
          fill="var(--logo-sub, #fbbf24)"
        >
          Paradise
        </text>

        {/* 3) Bold uppercase "SAHA PULSE" main title */}
        <text
          x="56"
          y="78.8"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="900"
          fontSize="13.8"
          letterSpacing="0.7"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.65))"
          transform="translate(0, 1.1)"
        >
          SAHA PULSE
        </text>
        <text
          x="56"
          y="78.8"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="900"
          fontSize="13.8"
          letterSpacing="0.7"
          fill={`url(#${fgGradId})`}
          stroke="var(--logo-fg-stroke, rgba(0,0,0,0.32))"
          strokeWidth="0.65"
          paintOrder="stroke fill"
        >
          SAHA PULSE
        </text>

        {/* 4) Small centered "Music Player" subtitle at bottom */}
        <rect
          x="17"
          y="83.5"
          width="78"
          height="12.5"
          rx="6.25"
          fill="var(--logo-sub-bg, rgba(4, 8, 16, 0.62))"
          stroke="var(--logo-sub-border, rgba(251, 191, 36, 0.45))"
          strokeWidth="0.8"
        />
        <text
          x="56"
          y="92.8"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="800"
          fontSize="9"
          letterSpacing="0.35"
          fill="var(--logo-sub, #fbbf24)"
        >
          Music Player
        </text>

        {/* Bottom 3D depth rim shadow + crisp inner glass edge */}
        <rect
          x="5.2"
          y="5.2"
          width="101.6"
          height="93.6"
          rx="21"
          fill="none"
          stroke="rgba(255,255,255,0.42)"
          strokeWidth="1.2"
        />
        <path
          d="M 8 92 Q 56 101 104 92"
          fill="none"
          stroke="rgba(0,0,0,0.38)"
          strokeWidth="3"
        />
      </g>
    </svg>
  );
}

export default function SahaPulseLogo({
  variant = 'badge',
  className = '',
  onClick,
  ariaLabel = 'Saha Pulse Music Player logosu',
  ariaExpanded,
  title,
}: Props) {
  const isLarge = variant === 'lg';
  const sizeClass = isLarge ? 'saha-logo-badge-lg' : 'saha-logo-badge';

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
        title={title}
        className={`${sizeClass} saha-logo-interactive ${className}`}
      >
        <SahaPulseBadgeSvg />
      </button>
    );
  }

  return (
    <div
      className={`${sizeClass} ${className}`}
      role="img"
      aria-label={ariaLabel}
      title={title}
    >
      <SahaPulseBadgeSvg />
    </div>
  );
}
