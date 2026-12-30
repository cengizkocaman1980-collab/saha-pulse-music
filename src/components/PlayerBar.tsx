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
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Track } from '../lib/db';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from '../lib/screenThemes';
import type { RepeatMode } from '../lib/usePlayer';
import { formatTime } from '../lib/format';
import AudioVisualizer from './AudioVisualizer';
import ScreenThemeBackdrop from './ScreenThemeBackdrop';

export interface PlayerBarProps {
  track: Track | null;
  artworkUrl?: string;
  activeScreenTheme: ScreenThemeSelection;
  activeScreenThemeUrl?: string | null;
  activeScreenThemeMeta?: UploadedScreenThemeMeta | null;
  getAnalyser: () => AnalyserNode | null;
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
  floatingBarEnabled: boolean;
  onToggleFloatingBar: () => void;
}

function FullscreenEnterIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[17px] w-[17px]"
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
      className="h-[17px] w-[17px]"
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
    getAnalyser,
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
    floatingBarEnabled,
    onToggleFloatingBar,
  } = props;

  const [stageFullscreen, setStageFullscreen] = useState(false);
  const [fsControlsVisible, setFsControlsVisible] = useState(true);
  const [tapFlash, setTapFlash] = useState<{ icon: 'play' | 'pause'; key: number } | null>(null);
  const tapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current != null) window.clearTimeout(tapTimerRef.current);
    };
  }, []);

  if (!track) return null;

  const totalDur = duration || track.duration || 0;
  const progress = totalDur > 0 ? Math.min(100, (currentTime / totalDur) * 100) : 0;
  const volPct = (muted ? 0 : volume) * 100;
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;

  // Visual priority:
  //  1) Selected preset or custom uploaded/downloaded media theme -> clean edge-to-edge
  //  2) Tube color mode + track has cover art -> clean cover art edge-to-edge
  //  3) Tube color mode + NO cover art -> live --sp-music-bg + live 60fps AudioVisualizer!
  const isTubeMode = activeScreenTheme.kind === 'tube';
  const showVisualizer = isTubeMode && !artworkUrl;

  const handleClosePlayer = () => {
    setStageFullscreen(false);
    onClose();
  };

  const handleStageTap = () => {
    const nextIcon: 'play' | 'pause' = isPlaying ? 'pause' : 'play';
    onTogglePlay();
    setTapFlash({ icon: nextIcon, key: Date.now() });
    if (tapTimerRef.current != null) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => {
      setTapFlash(null);
      tapTimerRef.current = null;
    }, 400);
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
              onClick={(e) => {
                e.stopPropagation();
                onTogglePlay();
              }}
              className={`glass-3d-btn relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-full ${
                isPlaying ? 'glass-3d-btn-active' : ''
              }`}
              aria-hidden="true"
            >
              {artworkUrl ? (
                <>
                  <img
                    src={artworkUrl}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                  <span className="sp-btn-overlay flex items-center justify-center rounded-full bg-black/38 text-white">
                    {isPlaying ? (
                      <Pause size={16} className="fill-current" />
                    ) : (
                      <Play size={16} className="translate-x-[1px] fill-current" />
                    )}
                  </span>
                </>
              ) : isPlaying ? (
                <Pause size={17} className="fill-current" />
              ) : (
                <Play size={17} className="translate-x-[1px] fill-current" />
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
              className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full"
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
              className={`glass-3d-btn flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full ${
                isPlaying ? 'glass-3d-btn-active' : ''
              }`}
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

      {/* Full Screen "Şimdi Çalıyor" Sheet — 4-side outer frame (--sp-frame) + single rounded main card (--sp-bg) */}
      {open && (
        <div className="sp-outer-frame fixed inset-0 z-50 flex flex-col">
          {/* Separate top header bar above the outer frame gap */}
          <header className="glass-3d-topbar flex flex-shrink-0 items-center justify-between px-3.5 py-2.5">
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
            <button
              type="button"
              onClick={onToggleFloatingBar}
              aria-pressed={floatingBarEnabled}
              aria-label={
                floatingBarEnabled
                  ? 'Gezinen kontrol çubuğunu kapat'
                  : 'Gezinen kontrol çubuğunu aç'
              }
              title={
                floatingBarEnabled
                  ? 'Gezinen çubuk açık (kapatmak için dokun)'
                  : 'Gezinen çubuk kapalı (açmak için dokun)'
              }
              className={`glass-3d-btn flex h-10 w-10 items-center justify-center rounded-xl ${
                floatingBarEnabled ? 'glass-3d-btn-active' : ''
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-[19px] w-[19px]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2.5" y="7" width="19" height="10" rx="5" />
                <circle cx="8" cy="12" r="1.4" fill="currentColor" stroke="none" />
                <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
                <circle cx="16" cy="12" r="1.4" fill="currentColor" stroke="none" />
              </svg>
            </button>
          </header>

          {/* Visible 4-side outer frame padding (10-12px) around ONE single rounded main player card */}
          <div className="flex min-h-0 flex-1 flex-col px-[10px] pb-[12px] pt-[10px] sm:px-3.5 sm:pb-3.5 sm:pt-3">
            <div className="sp-main-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] p-[9px] sm:p-[10px]">
              {/* Enlarged "Müzik Player Ekranı" stage box with parallel rounded corners & thin bezel */}
              <div className="sp-stage-bezel relative mb-3 min-h-[160px] w-full flex-1 overflow-hidden">
                <button
                  type="button"
                  onClick={handleStageTap}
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

                  {/* Live 60fps Canvas Audio Visualizer ONLY in plain tube color mode without cover art */}
                  {showVisualizer && !stageFullscreen && (
                    <div className="pointer-events-none absolute inset-0">
                      <AudioVisualizer getAnalyser={getAnalyser} isPlaying={isPlaying} />
                    </div>
                  )}

                  {/* Ephemeral 400ms tap feedback icon — NEVER permanent */}
                  {tapFlash && (
                    <div
                      key={tapFlash.key}
                      aria-hidden="true"
                      className="sp-tap-flash pointer-events-none absolute inset-0 flex items-center justify-center"
                    >
                      <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/35 bg-black/38 text-white backdrop-blur-[2px]">
                        {tapFlash.icon === 'play' ? (
                          <Play size={30} className="translate-x-0.5 fill-current" />
                        ) : (
                          <Pause size={30} className="fill-current" />
                        )}
                      </span>
                    </div>
                  )}
                </button>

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
                  className="absolute bottom-[10px] right-[10px] z-10 flex h-8 w-8 items-center justify-center rounded-xl border border-white/35 bg-black/42 text-white backdrop-blur-sm transition-transform hover:bg-black/60 active:scale-95"
                >
                  <FullscreenEnterIcon />
                </button>
              </div>

              {/* Lower half inside the SAME rounded main card (--sp-bg) */}
              <div className="flex flex-shrink-0 flex-col items-center px-2 pb-2 sm:px-4 sm:pb-3">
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

                {/* 5-Button Playback Controls */}
                <div className="mt-3 flex w-full max-w-md items-center justify-between px-1">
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
                    <SkipBack size={22} className="fill-current" />
                  </button>
                  <button
                    onClick={onTogglePlay}
                    className="glass-3d-btn glass-3d-btn-active flex h-[66px] w-[66px] items-center justify-center rounded-full"
                    aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  >
                    {isPlaying ? (
                      <Pause size={29} className="fill-current" />
                    ) : (
                      <Play size={29} className="fill-current translate-x-0.5" />
                    )}
                  </button>
                  <button
                    onClick={onNext}
                    className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-full"
                    aria-label="Sonraki"
                  >
                    <SkipForward size={22} className="fill-current" />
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
                <div className="sp-inset-surface mt-3.5 flex w-full max-w-md items-center gap-2.5 rounded-2xl px-3 py-2">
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

              {showVisualizer && (
                <div className="pointer-events-none fixed inset-0">
                  <AudioVisualizer getAnalyser={getAnalyser} isPlaying={isPlaying} />
                </div>
              )}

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
