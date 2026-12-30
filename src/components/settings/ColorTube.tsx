import { useCallback, useRef } from 'react';
import {
  COLOR_STEPS,
  TUBE_SPECTRUM_GRADIENT,
  getChannelDisplayHex,
  quantizePosition,
} from '../../lib/theme';
import type { TubeChannelKey } from '../../lib/theme';

interface Props {
  channelKey: TubeChannelKey;
  label: string;
  position: number; // 0 (top) .. 1 (bottom)
  isUnlocked: boolean; // strictly AT MOST 1 channel unlocked across all 7
  masterLocked: boolean;
  onToggleChannel: () => void;
  onChange: (nextPos: number) => void;
}

export default function ColorTube({
  channelKey,
  label,
  position,
  isUnlocked,
  masterLocked,
  onToggleChannel,
  onChange,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const clampedPos = quantizePosition(position);
  const previewHex = getChannelDisplayHex(channelKey, clampedPos);
  const active = isUnlocked && !masterLocked;
  const blocked = !active;

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || blocked) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      onChange(quantizePosition(pct));
    },
    [blocked, onChange]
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
    const fineStep = 1 / 200; // crisp keyboard fine-step inside 2,400+ resolution engine
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(quantizePosition(clampedPos - fineStep));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(quantizePosition(clampedPos + fineStep));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(1);
    }
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col items-center gap-1.5 select-none">
      {/* C) Compact recessed-bezel horizontal capsule lock switch (no text) */}
      <div className="sp-switch-bezel flex-shrink-0">
        <button
          type="button"
          onClick={onToggleChannel}
          disabled={masterLocked}
          aria-label={`${label} kanalı ${active ? 'açık' : 'kilitli'}`}
          aria-pressed={active}
          className={`relative flex h-[18px] w-[36px] items-center rounded-full px-[2px] transition-all active:scale-95 disabled:opacity-50 ${
            active ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
          }`}
        >
          <span
            className="glass-3d-knob h-[13px] w-[13px] rounded-full transition-transform duration-150"
            style={{
              transform: active ? 'translateX(17px)' : 'translateX(0px)',
            }}
          />
        </button>
      </div>

      {/* D) Tall thin 3D glass vertical high-res spectrum tube */}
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
        className={`relative flex w-[26px] flex-1 min-h-[160px] items-center justify-center rounded-full outline-none transition-all duration-150 sm:w-[30px] ${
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
          {/* Smoky frosted glass lock filter for all locked channels */}
          {blocked && (
            <div
              className="absolute inset-0 transition-opacity duration-200"
              style={{
                backgroundColor: 'rgba(8, 12, 20, 0.56)',
                backdropFilter: 'saturate(0.45) blur(0.6px)',
              }}
            />
          )}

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

        {/* 3D Metallic Knob Handle (SP neon-green on Active; white-rimmed compact on Locked) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-[box-shadow,transform] duration-100"
          style={{
            top: `calc(${clampedPos * 100}% * 0.9 + 5%)`,
          }}
        >
          {active ? (
            <div
              className="relative flex h-[24px] w-[42px] items-center justify-center rounded-full border-2 sm:h-[26px] sm:w-[46px]"
              style={{
                background:
                  'linear-gradient(180deg, #4b5a6e 0%, #17212e 50%, #090e16 100%)',
                borderColor: '#4ade80',
                boxShadow:
                  '0 0 14px rgba(34, 197, 94, 0.92), 0 4px 10px rgba(0,0,0,0.85), inset 0 1.5px 1px rgba(255,255,255,0.78), inset 0 -2px 4px rgba(0,0,0,0.65)',
              }}
            >
              <span
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)',
                }}
              />
              <span
                className="relative z-10 text-[9px] font-black tracking-wider sm:text-[10px]"
                style={{
                  color: '#e6fff2',
                  textShadow: `0 0 6px ${previewHex}, 0 1px 2px rgba(0,0,0,0.9)`,
                }}
              >
                SP
              </span>
            </div>
          ) : (
            <div
              className="relative h-[15px] w-[34px] rounded-full border-[1.5px] sm:h-[17px] sm:w-[38px]"
              style={{
                background:
                  'linear-gradient(180deg, #d7e2f0 0%, #64748b 52%, #1e293b 100%)',
                borderColor: 'rgba(255, 255, 255, 0.9)',
                boxShadow:
                  '0 3px 7px rgba(0,0,0,0.85), inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 3px rgba(0,0,0,0.45)',
              }}
            >
              <span
                className="absolute inset-x-1.5 top-1/2 h-[3px] -translate-y-1/2 rounded-full"
                style={{
                  backgroundColor: previewHex,
                  boxShadow: `0 0 4px ${previewHex}`,
                }}
              />
            </div>
          )}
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
