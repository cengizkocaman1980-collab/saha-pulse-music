import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COLOR_STEPS,
  MENU_FONU_GRADIENT,
  TUBE_CHANNELS,
  quantizePosition,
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
import { useCamLevel } from '../../lib/camTest';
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
  const [saveFlash, setSaveFlash] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [camLevel, setCamLevel] = useCamLevel();
  const menuTrackRef = useRef<HTMLDivElement>(null);
  const menuDraggingRef = useRef(false);
  const saveFlashTimerRef = useRef<number | null>(null);
  const holdTimeoutRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);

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
      onStepActiveChannel(delta);
      holdTimeoutRef.current = window.setTimeout(() => {
        holdIntervalRef.current = window.setInterval(() => {
          onStepActiveChannel(delta);
        }, 55);
      }, 280);
    },
    [onStepActiveChannel, stopHold]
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

  // Strict single active channel rule across all 7 channels (6 vertical + Müzik Player Ekranı)
  const menuUnlocked =
    !settings.masterLocked && settings.unlockedChannel === 'menuBg';
  const menuBlocked = !menuUnlocked;
  const hasUnlockedChannel =
    !settings.masterLocked && settings.unlockedChannel !== null;

  const updateMenuFromX = useCallback(
    (clientX: number) => {
      const el = menuTrackRef.current;
      if (!el || menuBlocked) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      onChangeMenuBg(quantizePosition(pct));
      // Smoothly return to live tube color mode when sliding Müzik Player Ekranı tube
      if (activeScreenTheme.kind !== 'tube') {
        onSelectScreenTheme({ kind: 'tube', id: 'tube' });
      }
    },
    [menuBlocked, onChangeMenuBg, activeScreenTheme.kind, onSelectScreenTheme]
  );

  const handleMenuDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (menuBlocked) return;
    e.preventDefault();
    menuDraggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    updateMenuFromX(e.clientX);
  };

  const handleMenuMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!menuDraggingRef.current || menuBlocked) return;
    e.preventDefault();
    updateMenuFromX(e.clientX);
  };

  const handleMenuEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!menuDraggingRef.current) return;
    menuDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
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
      'Tüm 6+1 renk tüpü varsayılan Karbon temasına sıfırlansın mı?',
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
        <div className="glass-3d-console-inner flex h-full min-h-0 flex-col gap-2 rounded-[20px] p-2 sm:gap-2.5 sm:p-3">
          {/* A) TOP CONTROL BAR — [Logo] [Stretched Müzik Player Ekranı tube + label] [Lock switch / 🏡 ⚙️] */}
          <div className="sp-console-inset flex flex-shrink-0 items-center gap-2 rounded-2xl px-2.5 py-1.5 sm:gap-3 sm:px-3">
            {/* 1. Far Left: Live 3D Logo opens Müzik Player Ekranı Temaları & Renk Paletlerim */}
            <SahaPulseLogo
              onClick={openCustomModal}
              ariaLabel="Müzik Player Ekranı Temaları ve Özel Temalar"
              title="Müzik Player Ekranı temaları"
            />

            {/* 2 & 3. Stretched Müzik Player Ekranı tube + switch aligned on exact same midline */}
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1">
              {/* Row 1, Col 1: Stretched horizontal rainbow Müzik Player Ekranı slider */}
              <div
                ref={menuTrackRef}
                role="slider"
                tabIndex={menuBlocked ? -1 : 0}
                aria-label="Müzik Player Ekranı renk sürgüsü"
                aria-valuemin={0}
                aria-valuemax={COLOR_STEPS}
                aria-valuenow={Math.round(settings.menuBg * COLOR_STEPS)}
                aria-disabled={menuBlocked}
                onPointerDown={handleMenuDown}
                onPointerMove={handleMenuMove}
                onPointerUp={handleMenuEnd}
                onPointerCancel={handleMenuEnd}
                className={`relative flex h-7 w-full items-center rounded-full ${
                  menuBlocked
                    ? 'pointer-events-none cursor-not-allowed opacity-60'
                    : 'cursor-ew-resize'
                }`}
                style={{
                  touchAction: 'none',
                  background: MENU_FONU_GRADIENT,
                  border: menuUnlocked
                    ? '2px solid #4ade80'
                    : '1.5px solid var(--sp-console-inset-border)',
                  boxShadow: menuUnlocked
                    ? '0 0 12px rgba(34, 197, 94, 0.8), inset 0 2px 5px rgba(0,0,0,0.6)'
                    : 'inset 0 2px 5px rgba(0,0,0,0.58)',
                }}
              >
                {menuBlocked && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{ backgroundColor: 'rgba(8,12,20,0.42)' }}
                  />
                )}
                {/* Glossy top glass sheen */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.56) 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
                {/* Vertical metallic 3D slider thumb on pure GPU translate3d layer */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10"
                  style={{
                    transform: `translate3d(${settings.menuBg * 90 + 5}%, 0, 0)`,
                    willChange: 'transform',
                  }}
                >
                  <span
                    className="absolute left-0 top-1/2 flex h-8 w-[18px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[5px] border-2 p-[2px]"
                    style={{
                      borderColor: menuUnlocked ? '#4ade80' : '#ffffff',
                      background:
                        'linear-gradient(180deg, #e2e8f0 0%, #64748b 55%, #1e293b 100%)',
                      boxShadow: '0 2px 7px rgba(0,0,0,0.88)',
                    }}
                  >
                    <span
                      className="h-full w-full rounded-[2.5px]"
                      style={{
                        background: 'var(--sp-music-bg)',
                        boxShadow:
                          'inset 0 1px 1px rgba(255,255,255,0.4), inset 0 -1px 1px rgba(0,0,0,0.35)',
                      }}
                    />
                  </span>
                </span>
              </div>

              {/* Row 1, Col 2: Compact Müzik Player Ekranı capsule toggle switch (textless) */}
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onToggleSingleChannel('menuBg')}
                  disabled={settings.masterLocked}
                  aria-label={`Müzik Player Ekranı kanalı ${menuUnlocked ? 'açık' : 'kilitli'}`}
                  aria-pressed={menuUnlocked}
                  className={`relative box-border flex h-[22px] w-[40px] flex-shrink-0 items-center rounded-full p-[2px] transition-all active:scale-95 disabled:opacity-50 ${
                    menuUnlocked ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
                  }`}
                >
                  <span
                    className="glass-3d-knob h-[14px] w-[14px] rounded-full transition-transform duration-150"
                    style={{
                      transform: menuUnlocked ? 'translateX(19px)' : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              {/* Row 2, Col 1: Centered single-line "Müzik Player Ekranı" label */}
              <span
                className="whitespace-nowrap text-center text-[10.5px] font-bold leading-none sm:text-[11px]"
                style={{
                  color: menuUnlocked ? 'var(--sp-unlock-text)' : 'var(--sp-text)',
                  textShadow: menuUnlocked ? 'var(--sp-unlock-glow)' : 'none',
                }}
              >
                Müzik Player Ekranı
              </span>

              {/* Row 2, Col 2: Compact textless 🏡 + ⚙️ buttons (zero extra vertical row above color tubes) */}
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

          {/* B) SINGLE CONTROL ROW: [🔒]  [Modern] [Mat] [Cam]  [○ ○ ○] — NEVER adds a row above the 6 color tubes */}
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

            {/* Right: [Modern] [Mat] [Cam] + 3 small round LED cam level dots on the EXACT same row */}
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
                    const nextLevel: CamLevel =
                      camLevel === 1 ? 2 : camLevel === 2 ? 3 : 1;
                    setCamLevel(nextLevel);
                  }
                }}
                aria-pressed={isCam}
                title={
                  isCam
                    ? `Cam kademe ${camLevel} (sonraki kademe için dokun)`
                    : 'Cam modunu aç (Kademe 1)'
                }
                className={`glass-3d-btn flex h-[32px] items-center justify-center whitespace-nowrap rounded-full px-2 text-[11px] font-bold leading-none sm:h-[34px] sm:px-3 sm:text-[12px] ${
                  isCam ? 'glass-3d-btn-active' : ''
                }`}
              >
                Cam
              </button>

              {/* 3 non-clickable Cam intensity LED indicators (lit one-by-one left-to-right by Cam button) */}
              <div
                className="ml-0.5 flex flex-shrink-0 items-center gap-[5px] sm:ml-1"
                role="status"
                aria-label={isCam ? `Cam kademe ${camLevel}` : 'Cam kapalı'}
              >
                {([1, 2, 3] as CamLevel[]).map((lvl) => {
                  const lit = isCam && camLevel === lvl;
                  return (
                    <span
                      key={lvl}
                      aria-hidden="true"
                      className={`sp-cam-led flex-shrink-0 transition-all ${
                        lit ? 'sp-cam-led-active' : ''
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* C + D) STRICT 6-COLUMN NON-OVERLAPPING LOCK SWITCH ROW + 6 TALL LIVE-COLORED GLASS TUBES */}
          <div className="sp-console-fon-stage flex min-h-0 flex-1 flex-col gap-2 rounded-2xl px-1.5 py-2 sm:px-3 sm:py-2.5">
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

            {/* 6 Tall Live-Colored Spectrum Tubes (stable keys + memoized callback) */}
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
                    onStepActiveChannel(-1 / 160);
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
                    onStepActiveChannel(1 / 160);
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
