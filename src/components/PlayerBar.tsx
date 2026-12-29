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
      {/* Mini bar */}
      <div
        className="tactile-card fixed inset-x-0 bottom-16 z-20 border-t backdrop-blur-lg"
        style={{
          backgroundColor: 'var(--theme-surface-glass)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <button
          onClick={onOpen}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-left"
          aria-label="Tam ekran oynatıcı"
        >
          <div
            className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md"
            style={{ backgroundColor: 'var(--theme-surface-elevated)' }}
          >
            {artworkUrl ? (
              <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{ color: 'var(--theme-inactive)' }}
              >
                <Play size={14} />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium" style={{ color: 'var(--theme-text)' }}>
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
            className="p-2"
          >
            <Heart
              size={18}
              className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
              style={track.favorite ? undefined : { color: 'var(--theme-inactive)' }}
            />
          </span>
          <span
            onClick={(e) => {
              e.stopPropagation();
              onTogglePlay();
            }}
            className="p-1"
            style={{ color: 'var(--theme-text)' }}
          >
            {isPlaying ? <Pause size={24} /> : <Play size={24} />}
          </span>
        </button>
        <div className="h-0.5 w-full" style={{ backgroundColor: 'var(--theme-track)' }}>
          <div
            className="h-full transition-[width] duration-200"
            style={{
              width: `${progress}%`,
              backgroundColor: 'var(--theme-active-bright)',
            }}
          />
        </div>
      </div>

      {/* Full screen sheet */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex flex-col pb-6"
          style={{
            background:
              'linear-gradient(to bottom, var(--theme-surface), var(--theme-bg) 55%, var(--theme-bg) 100%)',
          }}
        >
          <div className="flex items-center justify-between px-5 pt-5">
            <button
              onClick={onClose}
              className="rounded-full p-2 active:opacity-75"
              style={{ color: 'var(--theme-text)' }}
              aria-label="Kapat"
            >
              <ChevronUp size={26} />
            </button>
            <span
              className="text-xs font-medium uppercase tracking-widest"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              Şimdi Çalıyor
            </span>
            <div className="w-10" />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center px-8">
            <div
              className="tactile-card relative mb-8 h-64 w-64 overflow-hidden rounded-3xl border shadow-2xl sm:h-72 sm:w-72"
              style={{
                backgroundColor: 'var(--theme-surface-elevated)',
                borderColor: 'var(--theme-border)',
              }}
            >
              {artworkUrl ? (
                <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Play size={48} style={{ color: 'var(--theme-inactive)' }} />
                </div>
              )}
            </div>

            <div className="mb-2 flex w-full items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-bold" style={{ color: 'var(--theme-text)' }}>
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
              <button onClick={onToggleFavorite} className="p-2" aria-label="Favori">
                <Heart
                  size={24}
                  className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
                  style={track.favorite ? undefined : { color: 'var(--theme-inactive)' }}
                />
              </button>
            </div>

            {/* Progress */}
            <div className="w-full">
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
                className="mt-1 flex justify-between text-xs tabular-nums"
                style={{ color: 'var(--theme-text-muted)' }}
              >
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration || track.duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="mt-6 flex w-full items-center justify-between px-2">
              <button
                onClick={onToggleShuffle}
                className="p-2 transition-colors"
                style={{
                  color: shuffle ? 'var(--theme-active-bright)' : 'var(--theme-inactive)',
                }}
                aria-label="Karıştır"
              >
                <Shuffle size={22} />
              </button>
              <button
                onClick={onPrev}
                className="p-2"
                style={{ color: 'var(--theme-text)' }}
                aria-label="Önceki"
              >
                <SkipBack size={32} className="fill-current" />
              </button>
              <button
                onClick={onTogglePlay}
                className="tactile-btn flex h-20 w-20 items-center justify-center rounded-full shadow-lg active:scale-95"
                style={{
                  backgroundColor: 'var(--theme-active)',
                  color: 'var(--theme-active-contrast)',
                }}
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              >
                {isPlaying ? (
                  <Pause size={36} className="fill-current" />
                ) : (
                  <Play size={36} className="fill-current translate-x-0.5" />
                )}
              </button>
              <button
                onClick={onNext}
                className="p-2"
                style={{ color: 'var(--theme-text)' }}
                aria-label="Sonraki"
              >
                <SkipForward size={32} className="fill-current" />
              </button>
              <button
                onClick={onCycleRepeat}
                className="p-2 transition-colors"
                style={{
                  color: repeat !== 'off' ? 'var(--theme-active-bright)' : 'var(--theme-inactive)',
                }}
                aria-label="Tekrar modu"
              >
                <RepeatIcon size={22} />
              </button>
            </div>

            {/* Volume + EQ */}
            <div className="mt-6 flex w-full items-center gap-3">
              <button
                onClick={onToggleMute}
                style={{ color: 'var(--theme-inactive)' }}
                aria-label="Sessize al"
              >
                {muted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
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
                className="rounded-full p-2 active:opacity-75"
                style={{
                  color: sleepActive ? 'var(--theme-active-bright)' : 'var(--theme-inactive)',
                }}
                aria-label="Uyku zamanlayıcısı"
              >
                <Timer size={20} />
              </button>
              <button
                onClick={onOpenEqualizer}
                className="rounded-full p-2 active:opacity-75"
                style={{ color: 'var(--theme-inactive)' }}
                aria-label="Ekolayzır"
              >
                <Sliders size={20} />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
