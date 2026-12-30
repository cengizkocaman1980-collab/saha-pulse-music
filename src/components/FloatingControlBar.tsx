import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

const POS_STORAGE_KEY = 'sp_music_floating_bar_pos';
const EDGE_MARGIN = 8;
const DRAG_THRESHOLD_PX = 6;
const IDLE_DIM_MS = 3500;

interface Point {
  x: number;
  y: number;
}

interface Props {
  visible: boolean;
  isPlaying: boolean;
  muted: boolean;
  volume: number;
  hasTrack: boolean;
  onToggleMute: () => void;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
}

function clampPos(pos: Point, width: number, height: number): Point {
  const maxX = Math.max(EDGE_MARGIN, window.innerWidth - width - EDGE_MARGIN);
  const maxY = Math.max(EDGE_MARGIN, window.innerHeight - height - EDGE_MARGIN);
  return {
    x: Math.min(maxX, Math.max(EDGE_MARGIN, Math.round(pos.x))),
    y: Math.min(maxY, Math.max(EDGE_MARGIN, Math.round(pos.y))),
  };
}

function loadSavedPos(): Point | null {
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Point>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number' && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
      return { x: parsed.x, y: parsed.y };
    }
    return null;
  } catch {
    return null;
  }
}

function savePos(pos: Point): void {
  try {
    localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}

function getDefaultPos(width: number, height: number): Point {
  return clampPos(
    {
      x: (window.innerWidth - width) / 2,
      y: window.innerHeight - height - 144,
    },
    width,
    height
  );
}

/**
 * Compact semi-transparent frosted floating pill control bar:
 * - Freely draggable anywhere from any point on the pill (Pointer Events + touch-action: none).
 * - Tap vs drag threshold: >6px movement is a drag (suppresses accidental button click).
 * - Clamped within 8px of all viewport edges and persisted in `sp_music_floating_bar_pos`.
 * - Auto-dims to 0.72 after 3.5s idle; snaps to 1.0 on interaction.
 */
export default function FloatingControlBar({
  visible,
  isPlaying,
  muted,
  volume,
  hasTrack,
  onToggleMute,
  onPrev,
  onTogglePlay,
  onNext,
}: Props) {
  const pillRef = useRef<HTMLDivElement>(null);
  const posRef = useRef<Point>({ x: 16, y: 120 });
  const [pos, setPos] = useState<Point>(() => {
    if (typeof window === 'undefined') return { x: 16, y: 120 };
    const saved = loadSavedPos();
    const initial = saved ? clampPos(saved, 184, 44) : getDefaultPos(184, 44);
    posRef.current = initial;
    return initial;
  });

  const [idleDim, setIdleDim] = useState(false);
  const idleTimerRef = useRef<number | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
    captured: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);

  const bumpActivity = useCallback(() => {
    setIdleDim(false);
    if (idleTimerRef.current != null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      setIdleDim(true);
      idleTimerRef.current = null;
    }, IDLE_DIM_MS);
  }, []);

  useEffect(() => {
    if (!visible) return;
    bumpActivity();
    return () => {
      if (idleTimerRef.current != null) window.clearTimeout(idleTimerRef.current);
    };
  }, [visible, bumpActivity]);

  // Keep inside viewport on initial measure and resize/orientation change
  useEffect(() => {
    const syncBounds = () => {
      const el = pillRef.current;
      const w = el?.offsetWidth || 184;
      const h = el?.offsetHeight || 44;
      const next = clampPos(posRef.current, w, h);
      posRef.current = next;
      setPos(next);
    };
    syncBounds();
    window.addEventListener('resize', syncBounds);
    return () => window.removeEventListener('resize', syncBounds);
  }, [visible]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    bumpActivity();
    suppressClickRef.current = false;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origX: posRef.current.x,
      origY: posRef.current.y,
      moved: false,
      captured: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const dx = e.clientX - st.startX;
    const dy = e.clientY - st.startY;
    if (!st.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      st.moved = true;
      suppressClickRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
        st.captured = true;
      } catch {
        // ignore
      }
    }
    if (!st.moved) return;
    e.preventDefault();
    const el = pillRef.current;
    const w = el?.offsetWidth || 184;
    const h = el?.offsetHeight || 44;
    const next = clampPos({ x: st.origX + dx, y: st.origY + dy }, w, h);
    posRef.current = next;
    if (el) {
      el.style.transform = `translate3d(${next.x}px, ${next.y}px, 0)`;
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = dragRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    if (st.captured) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
    dragRef.current = null;
    if (st.moved) {
      setPos(posRef.current);
      savePos(posRef.current);
      // Clear suppression after current click cycle finishes
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 60);
    }
    bumpActivity();
  };

  const runAction = (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
    if (suppressClickRef.current) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    bumpActivity();
    fn();
  };

  if (!visible) return null;

  const isMuted = muted || volume === 0;

  return (
    <div
      ref={pillRef}
      role="toolbar"
      aria-label="Gezinen kontrol çubuğu"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onPointerEnter={bumpActivity}
      className="sp-floating-pill fixed left-0 top-0 z-[9500] flex h-[44px] items-center gap-1 rounded-full px-[10px] py-[4px] select-none cursor-grab active:cursor-grabbing"
      style={{
        transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
        touchAction: 'none',
        opacity: idleDim ? 0.72 : 1,
        willChange: 'transform, opacity',
        borderColor: isPlaying ? 'var(--sp-active-border)' : undefined,
      }}
    >
      {/* 1. Mute / Unmute */}
      <button
        type="button"
        onClick={runAction(onToggleMute)}
        aria-label={isMuted ? 'Sesi aç' : 'Sesi kapat'}
        title={isMuted ? 'Sesi aç' : 'Sesi kapat'}
        className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-full text-white transition-transform hover:bg-white/15 active:scale-90"
        style={isMuted ? { color: '#fb7185' } : undefined}
      >
        {isMuted ? <VolumeX size={17} strokeWidth={2.4} /> : <Volume2 size={17} strokeWidth={2.4} />}
      </button>

      {/* 2. Previous */}
      <button
        type="button"
        onClick={runAction(onPrev)}
        disabled={!hasTrack}
        aria-label="Önceki parça"
        title="Önceki"
        className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-full text-white transition-transform hover:bg-white/15 active:scale-90 disabled:opacity-45"
      >
        <SkipBack size={16} className="fill-current" />
      </button>

      {/* 3. Play / Pause */}
      <button
        type="button"
        onClick={runAction(onTogglePlay)}
        aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
        title={isPlaying ? 'Duraklat' : 'Oynat'}
        className="flex h-[34px] w-[36px] flex-shrink-0 items-center justify-center rounded-full transition-transform hover:brightness-110 active:scale-90"
        style={
          isPlaying
            ? {
                backgroundColor: 'var(--sp-active)',
                color: 'var(--sp-active-contrast)',
                boxShadow: '0 0 10px var(--sp-active-glow)',
              }
            : {
                backgroundColor: 'rgba(255, 255, 255, 0.16)',
                color: '#ffffff',
              }
        }
      >
        {isPlaying ? (
          <Pause size={17} className="fill-current" />
        ) : (
          <Play size={17} className="translate-x-[1px] fill-current" />
        )}
      </button>

      {/* 4. Next */}
      <button
        type="button"
        onClick={runAction(onNext)}
        disabled={!hasTrack}
        aria-label="Sonraki parça"
        title="Sonraki"
        className="flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-full text-white transition-transform hover:bg-white/15 active:scale-90 disabled:opacity-45"
      >
        <SkipForward size={16} className="fill-current" />
      </button>
    </div>
  );
}
