import { memo, useCallback, useRef } from 'react';
import {
  COLOR_STEPS,
  TUBE_SPECTRUM_GRADIENT,
  getChannelDisplayHex,
  getHighResRgb,
  quantizePosition,
  relativeLuminance,
} from '../../lib/theme';
import type { TubeChannelKey } from '../../lib/theme';

interface Props {
  channelKey: TubeChannelKey;
  label: string;
  position: number; // 0 (top) .. 1 (bottom)
  isUnlocked: boolean; // strictly AT MOST 1 channel unlocked across all 7
  masterLocked: boolean;
  onChange: (key: TubeChannelKey, nextPos: number) => void;
}

/**
 * Flicker-free GPU-composited vertical color spectrum tube:
 * - React.memo prevents inactive tubes from re-rendering during rapid +/- taps.
 * - Zero backdrop-filter on locked overlay (eliminates GPU recomposition flicker).
 * - Zero transitions on track or thumb (eliminates stutter during rapid step presses).
 * - Pure translate3d compositor wrapper positions the thumb with zero layout reflow.
 * - Stable DOM structure between active and locked states (no remounting).
 */
function ColorTubeInner({
  channelKey,
  label,
  position,
  isUnlocked,
  masterLocked,
  onChange,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const clampedPos = quantizePosition(position);
  const previewRgb = getHighResRgb(clampedPos);
  const previewHex = getChannelDisplayHex(channelKey, clampedPos);
  const previewLum = relativeLuminance(previewRgb);
  const spTextColor = previewLum > 0.45 ? '#071019' : '#f8fafc';
  const spTextShadow =
    previewLum > 0.45
      ? '0 1px 0 rgba(255,255,255,0.45)'
      : '0 1px 2px rgba(0,0,0,0.82)';

  const active = isUnlocked && !masterLocked;
  const blocked = !active;
  const thumbPct = clampedPos * 90 + 5;

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || blocked) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      onChange(channelKey, quantizePosition(pct));
    },
    [blocked, channelKey, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (blocked) return;
    e.preventDefault();
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || blocked) return;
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
    if (blocked) return;
    const fineStep = 1 / 200;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(channelKey, quantizePosition(clampedPos - fineStep));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(channelKey, quantizePosition(clampedPos + fineStep));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(channelKey, 0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(channelKey, 1);
    }
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col items-center gap-1.5 select-none">
      {/* Tall thin 3D glass vertical high-res spectrum tube (no CSS transitions -> zero flicker) */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={blocked ? -1 : 0}
        aria-label={`${label} renk tüpü`}
        aria-valuemin={0}
        aria-valuemax={COLOR_STEPS}
        aria-valuenow={Math.round(clampedPos * COLOR_STEPS)}
        aria-disabled={blocked}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className={`relative flex w-[26px] flex-1 min-h-[160px] items-center justify-center rounded-full outline-none sm:w-[30px] ${
          blocked ? 'pointer-events-none cursor-not-allowed' : 'cursor-ns-resize'
        }`}
        style={{
          touchAction: 'none',
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(12,18,28,0.86) 28%, rgba(4,8,14,0.92) 72%, rgba(255,255,255,0.16) 100%)',
          border: active ? '1.5px solid #4ade80' : '1px solid rgba(255,255,255,0.22)',
          boxShadow: active
            ? '0 0 18px rgba(34, 197, 94, 0.88), 0 0 6px rgba(74, 222, 128, 0.92), inset 0 3px 8px rgba(0,0,0,0.85), inset 1.5px 0 3px rgba(255,255,255,0.35)'
            : 'inset 0 3px 8px rgba(0,0,0,0.9), inset 1px 0 2px rgba(255,255,255,0.18), 0 4px 10px rgba(0,0,0,0.65)',
        }}
      >
        {/* High-res 2,400+ smooth spectrum glass column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-full"
          style={{ background: TUBE_SPECTRUM_GRADIENT }}
        >
          {/* Dimmed veil WITHOUT backdrop-filter so GPU layers never flicker */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: 'rgba(8, 12, 20, 0.56)',
              opacity: blocked ? 1 : 0,
            }}
          />

          {/* Cylindrical glass vertical specular sheen */}
          <div
            className="absolute inset-y-0 left-[12%] w-[26%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.16) 50%, rgba(255,255,255,0.32) 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[26%]"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.38) 100%)',
            }}
          />
        </div>

        {/* Pure GPU translate3d full-height layer: P% translates strictly relative to track height */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            transform: `translate3d(0, ${thumbPct}%, 0)`,
            willChange: 'transform',
          }}
        >
          {/* Stable DOM thumb (never remounted when active/locked changes) */}
          <div
            className={
              active
                ? 'absolute left-1/2 top-0 flex h-[24px] w-[42px] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-2 sm:h-[26px] sm:w-[46px]'
                : 'absolute left-1/2 top-0 flex h-[17px] w-[36px] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-[1.5px] p-[2px] sm:h-[19px] sm:w-[40px]'
            }
            style={
              active
                ? {
                    backgroundColor: previewHex,
                    borderColor: '#4ade80',
                    boxShadow:
                      '0 0 14px rgba(34, 197, 94, 0.92), 0 4px 10px rgba(0,0,0,0.8), inset 0 1.5px 1px rgba(255,255,255,0.68), inset 0 -2px 4px rgba(0,0,0,0.35)',
                  }
                : {
                    background:
                      'linear-gradient(180deg, #e2e8f0 0%, #64748b 55%, #1e293b 100%)',
                    borderColor: 'rgba(255, 255, 255, 0.92)',
                    boxShadow:
                      '0 3px 7px rgba(0,0,0,0.82), inset 0 1px 1px rgba(255,255,255,0.88)',
                  }
            }
          >
            <span
              className={
                active
                  ? 'pointer-events-none absolute inset-x-[4%] top-[1.5px] h-[46%] rounded-full'
                  : 'h-full w-full rounded-full'
              }
              style={
                active
                  ? {
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0) 100%)',
                    }
                  : {
                      backgroundColor: previewHex,
                      boxShadow:
                        'inset 0 1px 1px rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.35)',
                    }
              }
            />
            <span
              className="relative z-10 text-[9.5px] font-black tracking-wider sm:text-[10.5px]"
              style={{
                color: spTextColor,
                textShadow: spTextShadow,
                display: active ? 'inline' : 'none',
              }}
            >
              SP
            </span>
          </div>
        </div>
      </div>

      {/* Crisp label underneath — auto-contrast to live --sp-bg, NO color dot, NO ellipsis */}
      <span
        className="w-full flex-shrink-0 whitespace-nowrap pt-0.5 text-center text-[10px] font-bold leading-tight sm:text-[11px]"
        style={{
          color: active ? 'var(--sp-unlock-text)' : 'var(--sp-text)',
          textShadow: active ? 'var(--sp-unlock-glow)' : 'none',
        }}
      >
        {label}
      </span>
    </div>
  );
}

const ColorTube = memo(ColorTubeInner);
export default ColorTube;
