import { memo, useCallback, useEffect, useId, useRef, useState } from 'react';

interface Props {
  variant?: 'badge' | 'lg';
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  ariaExpanded?: boolean;
  title?: string;
}

const PULSE_PATH =
  'M 2 31 L 34 31 L 41 18 L 49 47 L 57.5 11 L 65 40 L 71.5 31 L 110 31';

const AUTO_PULSE_INTERVAL_MS = 6500;
const PULSE_DURATION_MS = 1300;

/**
 * Pure inline SVG + CSS frameless epoxy / thick cast-glass "Saha Pulse Paradise" logo.
 * - Zero outer frame/chrome border; zero box/line around "Paradise".
 * - Soft rounded square (56×52px / 84×78px, viewBox 112×104) with deep cast-glass shading.
 * - Top curved glossy glass dome reflection over "SP".
 * - Bottom horizontal elliptical pure-light refraction bulge under "Paradise" (no stroke/border).
 * - Hierarchy top-to-bottom: SP -> Music Player -> SAHA PULSE -> Paradise.
 * - Live-bound to --logo-bg (Logo F.) and --logo-fg (Logo R.).
 * - Lightning ECG pulse line hidden at rest (opacity: 0); sweeps left-to-right in 1.3s
 *   using pure SVG stroke-dashoffset every 6.5s automatically AND immediately on every tap.
 */
function SahaPulseBadgeSvg({ pulseKey }: { pulseKey: number }) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `sp-epoxy-bg-${uid}`;
  const bgDepthId = `sp-epoxy-depth-${uid}`;
  const topDomeId = `sp-epoxy-top-${uid}`;
  const bottomBulgeId = `sp-epoxy-bot-${uid}`;
  const fgGradId = `sp-epoxy-fg-${uid}`;
  const saGradId = `sp-epoxy-saha-${uid}`;
  const glowId = `sp-epoxy-glow-${uid}`;
  const clipId = `sp-epoxy-clip-${uid}`;

  return (
    <svg
      viewBox="0 0 112 104"
      className="block h-full w-full select-none"
      aria-hidden="true"
    >
      <defs>
        {/* Deep cast-epoxy base gradient driven live by --logo-bg */}
        <linearGradient id={bgGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--logo-bg-top, var(--logo-bg, #1b4f8c))" />
          <stop offset="52%" stopColor="var(--logo-bg, #133863)" />
          <stop offset="100%" stopColor="var(--logo-bg-bottom, #071628)" />
        </linearGradient>

        {/* Subtle inner epoxy radial depth sheen */}
        <radialGradient id={bgDepthId} cx="50%" cy="32%" r="74%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.2)" />
          <stop offset="58%" stopColor="rgba(255,255,255,0.02)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.34)" />
        </radialGradient>

        {/* Glossy upper curved oval dome glass reflection over SP */}
        <linearGradient id={topDomeId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.72)" />
          <stop offset="48%" stopColor="rgba(255,255,255,0.22)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>

        {/* Bottom glass-bulge pure light refraction (NO border/stroke) */}
        <radialGradient id={bottomBulgeId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.62)" />
          <stop offset="45%" stopColor="rgba(255,255,255,0.24)" />
          <stop offset="80%" stopColor="rgba(255,255,255,0.05)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </radialGradient>

        {/* Live metallic foreground gradient driven by --logo-fg */}
        <linearGradient id={fgGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--logo-fg-bright, #b7f5ff)" />
          <stop offset="50%" stopColor="var(--logo-fg, #00e5ff)" />
          <stop offset="100%" stopColor="var(--logo-fg-deep, #0097b2)" />
        </linearGradient>

        {/* Evenly lit vertical gradient for SAHA PULSE (zero left darkening) */}
        <linearGradient id={saGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="var(--logo-fg-bright, #c2f7ff)" />
          <stop offset="55%" stopColor="var(--logo-fg, #00e5ff)" />
          <stop offset="100%" stopColor="var(--logo-fg-bright, #9ef0ff)" />
        </linearGradient>

        <filter id={glowId} x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* Pure frameless rounded-square epoxy body clip */}
        <clipPath id={clipId}>
          <rect x="0" y="0" width="112" height="104" rx="25" ry="25" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Solid frameless epoxy resin body */}
        <rect x="0" y="0" width="112" height="104" rx="25" fill={`url(#${bgGradId})`} />
        <rect x="0" y="0" width="112" height="104" rx="25" fill={`url(#${bgDepthId})`} />

        {/* Subtle luminous aura embedded beneath SP */}
        <ellipse
          cx="56"
          cy="31"
          rx="42"
          ry="21"
          fill="var(--logo-fg, #00e5ff)"
          opacity="0.16"
        />

        {/* Embedded Typography — sits INSIDE the thick cast glass */}

        {/* 1) SP — Large bold top monogram */}
        <text
          x="56"
          y="46.5"
          textAnchor="middle"
          fontFamily="'Barlow Condensed', 'Arial Narrow', Impact, system-ui, sans-serif"
          fontWeight="900"
          fontSize="49"
          letterSpacing="2.4"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.52))"
          transform="translate(0, 1.8)"
        >
          SP
        </text>
        <text
          x="56"
          y="46.5"
          textAnchor="middle"
          fontFamily="'Barlow Condensed', 'Arial Narrow', Impact, system-ui, sans-serif"
          fontWeight="900"
          fontSize="49"
          letterSpacing="2.4"
          fill={`url(#${fgGradId})`}
          stroke="var(--logo-fg-stroke, rgba(0,0,0,0.28))"
          strokeWidth="0.7"
          paintOrder="stroke fill"
        >
          SP
        </text>

        {/* Ephemeral lightning ECG pulse cutting across SP (hidden at rest, sweeps L->R on trigger) */}
        {pulseKey > 0 && (
          <g key={pulseKey} filter={`url(#${glowId})`} className="sp-pulse-bolt-group">
            <path
              d={PULSE_PATH}
              pathLength={100}
              fill="none"
              stroke="var(--logo-fg, #00e5ff)"
              strokeWidth="4.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="sp-pulse-stroke"
            />
            <path
              d={PULSE_PATH}
              pathLength={100}
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="sp-pulse-stroke"
            />
          </g>
        )}

        {/* 2) Music Player — clean centered directly under SP */}
        <text
          x="56"
          y="60.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="700"
          fontSize="9.8"
          letterSpacing="0.55"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.48))"
          transform="translate(0, 0.9)"
        >
          Music Player
        </text>
        <text
          x="56"
          y="60.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="700"
          fontSize="9.8"
          letterSpacing="0.55"
          fill="var(--logo-fg-bright, #e6fbff)"
        >
          Music Player
        </text>

        {/* 3) SAHA PULSE — balanced uniform brightness across every single letter */}
        <text
          x="56"
          y="76.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="900"
          fontSize="13.8"
          letterSpacing="0.7"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.52))"
          transform="translate(0, 1.1)"
        >
          SAHA PULSE
        </text>
        <text
          x="56"
          y="76.5"
          textAnchor="middle"
          fontFamily="system-ui, -apple-system, 'Segoe UI', sans-serif"
          fontWeight="900"
          fontSize="13.8"
          letterSpacing="0.7"
          fill={`url(#${saGradId})`}
        >
          SAHA PULSE
        </text>

        {/* Bottom glass-bulge soft elliptical pure-light refraction behind/below Paradise (NO border/stroke) */}
        <ellipse
          cx="56"
          cy="93.5"
          rx="42"
          ry="8.8"
          fill={`url(#${bottomBulgeId})`}
        />

        {/* 4) Paradise — frameless bottom title resting over the lower glass light refraction */}
        <text
          x="56"
          y="91.5"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="12"
          letterSpacing="0.55"
          fill="var(--logo-fg-shadow, rgba(0,0,0,0.45))"
          transform="translate(0, 0.85)"
        >
          Paradise
        </text>
        <text
          x="56"
          y="91.5"
          textAnchor="middle"
          fontFamily="Georgia, 'Times New Roman', serif"
          fontStyle="italic"
          fontWeight="700"
          fontSize="12"
          letterSpacing="0.55"
          fill="var(--logo-sub, #fbbf24)"
        >
          Paradise
        </text>

        {/* Thick epoxy top curved glass dome light reflection (OVER text so lettering looks cast inside glass) */}
        <ellipse
          cx="56"
          cy="14"
          rx="58"
          ry="28"
          fill={`url(#${topDomeId})`}
        />
        <ellipse
          cx="56"
          cy="9.5"
          rx="40"
          ry="10"
          fill="rgba(255,255,255,0.28)"
        />
        {/* Extra soft inner glass caustic shimmer along the bottom bulge (borderless) */}
        <ellipse
          cx="56"
          cy="98.5"
          rx="32"
          ry="4.2"
          fill="rgba(255,255,255,0.34)"
        />
      </g>
    </svg>
  );
}

function SahaPulseLogoInner({
  variant = 'badge',
  className = '',
  onClick,
  ariaLabel = 'Saha Pulse Music Player logosu',
  ariaExpanded,
  title,
}: Props) {
  const isLarge = variant === 'lg';
  const sizeClass = isLarge ? 'saha-logo-badge-lg' : 'saha-logo-badge';
  const [pulseKey, setPulseKey] = useState(0);
  const clearTimerRef = useRef<number | null>(null);

  const triggerPulse = useCallback(() => {
    setPulseKey((k) => k + 1);
    if (clearTimerRef.current != null) window.clearTimeout(clearTimerRef.current);
    clearTimerRef.current = window.setTimeout(() => {
      setPulseKey(0);
      clearTimerRef.current = null;
    }, PULSE_DURATION_MS + 120);
  }, []);

  useEffect(() => {
    const interval = window.setInterval(triggerPulse, AUTO_PULSE_INTERVAL_MS);
    return () => {
      window.clearInterval(interval);
      if (clearTimerRef.current != null) window.clearTimeout(clearTimerRef.current);
    };
  }, [triggerPulse]);

  const handleClick = () => {
    triggerPulse();
    onClick?.();
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
        title={title}
        className={`${sizeClass} saha-logo-interactive ${className}`}
      >
        <SahaPulseBadgeSvg pulseKey={pulseKey} />
      </button>
    );
  }

  return (
    <div
      className={`${sizeClass} ${className}`}
      onClick={triggerPulse}
      role="img"
      aria-label={ariaLabel}
      title={title}
    >
      <SahaPulseBadgeSvg pulseKey={pulseKey} />
    </div>
  );
}

const SahaPulseLogo = memo(SahaPulseLogoInner);
export default SahaPulseLogo;
