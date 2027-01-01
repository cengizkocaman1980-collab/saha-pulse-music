import { memo, useCallback, useRef } from 'react';
import {
  COLOR_STEPS,
  buildRoleTubeGradient,
  getAdvancedTubeDisplayValue,
  resolveAdvancedTargetHex,
} from '../../lib/advancedStudio';
import type { AdvancedChannelState, AdvancedTubeRole } from '../../lib/advancedStudio';
import { quantizePosition, relativeLuminance } from '../../lib/theme';

interface Props {
  role: AdvancedTubeRole;
  label: string;
  shortLabel: string;
  channelState: AdvancedChannelState;
  isFocused: boolean;
  locked: boolean;
  onFocus: (role: AdvancedTubeRole) => void;
  onChange: (role: AdvancedTubeRole, nextValue: number) => void;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [6, 182, 212];
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

/**
 * Role-specific vertical 3D crystal-glass slider tube for Advanced Studio:
 * - Hue: 0° (top) -> 360° (bottom)
 * - Saturation, Lightness, Metallic, Reflection, Shadow: 100% (top) -> 0% (bottom)
 */
function AdvancedRoleTubeInner({
  role,
  label,
  shortLabel,
  channelState,
  isFocused,
  locked,
  onFocus,
  onChange,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const value = quantizePosition(channelState[role]);
  // Visual vertical position (0 = top, 1 = bottom)
  const visualPos = role === 'hue' ? value : 1 - value;
  const thumbPct = visualPos * 88 + 6;
  const gradient = buildRoleTubeGradient(role, channelState);
  const previewHex = resolveAdvancedTargetHex(channelState);
  const previewLum = relativeLuminance(hexToRgb(previewHex));
  const thumbTextColor = previewLum > 0.45 ? '#071019' : '#f8fafc';
  const displayValue = getAdvancedTubeDisplayValue(role, value);

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || locked) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pctFromTop = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      const nextVal = role === 'hue' ? pctFromTop : 1 - pctFromTop;
      onChange(role, quantizePosition(nextVal));
    },
    [locked, role, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (locked) return;
    e.preventDefault();
    onFocus(role);
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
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
    onFocus(role);
    const fineStep = 1 / 120;
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(role, quantizePosition(value + fineStep));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(role, quantizePosition(value - fineStep));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(role, 0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(role, 1);
    }
  };

  const activeHighlight = !locked && isFocused;

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col items-center gap-1 select-none">
      {/* Live value readout pill above tube */}
      <span
        className="w-full flex-shrink-0 truncate text-center text-[8.5px] font-extrabold leading-none tabular-nums sm:text-[9.5px]"
        style={{
          color: activeHighlight ? 'var(--sp-active)' : 'var(--sp-text-muted)',
          opacity: locked ? 0.5 : 0.95,
        }}
      >
        {displayValue}
      </span>

      {/* Tall 3D glass vertical role-specific tube */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={locked ? -1 : 0}
        aria-label={`${label} tüpü`}
        aria-valuemin={0}
        aria-valuemax={COLOR_STEPS}
        aria-valuenow={Math.round(value * COLOR_STEPS)}
        aria-disabled={locked}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className={`relative flex w-[28px] flex-1 min-h-[168px] items-center justify-center rounded-full outline-none sm:w-[32px] ${
          locked ? 'pointer-events-none cursor-not-allowed' : 'cursor-ns-resize'
        }`}
        style={{
          touchAction: 'none',
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.28) 0%, rgba(12,18,28,0.84) 28%, rgba(4,8,14,0.9) 72%, rgba(255,255,255,0.2) 100%)',
          border: activeHighlight
            ? '1.5px solid var(--sp-active)'
            : '1px solid rgba(255,255,255,0.26)',
          boxShadow: activeHighlight
            ? '0 0 14px var(--sp-active-glow), inset 0 3px 8px rgba(0,0,0,0.82), inset 1.5px 0 3px rgba(255,255,255,0.4)'
            : 'inset 0 3px 8px rgba(0,0,0,0.86), inset 1px 0 2px rgba(255,255,255,0.22), 0 4px 10px rgba(0,0,0,0.62)',
        }}
      >
        {/* Role-specific dynamic spectrum/material column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-full"
          style={{ background: gradient }}
        >
          {/* Dimmed lock veil */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: 'rgba(8, 12, 20, 0.54)',
              opacity: locked ? 1 : 0,
            }}
          />

          {/* Cylindrical glass vertical specular sheen */}
          <div
            className="absolute inset-y-0 left-[12%] w-[28%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.38) 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[24%]"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.3) 100%)',
            }}
          />
        </div>

        {/* Pure GPU translate3d thumb wrapper */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            transform: `translate3d(0, ${thumbPct}%, 0)`,
            willChange: 'transform',
          }}
        >
          <div
            className={
              activeHighlight
                ? 'absolute left-1/2 top-0 flex h-[22px] w-[40px] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-2 sm:h-[24px] sm:w-[44px]'
                : 'absolute left-1/2 top-0 flex h-[17px] w-[34px] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-[1.5px] sm:h-[19px] sm:w-[38px]'
            }
            style={{
              backgroundColor: previewHex,
              borderColor: activeHighlight ? '#ffffff' : 'rgba(255, 255, 255, 0.85)',
              opacity: locked ? 0.58 : 1,
              boxShadow: activeHighlight
                ? '0 0 12px var(--sp-active-glow), 0 3px 9px rgba(0,0,0,0.8), inset 0 1.5px 1px rgba(255,255,255,0.72), inset 0 -2px 4px rgba(0,0,0,0.35)'
                : '0 3px 7px rgba(0,0,0,0.82), inset 0 1px 1px rgba(255,255,255,0.68), inset 0 -1.5px 3px rgba(0,0,0,0.35)',
            }}
          >
            <span
              className="pointer-events-none absolute inset-x-[6%] top-[1.5px] h-[44%] rounded-full"
              style={{
                background:
                  'linear-gradient(180deg, rgba(255,255,255,0.66) 0%, rgba(255,255,255,0) 100%)',
              }}
            />
            {activeHighlight && (
              <span
                className="relative z-10 h-[3px] w-[14px] rounded-full"
                style={{ backgroundColor: thumbTextColor, opacity: 0.85 }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Role label underneath each tube */}
      <span
        className="w-full flex-shrink-0 whitespace-nowrap pt-0.5 text-center text-[9.5px] font-bold leading-tight sm:text-[10.5px]"
        style={{
          color: activeHighlight ? 'var(--sp-active)' : 'var(--sp-text)',
          opacity: locked ? 0.6 : 1,
        }}
      >
        {shortLabel}
      </span>
    </div>
  );
}

const AdvancedRoleTube = memo(AdvancedRoleTubeInner);
export default AdvancedRoleTube;
