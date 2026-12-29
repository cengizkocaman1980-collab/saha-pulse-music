import {
  ChevronUp,
  Heart,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Track } from '../lib/db';
import type { RepeatMode } from '../lib/usePlayer';
import { formatTime } from '../lib/format';
import { Sliders, Timer } from 'lucide-react';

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

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;

  return (
    <>
      {/* 3D Glossy Mini Bar */}
      <div className="fixed inset-x-2 bottom-[66px] z-20">
        <div className="glass-3d-card rounded-2xl">
          <button
            onClick={onOpen}
            className="flex w-full items-center gap-3 px-3 py-2 text-left"
            aria-label="Tam ekran oynatıcı"
          >
            <div
              className="glass-3d-icon-box h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl"
              style={{ backgroundColor: 'var(--theme-surface-elevated)' }}
            >
              {artworkUrl ? (
                <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center"
                  style={{ color: 'var(--theme-inactive)' }}
                >
                  <Play size={15} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold" style={{ color: 'var(--theme-text)' }}>
                {track.title}
              </p>
              <p className="truncate text-xs" style={{ color: 'var(--theme-text-muted)' }}>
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
                style={track.favorite ? undefined : { color: 'var(--theme-inactive)' }}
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
          <div className="h-1 w-full" style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
            <div
              className="h-full transition-[width] duration-200"
              style={{
                width: `${progress}%`,
                background:
                  'linear-gradient(90deg, var(--theme-active), var(--theme-active-bright))',
                boxShadow: '0 0 8px var(--theme-active-glow)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Full Screen 3D Hardware "Şimdi Çalıyor" Sheet */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col pb-6"
          style={{
            background:
              'radial-gradient(circle at 50% 18%, var(--theme-surface) 0%, var(--theme-bg) 58%, #020408 100%)',
          }}
        >
          <header className="glass-3d-topbar flex items-center justify-between px-4 py-3">
            <button
              onClick={onClose}
              className="glass-3d-btn flex h-10 w-10 items-center justify-center rounded-xl text-white"
              aria-label="Kapat"
            >
              <ChevronUp size={22} />
            </button>
            <span
              className="text-xs font-extrabold uppercase tracking-[0.2em]"
              style={{ color: 'var(--theme-topbar-text)' }}
            >
              Şimdi Çalıyor
            </span>
            <div className="w-10" />
          </header>

          <div className="flex flex-1 flex-col items-center justify-center px-6 sm:px-8">
            {/* 3D Chrome-Glass Framed Album Art */}
            <div className="glass-3d-console-outer mb-7 rounded-[30px] p-2">
              <div
                className="glass-3d-icon-box relative h-60 w-60 overflow-hidden rounded-[22px] sm:h-72 sm:w-72"
                style={{ backgroundColor: 'var(--theme-surface-elevated)' }}
              >
                {artworkUrl ? (
                  <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Play size={56} style={{ color: 'var(--theme-inactive)' }} />
                  </div>
                )}
              </div>
            </div>

            <div className="mb-3 flex w-full max-w-md items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-extrabold" style={{ color: 'var(--theme-text)' }}>
                  {track.title}
                </h2>
                <p
                  className="mt-0.5 truncate text-sm"
                  style={{ color: 'var(--theme-text-muted)' }}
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
                  style={track.favorite ? undefined : { color: 'var(--theme-inactive)' }}
                />
              </button>
            </div>

            {/* 3D Progress Rail */}
            <div className="w-full max-w-md">
              <input
                type="range"
                min={0}
                max={duration || track.duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || track.duration || 0)}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="progress-range w-full"
                aria-label="İlerleme"
              />
              <div
                className="mt-1 flex justify-between text-xs font-semibold tabular-nums"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration || track.duration)}</span>
              </div>
            </div>

            {/* 3D Hardware Playback Controls */}
            <div className="mt-6 flex w-full max-w-md items-center justify-between px-1">
              <button
                onClick={onToggleShuffle}
                className={`glass-3d-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
                  shuffle ? 'glass-3d-btn-active' : ''
                }`}
                style={shuffle ? undefined : { color: 'var(--theme-inactive)' }}
                aria-label="Karıştır"
              >
                <Shuffle size={19} />
              </button>
              <button
                onClick={onPrev}
                className="glass-3d-btn flex h-14 w-14 items-center justify-center rounded-full"
                style={{ color: 'var(--theme-text)' }}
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
                style={{ color: 'var(--theme-text)' }}
                aria-label="Sonraki"
              >
                <SkipForward size={26} className="fill-current" />
              </button>
              <button
                onClick={onCycleRepeat}
                className={`glass-3d-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
                  repeat !== 'off' ? 'glass-3d-btn-active' : ''
                }`}
                style={repeat !== 'off' ? undefined : { color: 'var(--theme-inactive)' }}
                aria-label="Tekrar modu"
              >
                <RepeatIcon size={19} />
              </button>
            </div>

            {/* Volume + Sleep + EQ 3D Control Strip */}
            <div className="glass-3d-inset mt-7 flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3 py-2.5">
              <button
                onClick={onToggleMute}
                className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                style={{ color: 'var(--theme-inactive)' }}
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
                aria-label="Ses seviyesi"
              />
              <button
                onClick={onOpenSleepTimer}
                className={`glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
                  sleepActive ? 'glass-3d-btn-active' : ''
                }`}
                style={sleepActive ? undefined : { color: 'var(--theme-inactive)' }}
                aria-label="Uyku zamanlayıcısı"
              >
                <Timer size={17} />
              </button>
              <button
                onClick={onOpenEqualizer}
                className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                style={{ color: 'var(--theme-inactive)' }}
                aria-label="Ekolayzır"
              >
                <Sliders size={17} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
