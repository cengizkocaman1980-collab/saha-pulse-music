import {
  ChevronDown,
  Disc3,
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
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Track } from '../lib/db';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from '../lib/screenThemes';
import type { RepeatMode } from '../lib/usePlayer';
import { formatTime } from '../lib/format';
import {
  deleteTrackLyrics,
  loadTrackLyrics,
  saveTrackLyrics,
} from '../lib/lyrics';
import AudioVisualizer from './AudioVisualizer';
import { LyricsEditorModal, LyricsView } from './LyricsView';
import SahaPulseLogo from './SahaPulseLogo';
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
  onGoHome: () => void;
  onOpenSettings: () => void;
  floatingBarEnabled: boolean;
  onToggleFloatingBar: () => void;
}

type StageMode = 'cover' | 'lyrics';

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
    onGoHome,
    onOpenSettings,
    onOpenSleepTimer,
    sleepActive,
    floatingBarEnabled,
    onToggleFloatingBar,
  } = props;

  const [stageMode, setStageMode] = useState<StageMode>('cover');
  const [stageFullscreen, setStageFullscreen] = useState(false);
  const [fsControlsVisible, setFsControlsVisible] = useState(true);
  const [rawLyrics, setRawLyrics] = useState('');
  const [lyricsEditorOpen, setLyricsEditorOpen] = useState(false);

  const hideTimerRef = useRef<number | null>(null);
  const fullscreenRef = useRef<HTMLDivElement>(null);
  const stageSwipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const stageSwipedRef = useRef(false);

  const trackId = track?.id ?? null;

  useEffect(() => {
    if (!trackId) {
      setRawLyrics('');
      return;
    }
    setRawLyrics(loadTrackLyrics(trackId));
  }, [trackId]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current != null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  // Sync with browser Fullscreen API exits (e.g. Esc / system back)
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && stageFullscreen) {
        // Keep graceful behavior; if user pressed Esc to exit native fullscreen, close overlay too
        setStageFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [stageFullscreen]);

  const scheduleFsHide = useCallback(() => {
    if (hideTimerRef.current != null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (stageFullscreen && isPlaying && !lyricsEditorOpen) {
      hideTimerRef.current = window.setTimeout(() => {
        setFsControlsVisible(false);
        hideTimerRef.current = null;
      }, 3500);
    }
  }, [stageFullscreen, isPlaying, lyricsEditorOpen]);

  useEffect(() => {
    if (!stageFullscreen) {
      if (hideTimerRef.current != null) {
        window.clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
      return;
    }
    if (fsControlsVisible && isPlaying && !lyricsEditorOpen) {
      scheduleFsHide();
    }
  }, [stageFullscreen, fsControlsVisible, isPlaying, lyricsEditorOpen, scheduleFsHide]);

  const enterFullscreen = () => {
    setFsControlsVisible(true);
    setStageFullscreen(true);
    window.requestAnimationFrame(() => {
      const el = fullscreenRef.current;
      if (el && typeof el.requestFullscreen === 'function') {
        void el.requestFullscreen().catch(() => {
          // Graceful fallback inside restricted iframes/webviews
        });
      }
    });
  };

  const exitFullscreen = () => {
    setStageFullscreen(false);
    if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      void document.exitFullscreen().catch(() => {
        // ignore
      });
    }
  };

  const revealFsControls = () => {
    setFsControlsVisible(true);
    scheduleFsHide();
  };

  if (!track) return null;

  const totalDur = duration || track.duration || 0;
  const progress = totalDur > 0 ? Math.min(100, (currentTime / totalDur) * 100) : 0;
  const volPct = (muted ? 0 : volume) * 100;
  const RepeatIcon = repeat === 'one' ? Repeat1 : Repeat;
  const artistAlbumLine = [track.artist, track.album].filter(Boolean).join(' • ');

  // Visual priority for tube mode without artwork
  const isTubeMode = activeScreenTheme.kind === 'tube';
  const showVinylFallback = isTubeMode && !artworkUrl;

  const handleClosePlayer = () => {
    exitFullscreen();
    onClose();
  };

  const handleStageTap = () => {
    if (stageSwipedRef.current) {
      stageSwipedRef.current = false;
      return;
    }
    setStageMode((prev) => (prev === 'cover' ? 'lyrics' : 'cover'));
  };

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    stageSwipeStartRef.current = { x: e.clientX, y: e.clientY };
    stageSwipedRef.current = false;
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = stageSwipeStartRef.current;
    stageSwipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.35) {
      stageSwipedRef.current = true;
      if (dx < 0 && stageMode === 'cover') setStageMode('lyrics');
      else if (dx > 0 && stageMode === 'lyrics') setStageMode('cover');
      else setStageMode((prev) => (prev === 'cover' ? 'lyrics' : 'cover'));
    }
  };

  const handleSaveLyrics = (nextRaw: string) => {
    saveTrackLyrics(track.id, nextRaw);
    setRawLyrics(nextRaw);
    if (nextRaw.trim()) {
      setStageMode('lyrics');
    }
  };

  const handleDeleteLyrics = () => {
    deleteTrackLyrics(track.id);
    setRawLyrics('');
  };

  const renderCoverStage = (fullscreen: boolean) => {
    if (artworkUrl) {
      return (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-[inherit] p-5 sm:p-7">
          {/* Soft ambient blurred glow from embedded artwork */}
          <img
            src={artworkUrl}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -inset-[2px] h-[calc(100%+4px)] w-[calc(100%+4px)] scale-125 object-cover opacity-55 blur-2xl"
          />
          <div className="pointer-events-none absolute inset-0 bg-black/28" />
          <div
            className={`relative overflow-hidden rounded-2xl border border-white/25 shadow-[0_18px_46px_rgba(0,0,0,0.58)] ${
              fullscreen
                ? 'h-[min(62vw,48vh)] w-[min(62vw,48vh)] max-w-[380px] max-h-[380px]'
                : 'h-[min(56vw,34vh)] w-[min(56vw,34vh)] max-w-[270px] max-h-[270px]'
            }`}
          >
            <img
              src={artworkUrl}
              alt={track.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      );
    }

    if (showVinylFallback) {
      return (
        <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[inherit] px-5 py-4">
          <div
            className="pointer-events-none absolute -inset-[2px]"
            style={{
              background:
                'linear-gradient(180deg, var(--sp-music-bg-top) 0%, var(--sp-music-bg) 52%, var(--sp-music-bg-bottom) 100%)',
            }}
          />
          {/* Subtle ambient radial aura */}
          <div
            className="pointer-events-none absolute inset-0 opacity-45"
            style={{
              background:
                'radial-gradient(circle at 50% 42%, var(--sp-active-soft) 0%, transparent 62%)',
            }}
          />
          {/* Refined SP Vinyl / Cover Disc */}
          <div
            className={`sp-cover-disc relative z-10 flex items-center justify-center rounded-full border-2 border-white/22 ${
              isPlaying ? 'sp-cover-disc-spinning' : ''
            } ${
              fullscreen
                ? 'h-[min(56vw,38vh)] w-[min(56vw,38vh)] max-h-[310px] max-w-[310px]'
                : 'h-[min(36vw,22vh)] w-[min(36vw,22vh)] max-h-[168px] max-w-[168px]'
            }`}
          >
            <div className="pointer-events-none flex items-center justify-center rounded-full border border-white/20 bg-black/28 p-2.5 shadow-inner backdrop-blur-[1px]">
              <SahaPulseLogo variant={fullscreen ? 'lg' : 'badge'} />
            </div>
          </div>

          {/* Subtle live rhythm bars beneath the disc */}
          <div
            className={`pointer-events-none relative z-10 mt-3 w-full max-w-xs ${
              fullscreen ? 'h-12' : 'h-8'
            }`}
          >
            <AudioVisualizer getAnalyser={getAnalyser} isPlaying={isPlaying} />
          </div>
        </div>
      );
    }

    // Selected preset / uploaded media theme keeps full edge-to-edge backdrop
    return (
      <ScreenThemeBackdrop
        selection={activeScreenTheme}
        mediaUrl={activeScreenThemeUrl}
        mediaMeta={activeScreenThemeMeta}
        artworkUrl={artworkUrl}
        isPlaying={isPlaying}
        showArtworkWhenTube
        className="h-full w-full rounded-[inherit]"
      />
    );
  };

  const renderLyricsBackdrop = () => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {artworkUrl ? (
        <>
          <img
            src={artworkUrl}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-125 object-cover opacity-50 blur-3xl"
          />
          <div className="absolute inset-0 bg-black/58" />
        </>
      ) : (
        <>
          <ScreenThemeBackdrop
            selection={activeScreenTheme}
            mediaUrl={activeScreenThemeUrl}
            mediaMeta={activeScreenThemeMeta}
            artworkUrl={artworkUrl}
            isPlaying={isPlaying}
            showArtworkWhenTube={false}
            className="h-full w-full"
          />
          <div className="absolute inset-0 bg-black/48 backdrop-blur-md" />
        </>
      )}
    </div>
  );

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
              className={`glass-3d-btn relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl ${
                isPlaying ? 'glass-3d-btn-active' : ''
              }`}
              aria-hidden="true"
            >
              {artworkUrl ? (
                <>
                  <img
                    src={artworkUrl}
                    alt=""
                    className="h-full w-full rounded-xl object-cover"
                  />
                  <span className="sp-btn-overlay flex items-center justify-center rounded-xl bg-black/38 text-white">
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
            <div className="min-w-0 flex-1 overflow-hidden">
              <p
                className="sp-fs-sm truncate font-bold leading-snug"
                style={{ color: 'var(--sp-surface-text)' }}
              >
                {track.title}
              </p>
              {track.artist && (
                <p
                  className="sp-fs-xs truncate leading-tight"
                  style={{ color: 'var(--sp-surface-muted)' }}
                >
                  {track.artist}
                </p>
              )}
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
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                onNext();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onNext();
                }
              }}
              aria-label="Sonraki şarkı"
              title="Sonraki şarkı"
              className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full"
            >
              <SkipForward size={17} className="fill-current" />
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

      {/* Full "Şimdi Çalıyor" Sheet — 4-side outer frame (--sp-frame) + single rounded main card (--sp-bg) */}
      {open && (
        <div className="sp-outer-frame fixed inset-0 z-50 flex flex-col">
          {/* Separate top header bar above the outer frame gap */}
          <header className="glass-3d-topbar flex flex-shrink-0 items-center justify-between gap-1 px-2.5 py-2">
            <button
              onClick={handleClosePlayer}
              className="glass-3d-btn flex h-[32px] w-[32px] flex-shrink-0 items-center justify-center rounded-xl"
              aria-label="Kapat"
            >
              <ChevronDown size={20} />
            </button>

            {/* Dual Stage Switcher: Kapak | Sözler */}
            <div className="flex flex-shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setStageMode('cover')}
                aria-pressed={stageMode === 'cover'}
                className={`glass-3d-btn flex h-[30px] items-center gap-1 rounded-full px-2 text-[11px] font-extrabold whitespace-nowrap sm:px-2.5 sm:text-xs ${
                  stageMode === 'cover' ? 'glass-3d-btn-active' : ''
                }`}
              >
                <Disc3 size={12} />
                <span>Kapak</span>
              </button>
              <button
                type="button"
                onClick={() => setStageMode('lyrics')}
                aria-pressed={stageMode === 'lyrics'}
                className={`glass-3d-btn flex h-[30px] items-center gap-1 rounded-full px-2 text-[11px] font-extrabold whitespace-nowrap sm:px-2.5 sm:text-xs ${
                  stageMode === 'lyrics' ? 'glass-3d-btn-active' : ''
                }`}
              >
                <span>Sözler</span>
              </button>
            </div>

            <div className="flex flex-shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={onGoHome}
                aria-label="Ana menü"
                title="Ana menü"
                className="glass-3d-btn flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-xl text-[14px] leading-none"
              >
                <span aria-hidden="true">🏡</span>
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Ayarlar"
                title="Ayarlar"
                className="glass-3d-btn flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-xl text-[14px] leading-none"
              >
                <span aria-hidden="true">⚙️</span>
              </button>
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
                className={`glass-3d-btn flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-xl ${
                  floatingBarEnabled ? 'glass-3d-btn-active' : ''
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-[17px] w-[17px]"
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
            </div>
          </header>

          {/* Visible 4-side outer frame padding (10-12px) around ONE single rounded main player card */}
          <div className="flex min-h-0 flex-1 flex-col px-[10px] pb-[12px] pt-[10px] sm:px-3.5 sm:pb-3.5 sm:pt-3">
            <div className="sp-main-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-[24px] p-[9px] sm:p-[10px]">
              {/* Enlarged "Müzik Player Ekranı" Dual Stage Box (tap or swipe Kapak <-> Sözler) */}
              <div
                className="sp-stage-bezel relative mb-3 min-h-[180px] w-full flex-1 overflow-hidden"
                onPointerDown={handleStagePointerDown}
                onPointerUp={handleStagePointerUp}
                style={{ touchAction: 'pan-y' }}
              >
                {stageMode === 'cover' ? (
                  <>
                    <button
                      type="button"
                      onClick={handleStageTap}
                      aria-label="Sözlere geç"
                      className="absolute inset-0 m-0 block h-full w-full appearance-none overflow-hidden rounded-[inherit] border-0 bg-transparent p-0 text-left focus:outline-none"
                    >
                      {renderCoverStage(false)}
                    </button>

                    {/* Square Fullscreen button pinned bottom-right inside Kapak box */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        enterFullscreen();
                      }}
                      aria-label="Tam ekran"
                      title="Tam ekran"
                      className="glass-3d-btn absolute bottom-[10px] right-[10px] z-[5] flex h-[34px] w-[34px] items-center justify-center rounded-xl"
                    >
                      <FullscreenEnterIcon />
                    </button>
                  </>
                ) : (
                  <div className="relative h-full w-full">
                    {renderLyricsBackdrop()}
                    <div className="relative z-10 h-full w-full">
                      <LyricsView
                        rawLyrics={rawLyrics}
                        currentTime={currentTime}
                        onSeek={onSeek}
                        onOpenEditor={() => setLyricsEditorOpen(true)}
                      />
                    </div>
                  </div>
                )}

              </div>

              {/* Lower half inside the SAME rounded main card (--sp-bg) */}
              <div className="flex flex-shrink-0 flex-col items-center px-2 pb-2 sm:px-4 sm:pb-3">
                <div className="mb-2.5 flex w-full max-w-md items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <h2
                      className="sp-fs-lg truncate font-extrabold leading-tight"
                      style={{ color: 'var(--sp-text)' }}
                    >
                      {track.title}
                    </h2>
                    {artistAlbumLine && (
                      <p
                        className="sp-fs-xs mt-0.5 truncate"
                        style={{ color: 'var(--sp-text-muted)' }}
                      >
                        {artistAlbumLine}
                      </p>
                    )}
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
                    className={`glass-3d-btn sp-aux-play-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl ${
                      shuffle ? 'glass-3d-btn-active' : ''
                    }`}
                    aria-label="Karıştır"
                  >
                    <Shuffle size={18} />
                  </button>
                  <button
                    onClick={onPrev}
                    className="glass-3d-btn sp-aux-play-btn flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full"
                    aria-label="Önceki"
                  >
                    <SkipBack size={22} className="fill-current" />
                  </button>
                  <button
                    onClick={onTogglePlay}
                    className="glass-3d-btn glass-3d-btn-active sp-main-play-btn flex h-[66px] w-[66px] flex-shrink-0 items-center justify-center rounded-full"
                    aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                  >
                    {isPlaying ? (
                      <Pause size={29} className="fill-current" />
                    ) : (
                      <Play size={29} className="fill-current translate-x-[1px]" />
                    )}
                  </button>
                  <button
                    onClick={onNext}
                    className="glass-3d-btn sp-aux-play-btn flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full"
                    aria-label="Sonraki"
                  >
                    <SkipForward size={22} className="fill-current" />
                  </button>
                  <button
                    onClick={onCycleRepeat}
                    className={`glass-3d-btn sp-aux-play-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl ${
                      repeat !== 'off' ? 'glass-3d-btn-active' : ''
                    }`}
                    aria-label="Tekrar modu"
                  >
                    <RepeatIcon size={18} />
                  </button>
                </div>

                {/* Volume + Sleep + EQ Strip (overflow-proof at 360px & 125% text scale) */}
                <div className="sp-inset-surface box-border mt-3.5 flex w-full max-w-md items-center gap-2 rounded-2xl px-2.5 py-2">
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
                    className="progress-range min-w-0 flex-1"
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
                    aria-label="Ekolayzer"
                  >
                    <Sliders size={17} />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Real Fullscreen Stage (Cover | Synced Lyrics) with Auto-Hiding Theme-Matched Controls */}
          {stageFullscreen && (
            <div
              ref={fullscreenRef}
              className="fixed inset-0 z-[70] flex flex-col bg-black"
              onClick={() => {
                if (fsControlsVisible) {
                  setFsControlsVisible(false);
                } else {
                  revealFsControls();
                }
              }}
              onPointerMove={revealFsControls}
            >
              {/* Fullscreen Background & Stage */}
              {stageMode === 'cover' ? (
                <div className="relative h-full w-full">
                  {renderCoverStage(true)}
                </div>
              ) : (
                <div className="relative h-full w-full">
                  {renderLyricsBackdrop()}
                  <div className="relative z-10 h-full w-full">
                    <LyricsView
                      rawLyrics={rawLyrics}
                      currentTime={currentTime}
                      fullscreen
                      onSeek={(t) => {
                        onSeek(t);
                        revealFsControls();
                      }}
                      onOpenEditor={() => setLyricsEditorOpen(true)}
                    />
                  </div>
                </div>
              )}

              {/* Auto-hiding Theme-Matched Bottom Control Panel */}
              <div
                onClick={(e) => e.stopPropagation()}
                className={`fixed inset-x-0 bottom-0 z-20 flex flex-col gap-3 bg-gradient-to-t from-black/82 via-black/48 to-transparent px-4 pb-6 pt-12 transition-opacity duration-300 ${
                  fsControlsVisible
                    ? 'pointer-events-auto opacity-100'
                    : 'pointer-events-none opacity-0'
                }`}
              >
                {/* Title & optional artist */}
                <div className="mx-auto w-full max-w-md text-center">
                  <p className="sp-fs-base truncate font-extrabold text-white drop-shadow">
                    {track.title}
                  </p>
                  {artistAlbumLine && (
                    <p className="sp-fs-xs mt-0.5 truncate text-white/80 drop-shadow">
                      {artistAlbumLine}
                    </p>
                  )}
                </div>

                {/* Progress Slider */}
                <div className="mx-auto w-full max-w-md">
                  <input
                    type="range"
                    min={0}
                    max={totalDur}
                    step={0.1}
                    value={Math.min(currentTime, totalDur)}
                    onChange={(e) => {
                      onSeek(Number(e.target.value));
                      revealFsControls();
                    }}
                    className="progress-range w-full"
                    style={{ '--range-pct': `${progress}%` } as CSSProperties}
                    aria-label="İlerleme"
                  />
                  <div className="mt-0.5 flex justify-between text-xs font-semibold tabular-nums text-white/80">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(totalDur)}</span>
                  </div>
                </div>

                {/* Theme-Matched Transport + Kapak/Sözler + Exit Fullscreen */}
                <div className="mx-auto flex w-full max-w-md items-center justify-between gap-2">
                  {/* Kapak / Sözler Switch */}
                  <div className="flex flex-shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStageMode(stageMode === 'cover' ? 'lyrics' : 'cover');
                        revealFsControls();
                      }}
                      className={`glass-3d-btn flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold whitespace-nowrap ${
                        stageMode === 'lyrics' ? 'glass-3d-btn-active' : ''
                      }`}
                      aria-label={stageMode === 'cover' ? 'Sözleri göster' : 'Kapağı göster'}
                    >
                      <Disc3 size={14} />
                      <span>{stageMode === 'cover' ? 'Sözler' : 'Kapak'}</span>
                    </button>
                  </div>

                  {/* Playback Transport */}
                  <div className="flex flex-shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onPrev();
                        revealFsControls();
                      }}
                      aria-label="Önceki"
                      className="glass-3d-btn flex h-11 w-11 items-center justify-center rounded-full"
                    >
                      <SkipBack size={20} className="fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTogglePlay();
                        revealFsControls();
                      }}
                      aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                      className="glass-3d-btn glass-3d-btn-active flex h-14 w-14 items-center justify-center rounded-full"
                    >
                      {isPlaying ? (
                        <Pause size={25} className="fill-current" />
                      ) : (
                        <Play size={25} className="fill-current translate-x-[1.5px]" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onNext();
                        revealFsControls();
                      }}
                      aria-label="Sonraki"
                      className="glass-3d-btn flex h-11 w-11 items-center justify-center rounded-full"
                    >
                      <SkipForward size={20} className="fill-current" />
                    </button>
                  </div>

                  {/* Exit Fullscreen */}
                  <button
                    type="button"
                    onClick={exitFullscreen}
                    aria-label="Tam ekrandan çık"
                    title="Tam ekrandan çık"
                    className="glass-3d-btn flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                  >
                    <FullscreenExitIcon />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lyrics Editor Modal */}
          <LyricsEditorModal
            open={lyricsEditorOpen}
            trackTitle={track.title}
            initialLyrics={rawLyrics}
            onSave={handleSaveLyrics}
            onDelete={handleDeleteLyrics}
            onClose={() => setLyricsEditorOpen(false)}
          />
        </div>
      )}
    </>
  );
}
