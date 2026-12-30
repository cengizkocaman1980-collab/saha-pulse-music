import { Check, Lock, Minus, Plus, RotateCcw, Save, Unlock } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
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
  LockableChannelKey,
  ThemeSettings,
  TubeChannelKey,
  UiMode,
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
  onToggleUiMode: (mode: Exclude<UiMode, 'glossy'>) => void;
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
  onToggleUiMode,
  onChangeMenuBg,
  onStepActiveChannel,
  onSave,
  onReset,
  onBack,
  onSaveCustomTheme,
  onApplyCustomTheme,
  onDeleteCustomTheme,
}: Props) {
  const [savedNotice, setSavedNotice] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const menuTrackRef = useRef<HTMLDivElement>(null);
  const menuDraggingRef = useRef(false);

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
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1600);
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

  const isMatte = settings.uiMode === 'matte';
  const isClassic2d = settings.uiMode === 'classic2d';

  return (
    <div className="flex h-full min-h-0 flex-col p-1.5 sm:p-2">
      {/* Double-framed dark metallic 3D hardware mixer console — fills entire screen without double header */}
      <div className="glass-3d-console-outer flex h-full min-h-0 flex-col rounded-[26px] p-1.5 sm:p-2">
        <div className="glass-3d-console-inner flex h-full min-h-0 flex-col gap-2.5 rounded-[20px] p-2 sm:gap-3 sm:p-3.5">
          {/* A) TOP DARK CONTROL BAR: [Left: Live Logo] [Center: M.Fonu rainbow slider] [Right: M.Fonu switch] */}
          <div className="glass-3d-inset flex flex-shrink-0 items-center gap-2.5 rounded-2xl px-2 py-2 sm:gap-3 sm:px-3">
            {/* 1. Left: Live 3D Logo opens Custom Themes modal */}
            <SahaPulseLogo
              onClick={() => setCustomModalOpen(true)}
              ariaLabel="Özel Tema Kaydet ve Temalarım"
              title="Özel tema kaydet / temalarım"
            />

            {/* 2. Center: Horizontal 3D glass rainbow tube + centered M.Fonu label underneath */}
            <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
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
                className={`relative flex h-6 w-full items-center rounded-full ${
                  menuBlocked
                    ? 'pointer-events-none cursor-not-allowed opacity-60'
                    : 'cursor-ew-resize'
                }`}
                style={{
                  touchAction: 'none',
                  background: MENU_FONU_GRADIENT,
                  border: menuUnlocked
                    ? '1.5px solid #4ade80'
                    : '1px solid rgba(255,255,255,0.32)',
                  boxShadow: menuUnlocked
                    ? '0 0 12px rgba(34, 197, 94, 0.8), inset 0 2px 5px rgba(0,0,0,0.65)'
                    : 'inset 0 2px 5px rgba(0,0,0,0.7)',
                }}
              >
                {menuBlocked && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{ backgroundColor: 'rgba(8,12,20,0.45)' }}
                  />
                )}
                {/* Glossy top glass sheen */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0) 100%)',
                  }}
                />
                {/* Vertical metallic 3D slider knob */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 z-10 h-7 w-3 -translate-x-1/2 -translate-y-1/2 rounded-[5px] border-2"
                  style={{
                    left: `calc(${settings.menuBg * 100}% * 0.9 + 5%)`,
                    borderColor: menuUnlocked ? '#4ade80' : '#ffffff',
                    background:
                      'linear-gradient(90deg, #e2e8f0 0%, #64748b 50%, #1e293b 100%)',
                    boxShadow: `0 2px 7px rgba(0,0,0,0.9), 0 0 8px ${menuPreviewHex}`,
                  }}
                />
              </div>
              <span
                className="text-[10.5px] font-bold leading-none"
                style={{
                  color: menuUnlocked ? '#4ade80' : '#cbd5e1',
                  textShadow: menuUnlocked ? '0 0 7px rgba(34,197,94,0.65)' : 'none',
                }}
              >
                M.Fonu
              </span>
            </div>

            {/* 3. Right: Separate recessed-bezel capsule lock switch (no text) */}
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
          </div>

          {/* B) SLIM 3-MODE CAPSULE STRIP: Tema Kilidi | Mat Görünüm | Klasik 2D */}
          <div className="grid flex-shrink-0 grid-cols-3 gap-1.5 sm:gap-2">
            {/* 1. Tema Kilidi */}
            <button
              type="button"
              onClick={onToggleMasterLock}
              aria-pressed={settings.masterLocked}
              className="glass-3d-btn flex min-h-[34px] items-center justify-center gap-1 rounded-full px-1.5 py-1 text-[10.5px] font-bold leading-none sm:text-[11px]"
              style={
                settings.masterLocked
                  ? {
                      background:
                        'linear-gradient(180deg, #4ade80 0%, #16a34a 55%, #14532d 100%)',
                      color: '#03200f',
                      borderColor: 'rgba(187,247,208,0.9)',
                      boxShadow:
                        '0 0 12px rgba(34,197,94,0.82), inset 0 1.5px 1px rgba(255,255,255,0.72)',
                    }
                  : { color: 'var(--sp-passive-contrast)' }
              }
            >
              {settings.masterLocked ? (
                <Lock size={11} strokeWidth={2.7} className="flex-shrink-0" />
              ) : (
                <Unlock size={11} strokeWidth={2.5} className="flex-shrink-0 opacity-80" />
              )}
              <span className="whitespace-nowrap">Tema Kilidi</span>
            </button>

            {/* 2. Mat Görünüm */}
            <button
              type="button"
              onClick={() => onToggleUiMode('matte')}
              aria-pressed={isMatte}
              className={`glass-3d-btn flex min-h-[34px] items-center justify-center gap-1 rounded-full px-1.5 py-1 text-[10.5px] font-bold leading-none sm:text-[11px] ${
                isMatte ? 'glass-3d-btn-active' : ''
              }`}
            >
              <span
                className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/75"
                style={{
                  backgroundColor: isMatte ? '#4ade80' : '#94a3b8',
                  boxShadow: isMatte ? '0 0 7px #4ade80' : 'none',
                }}
              />
              <span className="whitespace-nowrap">Mat Görünüm</span>
            </button>

            {/* 3. Klasik 2D */}
            <button
              type="button"
              onClick={() => onToggleUiMode('classic2d')}
              aria-pressed={isClassic2d}
              className={`glass-3d-btn flex min-h-[34px] items-center justify-center gap-1 rounded-full px-1.5 py-1 text-[10.5px] font-bold leading-none sm:text-[11px] ${
                isClassic2d ? 'glass-3d-btn-active' : ''
              }`}
            >
              <span
                className="h-2.5 w-2.5 flex-shrink-0 rounded-full border border-white/75"
                style={{
                  backgroundColor: isClassic2d ? '#38bdf8' : '#3b82f6',
                  boxShadow: isClassic2d ? '0 0 7px #38bdf8' : 'none',
                }}
              />
              <span className="whitespace-nowrap">Klasik 2D</span>
            </button>
          </div>

          {/* C + D) 6 RECESSED-BEZEL TOGGLES & 6 TALL THIN 3D GLASS TUBES */}
          <div className="glass-3d-inset flex min-h-0 flex-1 flex-col rounded-2xl px-1.5 py-2.5 sm:px-3.5 sm:py-3">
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

          {/* E) BOTTOM ACTION BAR: 5 icon-only 3D square metallic buttons in 2 groups */}
          <div className="flex flex-shrink-0 items-center justify-between gap-2 pt-0.5">
            {/* Left Group: Filled triangle Back + Reset */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onBack}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl"
                aria-label="Geri"
                title="Geri"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                  aria-hidden="true"
                  className="-translate-x-[1px]"
                >
                  <path d="M12.2 2.2a1 1 0 0 1 0 11.6L12.2 13.8a1 1 0 0 1-1.52.85L2.4 9.05a1.25 1.25 0 0 1 0-2.1L10.68 1.35a1 1 0 0 1 1.52.85Z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => void handleResetClick()}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl"
                aria-label="Varsayılana Sıfırla"
                title="Varsayılana Sıfırla"
              >
                <RotateCcw size={19} strokeWidth={2.4} />
              </button>
            </div>

            {/* Subtle saved toast badge in center gap */}
            {savedNotice && (
              <span className="glass-3d-pill-badge toast-enter flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold leading-none">
                <Check size={12} /> Kaydedildi
              </span>
            )}

            {/* Right Group: Fine Adjust - , + , Glowing filled 3D Save disket */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onStepActiveChannel(-1 / 160)}
                disabled={!hasUnlockedChannel}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl disabled:opacity-45"
                aria-label="Hassas ayar azalt"
                title="Hassas ayar (−)"
              >
                <Minus size={21} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={() => onStepActiveChannel(1 / 160)}
                disabled={!hasUnlockedChannel}
                className="glass-3d-btn flex h-12 w-12 items-center justify-center rounded-2xl disabled:opacity-45"
                aria-label="Hassas ayar artır"
                title="Hassas ayar (+)"
              >
                <Plus size={21} strokeWidth={2.8} />
              </button>
              <button
                type="button"
                onClick={handleSaveClick}
                className="sp-save-disk-btn flex h-12 w-12 items-center justify-center rounded-2xl active:scale-95"
                aria-label="Temayı kaydet"
                title="Kaydet"
              >
                {savedNotice ? (
                  <Check size={22} strokeWidth={2.8} />
                ) : (
                  <Save size={22} strokeWidth={2.2} />
                )}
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
