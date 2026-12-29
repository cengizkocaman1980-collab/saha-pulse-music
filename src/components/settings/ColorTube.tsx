import { Lock } from 'lucide-react';
import { useCallback, useRef } from 'react';
import type { HslColor } from '../../lib/theme';
import { hslToHex } from '../../lib/theme';

export type TubeAxis = 'hue' | 'lightness';

interface Props {
  shortLabel: string;
  fullLabel: string;
  color: HslColor;
  axis: TubeAxis;
  selected: boolean;
  locked: boolean;
  style3d: boolean;
  onSelect: () => void;
  onChange: (next: HslColor) => void;
}

const HUE_GRADIENT =
  'linear-gradient(to top, #ff0000 0%, #ff8000 11%, #ffff00 22%, #80ff00 33%, #00ff00 42%, #00ff80 50%, #00ffff 58%, #0080ff 69%, #0000ff 78%, #8000ff 88%, #ff00ff 94%, #ff0000 100%)';

export default function ColorTube({
  shortLabel,
  fullLabel,
  color,
  axis,
  selected,
  locked,
  style3d,
  onSelect,
  onChange,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const hex = hslToHex(color);
  const maxVal = axis === 'hue' ? 360 : 100;
  const currentVal = axis === 'hue' ? color.h : color.l;
  const ratio = Math.min(1, Math.max(0, currentVal / maxVal));

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || locked) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = Math.min(1, Math.max(0, (rect.bottom - clientY) / rect.height));
      if (axis === 'hue') {
        const h = Math.round(pct * 360);
        // If adjusting hue on a near-neutral slot, give subtle saturation so the hue change is visible
        const s = color.s < 28 ? 62 : color.s;
        const l = color.l < 8 ? 14 : color.l > 94 ? 88 : color.l;
        onChange({ h, s, l });
      } else {
        const l = Math.round(pct * 100);
        onChange({ ...color, l });
      }
    },
    [axis, color, locked, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onSelect();
    if (locked) return;
    e.preventDefault();
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || locked) return;
    e.preventDefault();
    updateFromClientY(e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (locked) return;
    const step = axis === 'hue' ? 6 : 2;
    let nextVal: number | null = null;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') nextVal = Math.min(maxVal, currentVal + step);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') nextVal = Math.max(0, currentVal - step);
    else if (e.key === 'Home') nextVal = 0;
    else if (e.key === 'End') nextVal = maxVal;
    if (nextVal === null) return;
    e.preventDefault();
    if (axis === 'hue') {
      const s = color.s < 28 ? 62 : color.s;
      const l = color.l < 8 ? 14 : color.l > 94 ? 88 : color.l;
      onChange({ h: nextVal, s, l });
    } else {
      onChange({ ...color, l: nextVal });
    }
  };

  const lightnessGradient = `linear-gradient(to top, hsl(${color.h}, ${color.s}%, 4%) 0%, hsl(${color.h}, ${color.s}%, 50%) 50%, hsl(${color.h}, ${color.s}%, 96%) 100%)`;
  const innerGradient = axis === 'hue' ? HUE_GRADIENT : lightnessGradient;

  return (
    <div className="flex min-w-0 flex-col items-center gap-2 select-none">
      {/* Live preview ring button */}
      <button
        type="button"
        onClick={onSelect}
        aria-label={`${fullLabel} seç`}
        aria-pressed={selected}
        className="flex h-7 w-7 items-center justify-center rounded-full transition-transform active:scale-95"
        style={{
          border: selected ? '2px solid var(--theme-active-bright)' : '1.5px solid var(--theme-border)',
          backgroundColor: 'var(--theme-surface-elevated)',
          boxShadow: selected ? '0 0 10px var(--theme-active-glow)' : 'none',
        }}
      >
        <span
          className="h-4 w-4 rounded-full border border-white/30"
          style={{ backgroundColor: hex }}
        />
      </button>

      {/* Glass Tube */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={locked ? -1 : 0}
        aria-label={`${fullLabel} ${axis === 'hue' ? 'renk tonu' : 'koyuluk'}`}
        aria-valuemin={0}
        aria-valuemax={maxVal}
        aria-valuenow={currentVal}
        aria-disabled={locked}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className={`relative flex h-44 w-full max-w-[44px] items-end justify-center overflow-visible rounded-full outline-none transition-all focus-visible:ring-2 focus-visible:ring-[var(--theme-active-bright)] sm:h-52 ${
          locked ? 'cursor-not-allowed opacity-75' : 'cursor-ns-resize'
        } ${style3d ? 'tactile-tube' : ''}`}
        style={{
          touchAction: 'none',
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 32%, rgba(0,0,0,0.22) 78%, rgba(255,255,255,0.08) 100%)',
          border: selected
            ? '1.5px solid var(--theme-active-bright)'
            : '1px solid var(--theme-border)',
          boxShadow: selected
            ? style3d
              ? '0 0 16px var(--theme-active-glow), inset 2px 0 6px rgba(255,255,255,0.28), inset -3px 0 8px rgba(0,0,0,0.45)'
              : '0 0 12px var(--theme-active-glow)'
            : undefined,
        }}
      >
        {/* Top metallic/glass cap */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-0.5 inset-x-1.5 h-1.5 rounded-full"
          style={{
            background: style3d
              ? 'linear-gradient(180deg, rgba(255,255,255,0.55), rgba(255,255,255,0.12))'
              : 'rgba(255,255,255,0.18)',
          }}
        />

        {/* Inner color column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[4px] inset-y-[5px] overflow-hidden rounded-full"
          style={{ background: innerGradient }}
        >
          {/* Dim upper mask in lightness mode so fill level feels liquid */}
          {axis === 'lightness' && (
            <div
              className="absolute inset-x-0 top-0 bg-black/45 backdrop-blur-[1px]"
              style={{ height: `${(1 - ratio) * 100}%` }}
            />
          )}

          {/* Cylindrical vertical glass reflection */}
          <div
            className="absolute inset-y-0 left-[14%] w-[24%] rounded-full"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.18) 50%, rgba(255,255,255,0.08) 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[26%]"
            style={{
              background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.28))',
            }}
          />
        </div>

        {/* Floating glass meniscus knob */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-[2px] z-10 h-4 translate-y-1/2 rounded-full border-2 border-white transition-[box-shadow] duration-150 sm:h-5"
          style={{
            bottom: `calc(${ratio * 100}% * 0.88 + 6%)`,
            backgroundColor: hex,
            boxShadow: style3d
              ? 'inset 0 2px 3px rgba(255,255,255,0.65), inset 0 -2px 3px rgba(0,0,0,0.35), 0 3px 10px rgba(0,0,0,0.6)'
              : '0 2px 8px rgba(0,0,0,0.55)',
          }}
        >
          <span
            className="absolute left-1.5 right-1.5 top-0.5 h-1 rounded-full bg-white/45"
          />
        </div>

        {/* Bottom liquid glow cap */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-0.5 inset-x-1.5 h-1.5 rounded-full"
          style={{
            background: style3d
              ? 'linear-gradient(180deg, rgba(255,255,255,0.18), rgba(0,0,0,0.45))'
              : 'rgba(0,0,0,0.25)',
          }}
        />

        {/* Locked frosted overlay */}
        {locked && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-full bg-black/35 backdrop-blur-[1px]"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white/90">
              <Lock size={12} />
            </span>
          </div>
        )}
      </div>

      {/* Label underneath */}
      <button
        type="button"
        onClick={onSelect}
        className="w-full truncate text-center text-[9.5px] font-medium leading-tight transition-colors sm:text-[11px]"
        style={{
          color: selected ? 'var(--theme-active-bright)' : 'var(--theme-text-muted)',
        }}
      >
        {shortLabel}
      </button>
    </div>
  );
}
