import { useCallback, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface RotaryKnobProps {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  defaultValue?: number;
  size?: 'md' | 'lg';
  disabled?: boolean;
  onChange: (next: number) => void;
}

const START_ANGLE = -135;
const SWEEP_ANGLE = 270;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = Math.abs(endAngle - startAngle) > 180 ? 1 : 0;
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y}`;
}

export default function RotaryKnob({
  label,
  valueLabel,
  value,
  min,
  max,
  defaultValue = min,
  size = 'md',
  disabled = false,
  onChange,
}: RotaryKnobProps) {
  const dragRef = useRef<{ startY: number; startVal: number } | null>(null);
  const span = Math.max(1, max - min);
  const norm = Math.max(0, Math.min(1, (value - min) / span));
  const angle = START_ANGLE + norm * SWEEP_ANGLE;

  const isLg = size === 'lg';
  const dim = isLg ? 88 : 66;
  const cx = dim / 2;
  const cy = dim / 2;
  const trackR = isLg ? 38 : 28;
  const bodySize = isLg ? 62 : 46;

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled) return;
      e.preventDefault();
      dragRef.current = { startY: e.clientY, startVal: value };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    },
    [disabled, value]
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled || !dragRef.current) return;
      e.preventDefault();
      const dy = dragRef.current.startY - e.clientY;
      const sensitivity = isLg ? 140 : 120;
      const rawNext = dragRef.current.startVal + (dy / sensitivity) * span;
      const clamped = Math.max(min, Math.min(max, Math.round(rawNext)));
      if (clamped !== value) {
        onChange(clamped);
      }
    },
    [disabled, isLg, max, min, onChange, span, value]
  );

  const handlePointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  }, []);

  const handleDoubleClick = () => {
    if (disabled) return;
    onChange(defaultValue);
  };

  const trackPath = describeArc(cx, cy, trackR, START_ANGLE, START_ANGLE + SWEEP_ANGLE);
  const activePath =
    norm > 0.005 ? describeArc(cx, cy, trackR, START_ANGLE, angle) : '';

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-disabled={disabled}
        title={`${label}: çift dokunuşla sıfırla`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        className="relative flex items-center justify-center rounded-full"
        style={{
          width: dim,
          height: dim,
          touchAction: 'none',
          cursor: disabled ? 'not-allowed' : 'ns-resize',
        }}
      >
        <svg
          width={dim}
          height={dim}
          viewBox={`0 0 ${dim} ${dim}`}
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <path
            d={trackPath}
            fill="none"
            stroke="rgba(148,163,184,0.28)"
            strokeWidth={isLg ? 5 : 4}
            strokeLinecap="round"
          />
          {activePath && (
            <path
              d={activePath}
              fill="none"
              stroke="var(--sp-active)"
              strokeWidth={isLg ? 5.5 : 4.5}
              strokeLinecap="round"
              style={{
                filter: 'drop-shadow(0 0 5px var(--sp-active-glow))',
              }}
            />
          )}
        </svg>

        {/* Convex 3D epoxy-glass dial cap */}
        <div
          className="sp-eq-knob-cap relative flex items-center justify-center rounded-full"
          style={{
            width: bodySize,
            height: bodySize,
            transform: `rotate(${angle}deg)`,
          }}
        >
          {/* Indicator notch */}
          <span
            aria-hidden="true"
            className="absolute top-[5px] h-[11px] w-[3.5px] rounded-full"
            style={{
              backgroundColor: 'var(--sp-active)',
              boxShadow: '0 0 6px var(--sp-active-glow)',
            }}
          />
          <span
            aria-hidden="true"
            className="h-[46%] w-[46%] rounded-full border border-white/15 bg-black/15"
          />
        </div>
      </div>

      <div className="text-center leading-tight">
        <p
          className={`font-extrabold tabular-nums ${isLg ? 'text-[12px]' : 'text-[11px]'}`}
          style={{ color: 'var(--sp-active)' }}
        >
          {valueLabel}
        </p>
        <p
          className={`max-w-[92px] truncate font-bold ${isLg ? 'text-[11px]' : 'text-[10px]'}`}
          style={{ color: 'var(--sp-text)' }}
        >
          {label}
        </p>
      </div>
    </div>
  );
}
