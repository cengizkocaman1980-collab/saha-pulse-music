import { useCallback, useRef } from 'react';
import {
  TUBE_SPECTRUM_GRADIENT,
  getChannelDisplayHex,
} from '../../lib/theme';
import type { TubeChannelKey } from '../../lib/theme';

interface Props {
  channelKey: TubeChannelKey;
  label: string;
  position: number; // 0 (top) .. 1 (bottom)
  isActive: boolean; // neon-green selected/active channel
  isLocked: boolean; // channel toggle locked OR master locked
  masterLocked: boolean;
  onToggleChannel: () => void;
  onSelectChannel: () => void;
  onChange: (nextPos: number) => void;
}

export default function ColorTube({
  channelKey,
  label,
  position,
  isActive,
  isLocked,
  masterLocked,
  onToggleChannel,
  onSelectChannel,
  onChange,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const clampedPos = Math.min(1, Math.max(0, position));
  const previewHex = getChannelDisplayHex(channelKey, clampedPos);
  const interactionBlocked = masterLocked || isLocked;

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el || interactionBlocked) return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      const pct = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      onChange(Number(pct.toFixed(4)));
    },
    [interactionBlocked, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (masterLocked) return;
    if (!isActive || isLocked) {
      // First tap activates/selects this channel so users can grab any tube naturally
      onSelectChannel();
      return;
    }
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
    if (!draggingRef.current || interactionBlocked) return;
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
    if (interactionBlocked) return;
    const step = 0.02;
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      onChange(Math.max(0, Number((clampedPos - step).toFixed(4))));
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      onChange(Math.min(1, Number((clampedPos + step).toFixed(4))));
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChange(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChange(1);
    }
  };

  const toggleOn = isActive && !isLocked;

  return (
    <div className="flex min-w-0 flex-col items-center gap-2 select-none">
      {/* C) Per-Channel 3D Capsule Lock Toggle Switch */}
      <button
        type="button"
        onClick={onToggleChannel}
        disabled={masterLocked}
        aria-label={`${label} kanalı ${toggleOn ? 'aktif' : 'kilitli'}`}
        aria-pressed={toggleOn}
        className={`relative flex h-6 w-11 flex-shrink-0 items-center rounded-full px-[3px] transition-all active:scale-95 disabled:opacity-55 ${
          toggleOn ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
        }`}
      >
        <span
          className="glass-3d-knob h-4 w-4 rounded-full transition-transform duration-150"
          style={{
            transform: toggleOn ? 'translateX(19px)' : 'translateX(0px)',
          }}
        />
      </button>

      {/* D) Thin Recessed 3D Glass Vertical Spectrum Tube */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={interactionBlocked ? -1 : 0}
        aria-label={`${label} renk tüpü`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(clampedPos * 100)}
        aria-disabled={interactionBlocked}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
        className={`relative flex h-52 w-[26px] items-center justify-center rounded-full outline-none transition-all duration-150 sm:h-60 sm:w-[30px] ${
          interactionBlocked ? 'cursor-pointer' : 'cursor-ns-resize'
        }`}
        style={{
          touchAction: 'none',
          background:
            'linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(12,18,28,0.85) 28%, rgba(4,8,14,0.92) 72%, rgba(255,255,255,0.16) 100%)',
          border: isActive && !isLocked
            ? '1.5px solid #4ade80'
            : '1px solid rgba(255,255,255,0.22)',
          boxShadow:
            isActive && !isLocked
              ? '0 0 18px rgba(34, 197, 94, 0.85), 0 0 6px rgba(74, 222, 128, 0.9), inset 0 3px 8px rgba(0,0,0,0.85), inset 1.5px 0 3px rgba(255,255,255,0.35)'
              : 'inset 0 3px 8px rgba(0,0,0,0.9), inset 1px 0 2px rgba(255,255,255,0.18), 0 4px 10px rgba(0,0,0,0.65)',
        }}
      >
        {/* Inner glass spectrum column */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-full"
          style={{ background: TUBE_SPECTRUM_GRADIENT }}
        >
          {/* Smoky dark translucent glass filter for passive/locked tubes */}
          {(!isActive || isLocked || masterLocked) && (
            <div
              className="absolute inset-0 transition-opacity duration-200"
              style={{
                backgroundColor: 'rgba(8, 12, 20, 0.54)',
                backdropFilter: 'saturate(0.55) blur(0.6px)',
              }}
            />
          )}

          {/* Cylindrical vertical specular glass sheen */}
          <div
            className="absolute inset-y-0 left-[12%] w-[26%]"
            style={{
              background:
                'linear-gradient(180deg, rgba(255,255,255,0.58) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0.38) 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-[26%]"
            style={{
              background:
                'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.42) 100%)',
            }}
          />
        </div>

        {/* 3D Metallic Handle Knob (SP neon-green on Active; compact white-rimmed metallic on Passive) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-[box-shadow,transform] duration-150"
          style={{
            top: `calc(${clampedPos * 100}% * 0.86 + 7%)`,
          }}
        >
          {isActive && !isLocked ? (
            <div
              className="relative flex h-6 w-11 items-center justify-center rounded-full border-2 sm:h-7 sm:w-12"
              style={{
                background:
                  'linear-gradient(180deg, #4b5a6e 0%, #17212e 50%, #090e16 100%)',
                borderColor: '#4ade80',
                boxShadow:
                  '0 0 14px rgba(34, 197, 94, 0.9), 0 4px 10px rgba(0,0,0,0.85), inset 0 1.5px 1px rgba(255,255,255,0.78), inset 0 -2px 4px rgba(0,0,0,0.65)',
              }}
            >
              {/* Glossy top sheen on SP handle */}
              <span
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0) 100%)',
                }}
              />
              {/* Color indicator rim dot + SP text */}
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
              className="relative h-4 w-9 rounded-full border-[1.5px] sm:h-[18px] sm:w-10"
              style={{
                background:
                  'linear-gradient(180deg, #d7e2f0 0%, #64748b 52%, #1e293b 100%)',
                borderColor: 'rgba(255, 255, 255, 0.9)',
                boxShadow:
                  '0 3px 7px rgba(0,0,0,0.85), inset 0 1.5px 1px rgba(255,255,255,0.92), inset 0 -2px 3px rgba(0,0,0,0.45)',
              }}
            >
              <span
                className="absolute inset-x-2 top-1/2 h-[3px] -translate-y-1/2 rounded-full"
                style={{
                  backgroundColor: previewHex,
                  boxShadow: `0 0 5px ${previewHex}`,
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Color dot + Short label underneath */}
      <button
        type="button"
        onClick={onSelectChannel}
        className="flex w-full flex-col items-center gap-1 pt-0.5 active:scale-95"
      >
        <span
          className="h-2.5 w-2.5 rounded-full border border-white/70"
          style={{
            backgroundColor: previewHex,
            boxShadow:
              isActive && !isLocked
                ? `0 0 8px ${previewHex}, 0 0 4px #4ade80`
                : '0 1px 3px rgba(0,0,0,0.8)',
          }}
        />
        <span
          className="w-full truncate text-center text-[10px] font-bold leading-none sm:text-[11px]"
          style={{
            color: isActive && !isLocked ? '#4ade80' : 'var(--theme-text-muted)',
            textShadow:
              isActive && !isLocked
                ? '0 0 8px rgba(34, 197, 94, 0.65)'
                : 'none',
          }}
        >
          {label}
        </span>
      </button>
    </div>
  );
}
