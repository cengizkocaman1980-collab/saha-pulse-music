import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COLOR_STEPS,
  FRAME_TUBE_GRADIENT,
  TUBE_CHANNELS,
  getFrameTubeRgb,
  quantizePosition,
  rgbToHex,
} from '../../lib/theme';
import type {
  CustomTheme,
  DimensionMode,
  LockableChannelKey,
  ThemeSettings,
  TubeChannelKey,
} from '../../lib/theme';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from '../../lib/screenThemes';
import SahaPulseLogo from '../SahaPulseLogo';
import { spConfirm } from '../ui/SpDialog';
import {
  deriveRingToneFromHex,
  useCamLevel,
  useEqRingColors,
} from '../../lib/camTest';
import type { CamLevel } from '../../lib/camTest';
import ColorTube from './ColorTube';
import CustomThemesModal from './CustomThemesModal';

interface Props {
  settings: ThemeSettings;
  customThemes: CustomTheme[];
  activeScreenTheme: ScreenThemeSelection;
  uploadedScreenThemes: UploadedScreenThemeMeta[];
  screenThemeUrls: Record<string, string>;
  onSelectScreenTheme: (sel: ScreenThemeSelection) => void;
  onImportScreenThemeFile: (file: File) => Promise<void>;
  onDownloadScreenThemeUrl: (url: string) => Promise<void>;
  onDeleteScreenTheme: (id: string) => Promise<void>;
  onChangeChannel: (key: TubeChannelKey, pos: number) => void;
  onToggleSingleChannel: (key: LockableChannelKey) => void;
  onToggleMasterLock: () => void;
  onSetDimension: (dimension: DimensionMode) => void;
  onChangeMenuBg: (pos: number) => void;
  onStepActiveChannel: (delta: number) => void;
  onSave: () => void;
  onReset: () => void;
  onBack: () => void;
  onSaveCustomTheme: (name: string) => void;
  onApplyCustomTheme: (theme: CustomTheme) => void;
  onDeleteCustomTheme: (id: string) => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
}

export default function AppearanceSection({
  settings,
  customThemes,
  activeScreenTheme,
  uploadedScreenThemes,
  screenThemeUrls,
  onSelectScreenTheme,
  onImportScreenThemeFile,
  onDownloadScreenThemeUrl,
  onDeleteScreenTheme,
  onChangeChannel,
  onToggleSingleChannel,
  onToggleMasterLock,
  onSetDimension,
  onChangeMenuBg,
  onStepActiveChannel,
  onSave,
  onReset,
  onBack,
  onSaveCustomTheme,
  onApplyCustomTheme,
  onDeleteCustomTheme,
  onGoHome,
  onOpenSettings,
}: Props) {
  void onChangeMenuBg;
  const [saveFlash, setSaveFlash] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [camLevel, setCamLevel] = useCamLevel();
  const [eqRingColors, setEqRingColors] = useEqRingColors();
  const [ringTarget, setRingTarget] = useState<'active' | 'passive'>('active');
  const ringTrackRef = useRef<HTMLDivElement>(null);
  const ringDraggingRef = useRef(false);
  const saveFlashTimerRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

  const currentRingPos =
    ringTarget === 'active'
      ? (eqRingColors.activePos ?? 0.58)
      : (eqRingColors.passivePos ?? 0.72);

  const currentRingHex =
    ringTarget === 'active'
      ? eqRingColors.active.main
      : (eqRingColors.passive?.main ?? rgbToHex(getFrameTubeRgb(currentRingPos)));

  const currentRingShadow =
    ringTarget === 'active'
      ? eqRingColors.active.shadow
      : (eqRingColors.passive?.shadow ?? 'rgba(37, 99, 235, 0.42)');

  const applyRingPos = useCallback(
    (target: 'active' | 'passive', nextPos: number) => {
      const q = quantizePosition(nextPos);
      const hex = rgbToHex(getFrameTubeRgb(q));
      const tone = deriveRingToneFromHex(hex);
      setEqRingColors({
        ...eqRingColors,
        [target]: tone,
        ...(target === 'active' ? { activePos: q } : { passivePos: q }),
      });
    },
    [eqRingColors, setEqRingColors]
  );

  const hasUnlockedVerticalChannel =
    !settings.masterLocked &&
    settings.unlockedChannel !== null &&
    settings.unlockedChannel !== 'menuBg';

  const hasUnlockedChannel = true;

  const stepActiveOrRing = useCallback(
    (delta: number) => {
      if (hasUnlockedVerticalChannel) {
        onStepActiveChannel(delta);
        return;
      }
      applyRingPos(ringTarget, currentRingPos + delta);
    },
    [
      hasUnlockedVerticalChannel,
      onStepActiveChannel,
      applyRingPos,
      ringTarget,
      currentRingPos,
    ]
  );

  const stopHold = useCallback(() => {
    if (holdTimeoutRef.current != null) {
      window.clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current != null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  const startHold = useCallback(
    (delta: number) => {
      stopHold();
      stepActiveOrRing(delta);
      holdTimeoutRef.current = window.setTimeout(() => {
        holdIntervalRef.current = window.setInterval(() => {
          stepActiveOrRing(delta);
        }, 55);
      }, 280);
    },
    [stepActiveOrRing, stopHold]
  );

  const openCustomModal = useCallback(() => {
    setCustomModalOpen(true);
  }, []);

  useEffect(() => {
    return () => {
      stopHold();
      if (saveFlashTimerRef.current != null) {
        window.clearTimeout(saveFlashTimerRef.current);
      }
    };
  }, [stopHold]);

  const updateRingFromX = useCallback(
    (clientX: number) => {
      const el = ringTrackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      applyRingPos(ringTarget, pct);
    },
    [applyRingPos, ringTarget]
  );

  const handleRingDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    ringDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateRingFromX(e.clientX);
  };

  const handleRingMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ringDraggingRef.current) return;
    e.preventDefault();
    updateRingFromX(e.clientX);
  };

  const handleRingEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ringDraggingRef.current) return;
    ringDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleRingKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const fineStep = 1 / 160;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      applyRingPos(ringTarget, currentRingPos - fineStep);
    } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      applyRingPos(ringTarget, currentRingPos + fineStep);
    } else if (e.key === 'Home') {
      e.preventDefault();
      applyRingPos(ringTarget, 0);
    } else if (e.key === 'End') {
      e.preventDefault();
      applyRingPos(ringTarget, 1);
    }
  };

  const handleSaveClick = () => {
    onSave();
    setSaveFlash(true);
    if (saveFlashTimerRef.current != null) {
      window.clearTimeout(saveFlashTimerRef.current);
    }
    saveFlashTimerRef.current = window.setTimeout(() => {
      setSaveFlash(false);
      saveFlashTimerRef.current = null;
    }, 300);
  };

  const handleResetClick = async () => {
    const ok = await spConfirm(
      'Tüm renk tüpleri varsayılan Karbon temasına sıfırlansın mı?',
      'Renkleri Sıfırla',
      'Sıfırla',
      true
    );
    if (ok) onReset();
  };

  const isModern = settings.dimension === 'modern';
  const isMat = settings.dimension === 'mat';
  const isCam = settings.dimension === 'cam';

  return (
    <div className="flex h-full min-h-0 flex-col p-1.5 sm:p-2">
      {/* Outer frame (--sp-frame) + Inner live Fon canvas (--sp-bg) */}
      <div className="glass-3d-console-outer flex h-full min-h-0 flex-col rounded-[26px] p-1.5 sm:p-2">
        <div className="glass-3d-console-inner flex h-full min-h-0 flex-col gap-1.5 rounded-[20px] p-2 sm:gap-2 sm:p-2.5">
          {/* A) TOP CONTROL BAR — [Logo] [Enlarged Glossy Horizontal Ring Tube + Aktif/Pasif Çerçeve + 🏡 ⚙️] */}
          <div className="sp-console-inset flex flex-shrink-0 items-center gap-2 rounded-2xl px-2 py-1.5 sm:gap-2.5 sm:px-2.5">
            {/* 1. Far Left: Live 3D Logo opens Müzik Player Ekranı Temaları & Renk Paletlerim */}
            <SahaPulseLogo
              onClick={openCustomModal}
              ariaLabel="Müzik Player Ekranı Temaları ve Özel Temalar"
              title="Müzik Player Ekranı temaları"
            />

            {/* 2. Right Column: Enlarged Glossy Horizontal Frame-Color Tube + Aktif/Pasif Çerçeve & 🏡 ⚙️ */}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              {/* Row 1: Enlarged Glossy Glass Horizontal Ring Tube (white/platinum, gold #D4AF37, turquoise #06B6D4 & vibrant spectrum) */}
              <div
                ref={ringTrackRef}
                role="slider"
                tabIndex={0}
                aria-label={
                  ringTarget === 'active'
                    ? 'Aktif Çerçeve renk tüpü'
                    : 'Pasif Çerçeve renk tüpü'
                }
                aria-valuemin={0}
                aria-valuemax={COLOR_STEPS}
                aria-valuenow={Math.round(currentRingPos * COLOR_STEPS)}
                onPointerDown={handleRingDown}
                onPointerMove={handleRingMove}
                onPointerUp={handleRingEnd}
                onPointerCancel={handleRingEnd}
                onKeyDown={handleRingKeyDown}
                className="relative flex h-[34px] w-full cursor-ew-resize items-center rounded-full outline-none sm:h-[36px]"
                style={{
                  touchAction: 'none',
                  background:
                    'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(14,20,32,0.82) 30%, rgba(6,10,18,0.88) 72%, rgba(255,255,255,0.2) 100%)',
                  border: `1.5px solid ${currentRingHex}`,
                  boxShadow: `0 0 14px ${currentRingShadow}, inset 0 2px 6px rgba(0,0,0,0.72), inset 0 1px 2px rgba(255,255,255,0.35), 0 3px 9px rgba(0,0,0,0.48)`,
                }}
              >
                {/* Inner glossy crystal-glass spectrum column */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[3px] overflow-hidden rounded-full"
                  style={{ background: FRAME_TUBE_GRADIENT }}
                >
                  {/* Glossy upper cylindrical glass sheen */}
                  <div
                    className="absolute inset-x-0 top-0 h-[50%]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.22) 58%, rgba(255,255,255,0) 100%)',
                    }}
                  />
                  {/* Bottom curved glass depth + crystal rim bounce */}
                  <div
                    className="absolute inset-x-0 bottom-0 h-[30%]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.24) 64%, rgba(255,255,255,0.28) 100%)',
                    }}
                  />
                </div>

                {/* Live glossy 3D glass slider thumb on pure GPU translate3d layer */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    transform: `translate3d(${currentRingPos * 90 + 5}%, 0, 0)`,
                    willChange: 'transform',
                  }}
                >
                  <span
                    className="absolute left-0 top-1/2 flex h-[34px] w-[22px] -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-full border-2 sm:h-[36px] sm:w-[24px]"
                    style={{
                      borderColor: '#ffffff',
                      backgroundColor: currentRingHex,
                      boxShadow: `0 0 12px ${currentRingShadow}, 0 3px 8px rgba(0,0,0,0.78), inset 0 1.5px 1.5px rgba(255,255,255,0.82), inset 0 -2px 3px rgba(0,0,0,0.32)`,
                    }}
                  >
                    <span
                      className="pointer-events-none absolute inset-x-[12%] top-[2px] h-[44%] rounded-full"
                      style={{
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.76) 0%, rgba(255,255,255,0) 100%)',
                      }}
                    />
                  </span>
                </span>
              </div>

              {/* Row 2: ONLY [Aktif Çerçeve] [Pasif Çerçeve] directly under the top tube + [🏡] [⚙️] */}
              <div className="flex items-center justify-between gap-1">
                <div className="flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setRingTarget('active')}
                    aria-pressed={ringTarget === 'active'}
                    className={`glass-3d-btn flex h-[24px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[9.5px] font-extrabold leading-none sm:px-2.5 sm:text-[10.5px] ${
                      ringTarget === 'active' ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    Aktif Çerçeve
                  </button>
                  <button
                    type="button"
                    onClick={() => setRingTarget('passive')}
                    aria-pressed={ringTarget === 'passive'}
                    className={`glass-3d-btn flex h-[24px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[9.5px] font-extrabold leading-none sm:px-2.5 sm:text-[10.5px] ${
                      ringTarget === 'passive' ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    Pasif Çerçeve
                  </button>
                </div>

                {/* Compact textless 🏡 + ⚙️ buttons */}
                <div className="flex flex-shrink-0 items-center justify-end gap-1">
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="glass-3d-btn flex h-[24px] w-[26px] flex-shrink-0 items-center justify-center rounded-lg text-[13px] leading-none"
                    aria-label="Ana menü"
                    title="Ana menü"
                  >
                    <span aria-hidden="true">🏡</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    className="glass-3d-btn flex h-[24px] w-[26px] flex-shrink-0 items-center justify-center rounded-lg text-[13px] leading-none"
                    aria-label="Ayarlar"
                    title="Ayarlar"
                  >
                    <span aria-hidden="true">⚙️</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* B) SINGLE CONTROL ROW: [🔒]  [Modern] [Mat] [Cam]  [6 LED 3x2] */}
          <div className="flex flex-shrink-0 items-center justify-between gap-1 sm:gap-1.5">
            {/* Refined Lock Emoji Button */}
            <button
              type="button"
              onClick={onToggleMasterLock}
              aria-pressed={settings.masterLocked}
              aria-label={settings.masterLocked ? 'Kilit kapalı' : 'Kilit açık'}
              title={settings.masterLocked ? 'Kilidi aç' : 'Kilitle'}
              className="glass-3d-btn flex h-[34px] w-[38px] flex-shrink-0 items-center justify-center rounded-xl leading-none sm:w-[40px]"
              style={
                settings.masterLocked
                  ? {
                      backgroundColor: '#16a34a',
                      backgroundImage:
                        'linear-gradient(180deg, #4ade80 0%, #16a34a 52%, #0f5c2a 100%)',
                      boxShadow:
                        '0 0 12px rgba(34, 197, 94, 0.65), 0 4px 10px rgba(0, 0, 0, 0.42)',
                    }
                  : undefined
              }
            >
              <span
                aria-hidden="true"
                className="text-[16px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] sm:text-[18px]"
              >
                {settings.masterLocked ? '🔒' : '🔓'}
              </span>
            </button>

            {/* Right: [Modern] [Mat] [Cam] + 3x2 round LED cam level dots */}
            <div className="flex min-w-0 flex-shrink-0 items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => onSetDimension('modern')}
                aria-pressed={isModern}
                className={`glass-3d-btn flex h-[32px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[11px] font-bold leading-none sm:h-[34px] sm:px-3 sm:text-[12px] ${
                  isModern ? 'glass-3d-btn-active' : ''
                }`}
              >
                Modern
              </button>
              <button
                type="button"
                onClick={() => onSetDimension('mat')}
                aria-pressed={isMat}
                className={`glass-3d-btn flex h-[32px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[11px] font-bold leading-none sm:h-[34px] sm:px-3 sm:text-[12px] ${
                  isMat ? 'glass-3d-btn-active' : ''
                }`}
              >
                Mat
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isCam) {
                    setCamLevel(1);
                    onSetDimension('cam');
                  } else {
                    const nextLevel = ((camLevel % 6) + 1) as CamLevel;
                    setCamLevel(nextLevel);
                  }
                }}
                aria-pressed={isCam}
                title={
                  isCam
                    ? `Cam seviye ${camLevel}/6 (sonraki seviye için dokun)`
                    : 'Cam modunu aç (Seviye 1)'
                }
                className={`glass-3d-btn flex h-[32px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[11px] font-bold leading-none sm:h-[34px] sm:px-3 sm:text-[12px] ${
                  isCam ? 'glass-3d-btn-active' : ''
                }`}
              >
                Cam
              </button>

              {/* 6 round Cam intensity LED indicators in compact 3x2 grid (1 -> 2 -> 3 -> 4 -> 5 -> 6) */}
              <div
                className="ml-0.5 grid flex-shrink-0 grid-cols-3 gap-[3px] sm:ml-1"
                role="status"
                aria-label={isCam ? `Cam seviye ${camLevel} / 6` : 'Cam kapalı'}
              >
                {([1, 2, 3, 4, 5, 6] as CamLevel[]).map((lvl) => {
                  const lit = isCam && lvl <= camLevel;
                  return (
                    <span
                      key={lvl}
                      aria-hidden="true"
                      className={`sp-cam-led sp-cam-led-6 flex-shrink-0 transition-all ${
                        lit ? 'sp-cam-led-active' : ''
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* C + D) STRICT 6-COLUMN LOCK SWITCH ROW + 6 EXTENDED TALL LIVE-COLORED GLASS TUBES */}
          <div className="sp-console-fon-stage flex min-h-0 flex-1 flex-col gap-1.5 rounded-2xl px-1.5 py-1.5 sm:px-3 sm:py-2">
            {/* Strict 6-column CSS Grid for compact capsule lock switches — zero overlap even at 360px */}
            <div className="grid flex-shrink-0 grid-cols-6 items-center justify-items-center gap-[4px] sm:gap-2">
              {TUBE_CHANNELS.map((channel) => {
                const active =
                  !settings.masterLocked && settings.unlockedChannel === channel.key;
                return (
                  <button
                    key={channel.key}
                    type="button"
                    onClick={() => onToggleSingleChannel(channel.key)}
                    disabled={settings.masterLocked}
                    aria-label={`${channel.label} kanalı ${active ? 'açık' : 'kilitli'}`}
                    aria-pressed={active}
                    className={`relative box-border flex h-[22px] w-full max-w-[40px] items-center rounded-full p-[2px] transition-all active:scale-95 disabled:opacity-50 ${
                      active ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
                    }`}
                  >
                    <span
                      className="glass-3d-knob h-[14px] w-[14px] flex-shrink-0 rounded-full transition-transform duration-150"
                      style={{
                        transform: active ? 'translateX(18px)' : 'translateX(0px)',
                      }}
                    />
                  </button>
                );
              })}
            </div>

            {/* 6 Tall Live-Colored Spectrum Tubes (reclaiming full vertical space) */}
            <div className="grid min-h-0 flex-1 grid-cols-6 gap-[4px] sm:gap-2">
              {TUBE_CHANNELS.map((channel) => (
                <ColorTube
                  key={channel.key}
                  channelKey={channel.key}
                  label={channel.label}
                  position={settings.channels[channel.key]}
                  isUnlocked={settings.unlockedChannel === channel.key}
                  masterLocked={settings.masterLocked}
                  onChange={onChangeChannel}
                />
              ))}
            </div>
          </div>

          {/* E) COMPACT BOTTOM 5-BUTTON BAR (42x36px) */}
          <div className="flex flex-shrink-0 items-center justify-between gap-2 pt-0.5">
            {/* Left Group: Crisp symmetrical filled left-pointing triangle Back + Reset */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onBack}
                className="glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px]"
                aria-label="Geri"
                title="Geri"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-[16px] w-[16px] -translate-x-[1px]"
                  aria-hidden="true"
                >
                  <polygon points="16,5 6,12 16,19" fill="currentColor" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => void handleResetClick()}
                className="glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px]"
                aria-label="Varsayılana Sıfırla"
                title="Varsayılana Sıfırla"
              >
                <RotateCcw size={16} strokeWidth={2.4} />
              </button>
            </div>

            {/* Right Group: Fine Adjust - , + , Prominent 💾 Emoji Save Button */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!hasUnlockedChannel) return;
                  e.preventDefault();
                  startHold(-1 / 160);
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    stepActiveOrRing(-1 / 160);
                  }
                }}
                disabled={!hasUnlockedChannel}
                className="glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px] select-none disabled:opacity-45"
                style={{ touchAction: 'none' }}
                aria-label="Hassas ayar azalt"
                title="Hassas ayar (−)"
              >
                <Minus size={18} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  if (!hasUnlockedChannel) return;
                  e.preventDefault();
                  startHold(1 / 160);
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    stepActiveOrRing(1 / 160);
                  }
                }}
                disabled={!hasUnlockedChannel}
                className="glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px] select-none disabled:opacity-45"
                style={{ touchAction: 'none' }}
                aria-label="Hassas ayar artır"
                title="Hassas ayar (+)"
              >
                <Plus size={18} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={handleSaveClick}
                className={`glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px] ${
                  saveFlash ? 'sp-save-flash' : ''
                }`}
                aria-label="Temayı kaydet"
                title="Kaydet"
              >
                <span
                  aria-hidden="true"
                  className="text-[20px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.38)]"
                >
                  💾
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Müzik Player Ekranı Temaları & Renk Paletlerim Modal */}
      <CustomThemesModal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        customThemes={customThemes}
        activeThemeId={settings.activeThemeId}
        activeScreenTheme={activeScreenTheme}
        uploadedScreenThemes={uploadedScreenThemes}
        screenThemeUrls={screenThemeUrls}
        onSelectScreenTheme={onSelectScreenTheme}
        onImportScreenThemeFile={onImportScreenThemeFile}
        onDownloadScreenThemeUrl={onDownloadScreenThemeUrl}
        onDeleteScreenTheme={onDeleteScreenTheme}
        onSaveNew={(name) => {
          onSaveCustomTheme(name);
        }}
        onApply={(theme) => {
          onApplyCustomTheme(theme);
          setCustomModalOpen(false);
        }}
        onDelete={onDeleteCustomTheme}
      />
    </div>
  );
}
