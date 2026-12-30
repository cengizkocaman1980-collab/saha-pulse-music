import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COLOR_STEPS,
  MENU_FONU_GRADIENT,
  TUBE_CHANNELS,
  getMenuRawRgb,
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
import SahaPulseLogo from '../SahaPulseLogo';
import { spConfirm } from '../ui/SpDialog';
import ColorTube from './ColorTube';
import CustomThemesModal from './CustomThemesModal';

interface Props {
  settings: ThemeSettings;
  customThemes: CustomTheme[];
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
}

export default function AppearanceSection({
  settings,
  customThemes,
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
}: Props) {
  const [saveFlash, setSaveFlash] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const menuTrackRef = useRef<HTMLDivElement>(null);
  const menuDraggingRef = useRef(false);
  const saveFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveFlashTimerRef.current != null) {
        window.clearTimeout(saveFlashTimerRef.current);
      }
    };
  }, []);

  // Strict single active channel rule across all 7 channels (6 vertical + M.Fonu)
  const menuUnlocked =
    !settings.masterLocked && settings.unlockedChannel === 'menuBg';
  const menuBlocked = !menuUnlocked;
  const menuPreviewHex = rgbToHex(getMenuRawRgb(settings.menuBg));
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
    },
    [menuBlocked, onChangeMenuBg]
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

  const isModern = settings.dimension === '2d';
  const is3d = settings.dimension === '3d';

  return (
    <div className="flex h-full min-h-0 flex-col p-1.5 sm:p-2">
      {/* Outer frame (--sp-frame) + Inner live Fon canvas (--sp-bg) */}
      <div className="glass-3d-console-outer flex h-full min-h-0 flex-col rounded-[26px] p-1.5 sm:p-2">
        <div className="glass-3d-console-inner flex h-full min-h-0 flex-col gap-2 rounded-[20px] p-2 sm:gap-2.5 sm:p-3">
          {/* A) TOP CONTROL BAR — ONLY 3 ITEMS: [Logo] [Stretched M.Fonu tube + centered label] [M.Fonu switch] */}
          <div className="sp-console-inset flex flex-shrink-0 items-center gap-2.5 rounded-2xl px-2.5 py-2 sm:gap-3 sm:px-3">
            {/* 1. Far Left: Live 3D Logo opens Custom Themes modal */}
            <SahaPulseLogo
              onClick={() => setCustomModalOpen(true)}
              ariaLabel="Özel Tema Kaydet ve Temalarım"
              title="Özel tema kaydet / temalarım"
            />

            {/* 2 & 3. Enlarged M.Fonu tube + switch aligned on exact same horizontal midline */}
            <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1">
              {/* Row 1, Col 1: Stretched horizontal rainbow M.Fonu slider */}
              <div
                ref={menuTrackRef}
                role="slider"
                tabIndex={menuBlocked ? -1 : 0}
                aria-label="Müzik fonu renk sürgüsü"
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
                {/* Vertical metallic 3D slider knob */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 z-10 h-8 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-[5px] border-2"
                  style={{
                    left: `calc(${settings.menuBg * 100}% * 0.9 + 5%)`,
                    borderColor: menuUnlocked ? '#4ade80' : '#ffffff',
                    background:
                      'linear-gradient(90deg, #e2e8f0 0%, #64748b 50%, #1e293b 100%)',
                    boxShadow: `0 2px 7px rgba(0,0,0,0.85), 0 0 8px ${menuPreviewHex}`,
                  }}
                />
              </div>

              {/* Row 1, Col 2: Recessed-bezel M.Fonu capsule toggle switch (textless) */}
              <div className="sp-switch-bezel flex-shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleSingleChannel('menuBg')}
                  disabled={settings.masterLocked}
                  aria-label={`M.Fonu kanalı ${menuUnlocked ? 'açık' : 'kilitli'}`}
                  aria-pressed={menuUnlocked}
                  className={`relative flex h-[18px] w-[36px] items-center rounded-full px-[2px] transition-all active:scale-95 disabled:opacity-50 ${
                    menuUnlocked ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
                  }`}
                >
                  <span
                    className="glass-3d-knob h-[13px] w-[13px] rounded-full transition-transform duration-150"
                    style={{
                      transform: menuUnlocked ? 'translateX(17px)' : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              {/* Row 2, Col 1: Centered M.Fonu label auto-contrasted to live --sp-bg */}
              <span
                className="text-center text-[10.5px] font-bold leading-none"
                style={{
                  color: menuUnlocked ? 'var(--sp-unlock-text)' : 'var(--sp-text)',
                  textShadow: menuUnlocked ? 'var(--sp-unlock-glow)' : 'none',
                }}
              >
                M.Fonu
              </span>

              {/* Row 2, Col 2: Empty spacer keeping Row 1 switch aligned with tube midline */}
              <span aria-hidden="true" />
            </div>
          </div>

          {/* B) SECOND ROW: [Left: Recessed Tema Kilidi Bezel Slot]   [Right: Compact Modern | 3D] */}
          <div className="flex flex-shrink-0 items-center justify-between gap-2">
            {/* Wide recessed 3D plastic/metallic bezel housing for Tema Kilidi */}
            <button
              type="button"
              onClick={onToggleMasterLock}
              aria-pressed={settings.masterLocked}
              aria-label={`Tema kilidi ${settings.masterLocked ? 'açık' : 'kapalı'}`}
              title={settings.masterLocked ? 'Tema kilidini kapat' : 'Tema kilidini aç'}
              className="sp-lock-slot flex-shrink-0 active:scale-[0.98]"
            >
              <span
                className={`relative flex h-[18px] w-[36px] flex-shrink-0 items-center rounded-full px-[2px] transition-all ${
                  settings.masterLocked
                    ? 'glass-3d-toggle-neon'
                    : 'glass-3d-toggle-off'
                }`}
              >
                <span
                  className="glass-3d-knob h-[13px] w-[13px] rounded-full transition-transform duration-150"
                  style={{
                    transform: settings.masterLocked
                      ? 'translateX(17px)'
                      : 'translateX(0px)',
                  }}
                />
              </span>
              <span
                className="whitespace-nowrap text-[11px] font-bold leading-none"
                style={{
                  color: settings.masterLocked ? 'var(--sp-unlock-text)' : 'var(--sp-text)',
                  textShadow: settings.masterLocked ? 'var(--sp-unlock-glow)' : 'none',
                }}
              >
                Tema Kilidi
              </span>
            </button>

            {/* Right: Compact Modern | 3D selector */}
            <div className="flex flex-shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetDimension('2d')}
                aria-pressed={isModern}
                className={`glass-3d-btn flex h-[32px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[12px] font-bold leading-none ${
                  isModern ? 'glass-3d-btn-active' : ''
                }`}
              >
                Modern
              </button>
              <button
                type="button"
                onClick={() => onSetDimension('3d')}
                aria-pressed={is3d}
                className={`glass-3d-btn flex h-[32px] items-center justify-center whitespace-nowrap rounded-full px-3.5 text-[12px] font-bold leading-none ${
                  is3d ? 'glass-3d-btn-active' : ''
                }`}
              >
                3D
              </button>
            </div>
          </div>

          {/* C + D) 6 RECESSED-BEZEL TOGGLES & 6 TALL GLASS TUBES — live --sp-bg stage behind tubes! */}
          <div className="sp-console-fon-stage flex min-h-0 flex-1 flex-col rounded-2xl px-1.5 py-2 sm:px-3 sm:py-2.5">
            <div className="grid h-full min-h-0 grid-cols-6 gap-[4px] sm:gap-2">
              {TUBE_CHANNELS.map((channel) => (
                <ColorTube
                  key={channel.key}
                  channelKey={channel.key}
                  label={channel.label}
                  position={settings.channels[channel.key]}
                  isUnlocked={settings.unlockedChannel === channel.key}
                  masterLocked={settings.masterLocked}
                  onToggleChannel={() => onToggleSingleChannel(channel.key)}
                  onChange={(pos) => onChangeChannel(channel.key, pos)}
                />
              ))}
            </div>
          </div>

          {/* E) COMPACT BOTTOM 5-BUTTON BAR (42x36px) — more room for vertical tubes! */}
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
                onClick={() => onStepActiveChannel(-1 / 160)}
                disabled={!hasUnlockedChannel}
                className="glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px] disabled:opacity-45"
                aria-label="Hassas ayar azalt"
                title="Hassas ayar (−)"
              >
                <Minus size={18} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={() => onStepActiveChannel(1 / 160)}
                disabled={!hasUnlockedChannel}
                className="glass-3d-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px] disabled:opacity-45"
                aria-label="Hassas ayar artır"
                title="Hassas ayar (+)"
              >
                <Plus size={18} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={handleSaveClick}
                className={`sp-save-disk-btn flex h-[36px] w-[42px] flex-shrink-0 items-center justify-center rounded-[10px] ${
                  saveFlash ? 'sp-save-flash' : ''
                }`}
                aria-label="Temayı kaydet"
                title="Kaydet"
              >
                <span
                  aria-hidden="true"
                  className="text-[20px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]"
                >
                  💾
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Themes Save / Manage Modal (triggered by top-left logo) */}
      <CustomThemesModal
        open={customModalOpen}
        onClose={() => setCustomModalOpen(false)}
        customThemes={customThemes}
        activeThemeId={settings.activeThemeId}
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
