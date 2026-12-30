import {
  ChevronDown,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import type { Track } from '../lib/db';
import type { RepeatMode } from '../lib/usePlayer';
import { formatTime } from '../lib/format';

export interface PlayerBarProps {
  track: Track | null;
  artworkUrl?: string;
  onOpenSleepTimer: () => void;
  sleepActive: boolean;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  repeat: RepeatMode;
  shuffle: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (t: number) => void;
  onVolume: (v: number) => void;
  onToggleMute: () => void;
  onCycleRepeat: () => void;
  onToggleShuffle: () => void;
  onToggleFavorite: () => void;
  onOpen: () => void;
  open: boolean;
  onClose: () => void;
  onOpenEqualizer: () => void;
}

export default function PlayerBar(props: PlayerBarProps) {
  const {
    track,
    artworkUrl,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    repeat,
    shuffle,
    onTogglePlay,
    onNext,
    onPrev,
    onSeek,
    onVolume,
    onToggleMute,
    onCycleRepeat,
    onToggleShuffle,
    onToggleFavorite,
    onOpen,
    open,
    onClose,
    onOpenEqualizer,
    onOpenSleepTimer,
    sleepActive,
  } = props;

  if (!track) return null;

  const totalDur = duration || track.duration || 0;
  const progress = totalDur > 0 ? Math.min(100, (currentTime / totalDur) * 100) : 0;
  const volPct = (muted ? 0 : volume) * 100;
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;

  return (
    <>
      {/* Mini Bar */}
      <div className="fixed inset-x-2 bottom-[66px] z-20">
        <div className="glass-3d-card rounded-2xl">
          <button
            onClick={onOpen}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left"
            aria-label="Tam ekran oynatıcı"
          >
            <div
              className="sp-music-stage h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl"
              style={{ borderWidth: '1px' }}
            >
              {artworkUrl ? (
                <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ color: 'var(--sp-music-fg)' }}
                >
                  <Play size={15} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="text-sm font-bold leading-snug line-clamp-1"
                style={{ color: 'var(--sp-surface-text)' }}
              >
                {track.title}
              </p>
              <p
                className="text-xs leading-tight line-clamp-1"
                style={{ color: 'var(--sp-surface-muted)' }}
              >
                {track.artist || 'Bilinmeyen Sanatçı'}
              </p>
            </div>
            <span
              onClick={(e) => {
                e.stopPropagation();
                onToggleFavorite();
              }}
              className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
            >
              <Heart
                size={16}
                className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
              />
            </span>
            <span
              onClick={(e) => {
                e.stopPropagation();
                onTogglePlay();
              }}
              className="glass-3d-btn glass-3d-btn-active flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full"
            >
              {isPlaying ? (
                <Pause size={18} className="fill-current" />
              ) : (
                <Play size={18} className="fill-current translate-x-[1px]" />
              )}
            </span>
          </button>
          <div className="h-1.5 w-full" style={{ backgroundColor: 'var(--sp-track-bg)' }}>
            <div
              className="h-full transition-[width] duration-200"
              style={{
                width: `${progress}%`,
                background: 'linear-gradient(90deg, var(--sp-active), var(--sp-active-bright))',
                boxShadow: '0 0 8px var(--sp-active-glow)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Full Screen "Şimdi Çalıyor" Sheet */}
      {open && (
        <div className="sp-outer-frame fixed inset-0 z-50 flex flex-col">
          <header className="glass-3d-topbar flex items-center justify-between px-3.5 py-2.5">
            <button
              onClick={onClose}
              className="glass-3d-btn flex h-10 w-10 items-center justify-center rounded-xl"
              aria-label="Kapat"
            >
              <ChevronDown size={22} />
            </button>
            <span
              className="text-xs font-extrabold uppercase tracking-[0.18em]"
              style={{ color: 'var(--sp-frame-text)' }}
            >
              Şimdi Çalıyor
            </span>
            <div className="w-10" />
          </header>

          {/* Rounded Inner Main Panel filled directly by --sp-bg (Fon) */}
          <div className="flex min-h-0 flex-1 flex-col px-1.5 pb-1.5 pt-1.5 sm:px-2 sm:pb-2 sm:pt-2">
            <div className="sp-main-panel flex flex-1 flex-col items-center justify-center overflow-y-auto rounded-[24px] px-5 py-5 sm:px-8">
              {/* Large Center Album Art / Play Box filled directly by --sp-music-bg (M.Fonu), independent of Fon! */}
              <div className="glass-3d-card mb-6 rounded-[30px] p-2">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  className="sp-music-stage relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-[22px] transition-transform active:scale-[0.98] sm:h-68 sm:w-68"
                >
                  {artworkUrl ? (
                    <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div
                      className="flex h-full w-full flex-col items-center justify-center gap-2"
                      style={{ color: 'var(--sp-music-fg)' }}
                    >
                      {isPlaying ? (
                        <Pause size={64} className="opacity-85" />
                      ) : (
                        <Play size={64} className="translate-x-1 opacity-85" />
                      )}
                    </div>
                  )}
                </button>
              </div>

              <div className="mb-3 flex w-full max-w-md items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h2
                    className="text-xl font-extrabold leading-tight"
                    style={{ color: 'var(--sp-text)' }}
                  >
                    {track.title}
                  </h2>
                  <p
                    className="mt-0.5 text-sm"
                    style={{ color: 'var(--sp-text-muted)' }}
                  >
                    {track.artist || 'Bilinmeyen Sanatçı'}
                    {track.album ? ` • ${track.album}` : ''}
                  </p>
                </div>
                <button
                  onClick={onToggleFavorite}
                  className="glass-3d-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl"
                  aria-label="Favori"
                >
                  <Heart
                    size={20}
                    className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
                  />
                </button>
              </div>

              {/* Progress Rail filled directly by --sp-active */}
              <div className="w-full max-w-md">
                <input
                  type="range"
                  min={0}
                  max={totalDur}
                  step={0.1}
                  value={Math.min(currentTime, totalDur)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  className="progress-range w-full"
                  style={{ '--range-pct': `${progress}%` } as CSSProperties}
                  aria-label="İlerleme"
                />
                <div
                  className="mt-1 flex justify-between text-xs font-semibold tabular-nums"
                  style={{ color: 'var(--sp-text-muted)' }}
                >
                  <span>{formatTime(currentTime)}</span>
                  <span>{formatTime(totalDur)}</span>
                </div>
              </div>

              {/* Playback Controls: Active Play/Pause -> --sp-active, Passive buttons -> --sp-passive */}
              <div className="mt-5 flex w-full max-w-md items-center justify-between px-1">
                <button
                  onClick={onToggleShuffle}
                  className={`glass-3d-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
                    shuffle ? 'glass-3d-btn-active' : ''
                  }`}
                  aria-label="Karıştır"
                >
                  <Shuffle size={19} />
                </button>
                <button
                  onClick={onPrev}
                  className="glass-3d-btn flex h-14 w-14 items-center justify-center rounded-full"
                  aria-label="Önceki"
                >
                  <SkipBack size={26} className="fill-current" />
                </button>
                <button
                  onClick={onTogglePlay}
                  className="glass-3d-btn glass-3d-btn-active flex h-20 w-20 items-center justify-center rounded-full"
                  aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                >
                  {isPlaying ? (
                    <Pause size={34} className="fill-current" />
                  ) : (
                    <Play size={34} className="fill-current translate-x-0.5" />
                  )}
                </button>
                <button
                  onClick={onNext}
                  className="glass-3d-btn flex h-14 w-14 items-center justify-center rounded-full"
                  aria-label="Sonraki"
                >
                  <SkipForward size={26} className="fill-current" />
                </button>
                <button
                  onClick={onCycleRepeat}
                  className={`glass-3d-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
                    repeat !== 'off' ? 'glass-3d-btn-active' : ''
                  }`}
                  aria-label="Tekrar modu"
                >
                  <RepeatIcon size={19} />
                </button>
              </div>

              {/* Volume + Sleep + EQ Strip */}
              <div className="sp-inset-surface mt-6 flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3 py-2.5">
                <button
                  onClick={onToggleMute}
                  className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                  aria-label="Sessize al"
                >
                  {muted || volume === 0 ? <VolumeX size={17} /> : <Volume2 size={17} />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={muted ? 0 : volume}
                  onChange={(e) => onVolume(Number(e.target.value))}
                  className="progress-range flex-1"
                  style={{ '--range-pct': `${volPct}%` } as CSSProperties}
                  aria-label="Ses seviyesi"
                />
                <button
                  onClick={onOpenSleepTimer}
                  className={`glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
                    sleepActive ? 'glass-3d-btn-active' : ''
                  }`}
                  aria-label="Uyku zamanlayıcısı"
                >
                  <Timer size={17} />
                </button>
                <button
                  onClick={onOpenEqualizer}
                  className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                  aria-label="Ekolayzır"
                >
                  <Sliders size={17} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
