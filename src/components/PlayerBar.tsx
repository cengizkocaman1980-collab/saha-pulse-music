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
      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-white/10 bg-neutral-900/95 backdrop-blur-lg">
        <button
          onClick={onOpen}
          className="flex w-full items-center gap-3 px-4 py-2.5 text-left"
          aria-label="Tam ekran oynatıcı"
        >
          <div className="h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-neutral-800">
            {artworkUrl ? (
              <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-neutral-600">
                <Play size={14} />
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{track.title}</p>
            <p className="truncate text-xs text-neutral-400">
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
              className={track.favorite ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}
            />
          </span>
          <span
            onClick={(e) => {
              e.stopPropagation();
              onTogglePlay();
            }}
            className="p-1"
          >
            {isPlaying ? (
              <Pause size={24} className="text-white" />
            ) : (
              <Play size={24} className="text-white" />
            )}
          </span>
        </button>
        <div className="h-0.5 w-full bg-white/10">
          <div
            className="h-full bg-emerald-400 transition-[width] duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Full screen sheet */}
      {open && (
        <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-neutral-900 via-neutral-950 to-black pb-6">
          <div className="flex items-center justify-between px-5 pt-5">
            <button onClick={onClose} className="rounded-full p-2 active:bg-white/10" aria-label="Kapat">
              <ChevronUp size={26} className="text-white" />
            </button>
            <span className="text-xs font-medium uppercase tracking-widest text-neutral-400">
              Şimdi Çalıyor
            </span>
            <div className="w-10" />
          </div>

          <div className="flex flex-1 flex-col items-center justify-center px-8">
            <div className="relative mb-8 h-64 w-64 overflow-hidden rounded-3xl bg-neutral-800 shadow-2xl sm:h-72 sm:w-72">
              {artworkUrl ? (
                <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Play size={48} className="text-neutral-700" />
                </div>
              )}
            </div>

            <div className="mb-2 flex w-full items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-xl font-bold text-white">{track.title}</h2>
                <p className="mt-0.5 truncate text-sm text-neutral-400">
                  {track.artist || 'Bilinmeyen Sanatçı'}
                  {track.album ? ` • ${track.album}` : ''}
                </p>
              </div>
              <button onClick={onToggleFavorite} className="p-2" aria-label="Favori">
                <Heart
                  size={24}
                  className={track.favorite ? 'fill-rose-500 text-rose-500' : 'text-neutral-400'}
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
              <div className="mt-1 flex justify-between text-xs text-neutral-400">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration || track.duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="mt-6 flex w-full items-center justify-between px-2">
              <button
                onClick={onToggleShuffle}
                className={`p-2 ${shuffle ? 'text-emerald-400' : 'text-neutral-400'}`}
                aria-label="Karıştır"
              >
                <Shuffle size={22} />
              </button>
              <button onClick={onPrev} className="p-2 text-white" aria-label="Önceki">
                <SkipBack size={32} className="fill-current" />
              </button>
              <button
                onClick={onTogglePlay}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500 text-black shadow-lg active:scale-95"
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              >
                {isPlaying ? (
                  <Pause size={36} className="fill-current" />
                ) : (
                  <Play size={36} className="fill-current translate-x-0.5" />
                )}
              </button>
              <button onClick={onNext} className="p-2 text-white" aria-label="Sonraki">
                <SkipForward size={32} className="fill-current" />
              </button>
              <button
                onClick={onCycleRepeat}
                className={`p-2 ${repeat !== 'off' ? 'text-emerald-400' : 'text-neutral-400'}`}
                aria-label="Tekrar modu"
              >
                <RepeatIcon size={22} />
              </button>
            </div>

            {/* Volume + EQ */}
            <div className="mt-6 flex w-full items-center gap-3">
              <button onClick={onToggleMute} className="text-neutral-400" aria-label="Sessize al">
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
                className={`rounded-full p-2 active:bg-white/10 ${
                  sleepActive ? 'text-emerald-400' : 'text-neutral-300'
                }`}
                aria-label="Uyku zamanlayıcısı"
              >
                <Timer size={20} />
              </button>
              <button
                onClick={onOpenEqualizer}
                className="rounded-full p-2 text-neutral-300 active:bg-white/10"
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
