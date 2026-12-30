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
import { useState } from 'react';
import type { CSSProperties } from 'react';
import type { Track } from '../lib/db';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from '../lib/screenThemes';
import type { RepeatMode } from '../lib/usePlayer';
import { formatTime } from '../lib/format';
import ScreenThemeBackdrop from './ScreenThemeBackdrop';

export interface PlayerBarProps {
  track: Track | null;
  artworkUrl?: string;
  activeScreenTheme: ScreenThemeSelection;
  activeScreenThemeUrl?: string | null;
  activeScreenThemeMeta?: UploadedScreenThemeMeta | null;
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

function FullscreenEnterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9V5a1 1 0 0 1 1-1h4" />
      <path d="M20 9V5a1 1 0 0 0-1-1h-4" />
      <path d="M4 15v4a1 1 0 0 0 1 1h4" />
      <path d="M20 15v4a1 1 0 0 1-1 1h-4" />
    </svg>
  );
}

function FullscreenExitIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 4v4a1 1 0 0 1-1 1H4" />
      <path d="M15 4v4a1 1 0 0 0 1 1h4" />
      <path d="M9 20v-4a1 1 0 0 0-1-1H4" />
      <path d="M15 20v-4a1 1 0 0 1 1-1h4" />
    </svg>
  );
}

export default function PlayerBar(props: PlayerBarProps) {
  const {
    track,
    artworkUrl,
    activeScreenTheme,
    activeScreenThemeUrl,
    activeScreenThemeMeta,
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

  const [stageFullscreen, setStageFullscreen] = useState(false);
  const [fsControlsVisible, setFsControlsVisible] = useState(true);

  if (!track) return null;

  const totalDur = duration || track.duration || 0;
  const progress = totalDur > 0 ? Math.min(100, (currentTime / totalDur) * 100) : 0;
  const volPct = (muted ? 0 : volume) * 100;
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const showTubeArtwork = activeScreenTheme.kind === 'tube' && Boolean(artworkUrl);

  const handleClosePlayer = () => {
    setStageFullscreen(false);
    onClose();
  };

  return (
    <>
      {/* Mini Bar */}
      <div className="fixed inset-x-2 bottom-[66px] z-20">
        <div className="glass-3d-card rounded-2xl">
          <button
            onClick={onOpen}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-left"
            aria-label="Şimdi Çalıyor ekranını aç"
          >
            <div
              className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl border"
              style={{ borderColor: 'var(--sp-frame-border)' }}
            >
              <ScreenThemeBackdrop
                selection={activeScreenTheme}
                mediaUrl={activeScreenThemeUrl}
                mediaMeta={activeScreenThemeMeta}
                artworkUrl={artworkUrl}
                isPlaying={isPlaying}
                showArtworkWhenTube
                className="h-full w-full"
              />
              {!showTubeArtwork && activeScreenTheme.kind === 'tube' && (
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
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
          <header className="glass-3d-topbar flex flex-shrink-0 items-center justify-between px-3.5 py-2">
            <button
              onClick={handleClosePlayer}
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

          {/* Enlarged edge-to-edge "Müzik Player Ekranı" flush with top, left, and right outer frame */}
          <div className="relative min-h-[190px] w-full flex-1 overflow-hidden">
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              className="relative block h-full w-full text-left focus:outline-none"
            >
              <ScreenThemeBackdrop
                selection={activeScreenTheme}
                mediaUrl={activeScreenThemeUrl}
                mediaMeta={activeScreenThemeMeta}
                artworkUrl={artworkUrl}
                isPlaying={isPlaying}
                showArtworkWhenTube
                className="h-full w-full"
              />

              {/* Centered balanced Play/Pause indicator over the enlarged stage */}
              {!showTubeArtwork && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className="flex h-20 w-20 items-center justify-center rounded-full border border-white/25 bg-black/22 backdrop-blur-[2px] transition-transform"
                    style={{ color: activeScreenTheme.kind === 'tube' ? 'var(--sp-music-fg)' : '#f8fafc' }}
                  >
                    {isPlaying ? (
                      <Pause size={44} className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]" />
                    ) : (
                      <Play
                        size={44}
                        className="translate-x-1 drop-shadow-[0_2px_6px_rgba(0,0,0,0.6)]"
                      />
                    )}
                  </div>
                </div>
              )}
            </button>

            {/* Bottom edge divider shadow connecting into the lower controls panel */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]"
              style={{
                background: 'var(--sp-frame-border)',
                boxShadow: '0 -6px 18px rgba(0,0,0,0.28)',
              }}
            />

            {/* Small textless 4-corner fullscreen icon button at bottom-right (10px inset) */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setFsControlsVisible(true);
                setStageFullscreen(true);
              }}
              aria-label="Müzik Player Ekranı tam ekran"
              title="Tam ekran"
              className="absolute bottom-[10px] right-[10px] z-10 flex h-9 w-9 items-center justify-center rounded-xl border border-white/30 bg-black/45 text-white backdrop-blur-sm transition-transform hover:bg-black/60 active:scale-95"
            >
              <FullscreenEnterIcon />
            </button>
          </div>

          {/* Lower Controls Panel filled by --sp-bg (Fon) */}
          <div
            className="sp-main-panel flex flex-shrink-0 flex-col items-center rounded-t-none border-x-0 border-b-0 border-t-0 px-4 pb-5 pt-3.5 sm:px-8 sm:pb-6"
          >
            <div className="mb-2.5 flex w-full max-w-md items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2
                  className="text-lg font-extrabold leading-tight line-clamp-1 sm:text-xl"
                  style={{ color: 'var(--sp-text)' }}
                >
                  {track.title}
                </h2>
                <p
                  className="mt-0.5 text-xs line-clamp-1 sm:text-sm"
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
                className="mt-0.5 flex justify-between text-xs font-semibold tabular-nums"
                style={{ color: 'var(--sp-text-muted)' }}
              >
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(totalDur)}</span>
              </div>
            </div>

            {/* Playback Controls */}
            <div className="mt-3.5 flex w-full max-w-md items-center justify-between px-1">
              <button
                onClick={onToggleShuffle}
                className={`glass-3d-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
                  shuffle ? 'glass-3d-btn-active' : ''
                }`}
                aria-label="Karıştır"
              >
                <Shuffle size={18} />
              </button>
              <button
                onClick={onPrev}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-full"
                aria-label="Önceki"
              >
                <SkipBack size={23} className="fill-current" />
              </button>
              <button
                onClick={onTogglePlay}
                className="glass-3d-btn glass-3d-btn-active flex h-[68px] w-[68px] items-center justify-center rounded-full"
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              >
                {isPlaying ? (
                  <Pause size={30} className="fill-current" />
                ) : (
                  <Play size={30} className="fill-current translate-x-0.5" />
                )}
              </button>
              <button
                onClick={onNext}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-full"
                aria-label="Sonraki"
              >
                <SkipForward size={23} className="fill-current" />
              </button>
              <button
                onClick={onCycleRepeat}
                className={`glass-3d-btn flex h-11 w-11 items-center justify-center rounded-2xl ${
                  repeat !== 'off' ? 'glass-3d-btn-active' : ''
                }`}
                aria-label="Tekrar modu"
              >
                <RepeatIcon size={18} />
              </button>
            </div>

            {/* Volume + Sleep + EQ Strip */}
            <div className="sp-inset-surface mt-4 flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3 py-2">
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

          {/* Dedicated Fullscreen Müzik Player Ekranı Mode */}
          {stageFullscreen && (
            <div
              className="fixed inset-0 z-[70] flex flex-col bg-black"
              onClick={() => setFsControlsVisible((prev) => !prev)}
            >
              <ScreenThemeBackdrop
                selection={activeScreenTheme}
                mediaUrl={activeScreenThemeUrl}
                mediaMeta={activeScreenThemeMeta}
                artworkUrl={artworkUrl}
                isPlaying={isPlaying}
                showArtworkWhenTube
                className="h-full w-full"
              />

              {/* Toggleable semi-transparent mini play/pause overlay */}
              {fsControlsVisible && (
                <div className="pointer-events-none fixed inset-x-0 bottom-14 flex flex-col items-center gap-3 px-6">
                  <div className="max-w-sm rounded-2xl bg-black/38 px-4 py-2 text-center backdrop-blur-sm">
                    <p className="text-sm font-extrabold text-white line-clamp-1">
                      {track.title}
                    </p>
                    <p className="text-xs text-white/80 line-clamp-1">
                      {track.artist || 'Bilinmeyen Sanatçı'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePlay();
                    }}
                    aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                    className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full border border-white/35 bg-black/48 text-white backdrop-blur-md transition-transform active:scale-95"
                  >
                    {isPlaying ? (
                      <Pause size={26} className="fill-current" />
                    ) : (
                      <Play size={26} className="fill-current translate-x-[1.5px]" />
                    )}
                  </button>
                </div>
              )}

              {/* Bottom-right exit fullscreen icon button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStageFullscreen(false);
                }}
                aria-label="Tam ekrandan çık"
                title="Tam ekrandan çık"
                className="fixed bottom-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-xl border border-white/35 bg-black/52 text-white backdrop-blur-sm transition-transform hover:bg-black/70 active:scale-95"
              >
                <FullscreenExitIcon />
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
