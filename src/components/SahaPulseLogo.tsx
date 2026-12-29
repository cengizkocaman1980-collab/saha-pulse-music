import { useId } from 'react';

interface Props {
  variant?: 'badge' | 'mini' | 'header';
  className?: string;
}

function LogoBadgeSvg({ compact = false }: { compact?: boolean }) {
  const uid = useId().replace(/:/g, '');
  const bgGradId = `sp-bg-${uid}`;
  const frameGradId = `sp-frame-${uid}`;
  const metalTextId = `sp-text-${uid}`;
  const goldGradId = `sp-gold-${uid}`;
  const domeSheenId = `sp-dome-${uid}`;
  const glowId = `sp-glow-${uid}`;
  const pulseGlowId = `sp-pulse-glow-${uid}`;

  return (
    <svg
      viewBox="0 0 160 160"
      className="h-full w-full select-none"
      role="img"
      aria-label="Saha Pulse Music Player logosu"
    >
      <defs>
        {/* Dark metallic base linked to --color-logo-f */}
        <radialGradient id={bgGradId} cx="50%" cy="28%" r="78%">
          <stop offset="0%" stopColor="var(--theme-logo-bg-top, #1c2c40)" />
          <stop offset="62%" stopColor="var(--theme-logo-bg-bottom, #070d16)" />
          <stop offset="100%" stopColor="#020408" />
        </radialGradient>

        {/* Thick chrome-glass rounded frame */}
        <linearGradient id={frameGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f8fcff" />
          <stop offset="22%" stopColor="#8ba4be" />
          <stop offset="50%" stopColor="#263445" />
          <stop offset="78%" stopColor="#6c87a3" />
          <stop offset="100%" stopColor="#dce9f8" />
        </linearGradient>

        {/* 3D shiny metallic ice-blue monogram text */}
        <linearGradient id={metalTextId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="30%" stopColor="var(--theme-logo-bright, #b7f5ff)" />
          <stop offset="65%" stopColor="var(--color-logo-r, #00e5ff)" />
          <stop offset="100%" stopColor="#1b5d8c" />
        </linearGradient>

        {/* Warm gold/amber gradient for Music Player */}
        <linearGradient id={goldGradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fff1b8" />
          <stop offset="48%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>

        {/* Upper half glossy dome reflection */}
        <linearGradient id={domeSheenId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.62)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.16)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>

        <filter id={glowId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <filter id={pulseGlowId} x="-25%" y="-80%" width="150%" height="260%">
          <feGaussianBlur stdDeviation="3.4" result="b1" />
          <feGaussianBlur stdDeviation="1.4" result="b2" />
          <feMerge>
            <feMergeNode in="b1" />
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <clipPath id={`sp-clip-${uid}`}>
          <rect x="8" y="8" width="144" height="144" rx="28" />
        </clipPath>
      </defs>

      {/* Outer metallic chrome-glass border */}
      <rect
        x="2"
        y="2"
        width="156"
        height="156"
        rx="34"
        fill={`url(#${frameGradId})`}
      />
      <rect
        x="6"
        y="6"
        width="148"
        height="148"
        rx="30"
        fill="#05080f"
      />

      {/* Inner clipped dark metallic square */}
      <g clipPath={`url(#sp-clip-${uid})`}>
        <rect x="8" y="8" width="144" height="144" rx="28" fill={`url(#${bgGradId})`} />

        {/* Soft center cyan aura behind SP */}
        <ellipse
          cx="80"
          cy={compact ? '76' : '64'}
          rx="58"
          ry="34"
          fill="var(--color-logo-r, #00e5ff)"
          opacity="0.2"
        />

        {/* Upper half arched white glossy dome reflection */}
        <path
          d="M 8 8 H 152 V 62 Q 80 96 8 62 Z"
          fill={`url(#${domeSheenId})`}
        />

        {/* SP Monogram (3D shadow + bright metallic fill) */}
        <text
          x="80"
          y={compact ? '98' : '84'}
          textAnchor="middle"
          fontFamily="'Barlow Condensed', 'Impact', system-ui, sans-serif"
          fontWeight="900"
          fontSize={compact ? '86' : '74'}
          letterSpacing="3"
          fill="rgba(0,0,0,0.72)"
          transform="translate(0, 3)"
        >
          SP
        </text>
        <text
          x="80"
          y={compact ? '98' : '84'}
          textAnchor="middle"
          fontFamily="'Barlow Condensed', 'Impact', system-ui, sans-serif"
          fontWeight="900"
          fontSize={compact ? '86' : '74'}
          letterSpacing="3"
          fill={`url(#${metalTextId})`}
          stroke="rgba(255,255,255,0.48)"
          strokeWidth="1"
          filter={`url(#${glowId})`}
        >
          SP
        </text>

        {/* Continuous horizontal neon pulse/lightning bolt cutting LEFT -> RIGHT across SP */}
        <g filter={`url(#${pulseGlowId})`}>
          <path
            d={
              compact
                ? 'M 6 72 L 58 72 L 66 56 L 75 94 L 84 46 L 92 84 L 100 72 L 154 72'
                : 'M 6 60 L 59 60 L 66 47 L 74 79 L 83 37 L 91 71 L 98 60 L 154 60'
            }
            fill="none"
            stroke="var(--color-logo-r, #00e5ff)"
            strokeWidth={compact ? '6' : '5'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={
              compact
                ? 'M 6 72 L 58 72 L 66 56 L 75 94 L 84 46 L 92 84 L 100 72 L 154 72'
                : 'M 6 60 L 59 60 L 66 47 L 74 79 L 83 37 L 91 71 L 98 60 L 154 60'
            }
            fill="none"
            stroke="#f0fdff"
            strokeWidth={compact ? '2.3' : '2'}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {!compact && (
          <>
            {/* SAHA PULSE */}
            <text
              x="80"
              y="112"
              textAnchor="middle"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="900"
              fontSize="18.5"
              letterSpacing="1.2"
              fill="rgba(0,0,0,0.8)"
              transform="translate(0, 1.5)"
            >
              SAHA PULSE
            </text>
            <text
              x="80"
              y="112"
              textAnchor="middle"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="900"
              fontSize="18.5"
              letterSpacing="1.2"
              fill={`url(#${metalTextId})`}
              filter={`url(#${glowId})`}
            >
              SAHA PULSE
            </text>

            {/* Dark glossy capsule with warm gold/amber "Music Player" */}
            <rect
              x="26"
              y="121"
              width="108"
              height="20"
              rx="10"
              fill="rgba(6, 10, 16, 0.92)"
              stroke="rgba(245, 158, 11, 0.52)"
              strokeWidth="1"
            />
            <path
              d="M 32 123 H 128 Q 132 123 132 129 H 28 Q 28 123 32 123 Z"
              fill="rgba(255,255,255,0.16)"
            />
            <text
              x="80"
              y="134.5"
              textAnchor="middle"
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="700"
              fontSize="11"
              letterSpacing="0.8"
              fill={`url(#${goldGradId})`}
            >
              Music Player
            </text>
          </>
        )}

        {/* Inner glossy rim highlight */}
        <rect
          x="9"
          y="9"
          width="142"
          height="142"
          rx="27"
          fill="none"
          stroke="rgba(255,255,255,0.38)"
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}

export default function SahaPulseLogo({ variant = 'badge', className = '' }: Props) {
  if (variant === 'mini') {
    return (
      <div
        className={`relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${className}`}
        style={{
          boxShadow:
            '0 4px 12px rgba(0,0,0,0.72), 0 0 12px var(--theme-logo-glow, rgba(0,229,255,0.45))',
        }}
      >
        <LogoBadgeSvg compact />
      </div>
    );
  }

  if (variant === 'header') {
    return (
      <div className={`flex min-w-0 items-center gap-2.5 ${className}`}>
        <div
          className="relative h-11 w-11 flex-shrink-0 rounded-xl"
          style={{
            boxShadow:
              '0 5px 14px rgba(0,0,0,0.75), 0 0 14px var(--theme-logo-glow, rgba(0,229,255,0.5))',
          }}
        >
          <LogoBadgeSvg compact />
        </div>
        <div className="min-w-0 flex flex-col justify-center">
          <span
            className="truncate text-[16px] font-black leading-none tracking-[0.06em]"
            style={{
              background:
                'linear-gradient(180deg, #ffffff 0%, var(--theme-logo-bright, #b7f5ff) 45%, var(--color-logo-r, #00e5ff) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 0 8px var(--theme-logo-glow, rgba(0,229,255,0.55)))',
            }}
          >
            SAHA PULSE
          </span>
          <span
            className="mt-1 inline-flex w-fit items-center rounded-full border px-2 py-[2px] text-[9.5px] font-bold leading-none tracking-wider"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(12,16,24,0.92) 48%, rgba(4,7,12,0.98) 100%)',
              borderColor: 'rgba(245, 158, 11, 0.45)',
              color: '#fbbf24',
              boxShadow:
                'inset 0 1px 0 rgba(255,255,255,0.28), 0 2px 5px rgba(0,0,0,0.6), 0 0 8px rgba(245,158,11,0.22)',
            }}
          >
            Music Player
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative h-28 w-28 flex-shrink-0 rounded-[24px] ${className}`}
      style={{
        boxShadow:
          '0 10px 24px rgba(0,0,0,0.75), 0 0 22px var(--theme-logo-glow, rgba(0,229,255,0.5))',
      }}
    >
      <LogoBadgeSvg />
    </div>
  );
}
