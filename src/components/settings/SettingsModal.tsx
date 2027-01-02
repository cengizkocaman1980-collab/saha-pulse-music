import {
  ChevronRight,
  Download,
  Globe,
  Info,
  Palette,
  RefreshCw,
  Sliders,
  Timer,
  Type,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  EQ_THEME_LIST,
  createEqBackupJson,
  getMaxVolumePercent,
  loadEqSettings,
  loadEqTheme,
  parseEqBackupJson,
  saveCustomEqPresets,
  saveEqSettings,
  saveEqTheme,
} from '../../lib/equalizer';
import type { EqMaxBoostDb, EqSettings, EqThemeId } from '../../lib/equalizer';
import EqThemePickerModal from '../eq/EqThemePickerModal';
import { spAlert } from '../ui/SpDialog';
import { getHighResRgb, rgbToHex } from '../../lib/theme';
import type {
  CustomTheme,
  DimensionMode,
  LockableChannelKey,
  ThemeSettings,
  TubeChannelKey,
  TypographySettings,
} from '../../lib/theme';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from '../../lib/screenThemes';
import { resolveAdvancedTargetHex } from '../../lib/advancedStudio';
import type {
  AdvancedStudioState,
  AdvancedTargetKey,
  AdvancedTubeRole,
  StudioMode,
} from '../../lib/advancedStudio';
import ModalHeader from '../ModalHeader';
import SahaPulseLogo from '../SahaPulseLogo';
import AppearanceSection from './AppearanceSection';
import TypographySection from './TypographySection';

export type SettingsViewId =
  | 'menu'
  | 'general'
  | 'appearance'
  | 'typography'
  | 'sound'
  | 'about';

interface Props {
  open: boolean;
  onClose: () => void;
  onGoHome: () => void;
  themeSettings: ThemeSettings;
  studioMode: StudioMode;
  advancedStudio: AdvancedStudioState;
  onSelectStudioMode: (mode: StudioMode) => void;
  onChangeAdvancedChannel: (
    target: AdvancedTargetKey,
    role: AdvancedTubeRole,
    nextVal: number
  ) => void;
  onResetAdvancedStudio: () => void;
  customThemes: CustomTheme[];
  activeScreenTheme: ScreenThemeSelection;
  currentTrackTitle?: string | null;
  uploadedScreenThemes: UploadedScreenThemeMeta[];
  screenThemeUrls: Record<string, string>;
  onSelectScreenTheme: (sel: ScreenThemeSelection) => void;
  onImportScreenThemeFile: (file: File) => Promise<void>;
  onDownloadScreenThemeUrl: (url: string) => Promise<void>;
  onDeleteScreenTheme: (id: string) => Promise<void>;
  typography: TypographySettings;
  onChangeTypography: (next: TypographySettings) => void;
  onSaveTypography: () => void;
  onChangeChannel: (key: TubeChannelKey, pos: number) => void;
  onToggleSingleChannel: (key: LockableChannelKey) => void;
  onToggleMasterLock: () => void;
  onSetDimension: (dimension: DimensionMode) => void;
  onChangeMenuBg: (pos: number) => void;
  onStepActiveChannel: (delta: number) => void;
  onSaveTheme: () => void;
  onResetTheme: () => void;
  onSaveCustomTheme: (name: string) => void;
  onApplyCustomTheme: (theme: CustomTheme) => void;
  onDeleteCustomTheme: (id: string) => void;
  onOpenEqualizer: () => void;
  onApplyEqSettings: (settings: EqSettings) => void;
  onEqDataChanged: () => void;
  onOpenSleepTimer: () => void;
  sleepRemaining: number | null;
  sleepEndOfTrack: boolean;
  alarmTimeLabel?: string | null;
  trackCount: number;
  playlistCount: number;
  appVersion: string;
  checkingUpdate: boolean;
  updateStatusMessage: string | null;
  onCheckUpdate: () => void;
  floatingBarEnabled: boolean;
  onToggleFloatingBar: () => void;
}

const HELP_MAP: Record<Exclude<SettingsViewId, 'appearance'>, { title: string; text: string }> = {
  menu: {
    title: 'Saha Music Ayarları',
    text: 'Görünüm, yazı ayarları, ekolayzer, uyku zamanlayıcısı ve sürüm bilgilerine bu menüden ulaşabilirsin. Her alt ekranda sağ üstteki logoya dokunarak kısa bilgi kutusunu açıp kapatabilirsin.',
  },
  general: {
    title: 'Genel',
    text: 'Dil, çevrimdışı yerel depolama ve aktif Tema Kilidi durumunu buradan kontrol edebilirsin. Tüm şarkılar, listeler ve ayarlar cihazında saklanır.',
  },
  typography: {
    title: 'Yazı Ayarları',
    text: 'Otomatik Kontrast açıkken zemin rengine göre yazı ve ikonlar otomatik okunaklı tona geçer. Yazı boyutunu %80–%130 arası değiştirebilir, kalınlık ve çevrimdışı yazı tipini seçip sağ alttaki disket ile kaydedebilirsin.',
  },
  sound: {
    title: 'Ses Ayarları',
    text: 'Ekolayzer temasını seçebilir, maksimum ses yükseltme sınırını belirleyebilir, başlangıçta otomatik açılmayı yönetebilir ve özel ses profillerini yedekleyip geri yükleyebilirsin.',
  },
  about: {
    title: 'Saha Pulse Music Player',
    text: 'İnternetsiz çalışan, 6+1 renk tüpü konsollu, 3 görünüm modlu ve 10/20/30 bantlı ekolayzera sahip müzik çalar. Güncellemeleri Kontrol Et ile yeni sürümü denetleyebilirsin; şarkıların ve temaların korunur.',
  },
};

function formatSleepBadge(remaining: number | null, endOfTrack: boolean): string {
  if (endOfTrack) return 'Şarkı Sonu';
  if (remaining != null) {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }
  return 'Kapalı';
}

function shortVersion(ver: string): string {
  if (!ver || ver === 'dev') return 'vDev';
  const match = ver.match(/^(\d{4})(\d{2})(\d{2})/);
  if (match) return `${match[3]}.${match[2]}`;
  return ver.length > 8 ? ver.slice(0, 8) : ver;
}

export default function SettingsModal({
  open,
  onClose,
  onGoHome,
  themeSettings,
  studioMode,
  advancedStudio,
  onSelectStudioMode,
  onChangeAdvancedChannel,
  onResetAdvancedStudio,
  customThemes,
  activeScreenTheme,
  currentTrackTitle = null,
  uploadedScreenThemes,
  screenThemeUrls,
  onSelectScreenTheme,
  onImportScreenThemeFile,
  onDownloadScreenThemeUrl,
  onDeleteScreenTheme,
  typography,
  onChangeTypography,
  onSaveTypography,
  onChangeChannel,
  onToggleSingleChannel,
  onToggleMasterLock,
  onSetDimension,
  onChangeMenuBg,
  onStepActiveChannel,
  onSaveTheme,
  onResetTheme,
  onSaveCustomTheme,
  onApplyCustomTheme,
  onDeleteCustomTheme,
  onOpenEqualizer,
  onApplyEqSettings,
  onEqDataChanged,
  onOpenSleepTimer,
  sleepRemaining,
  sleepEndOfTrack,
  alarmTimeLabel,
  trackCount,
  playlistCount,
  appVersion,
  checkingUpdate,
  updateStatusMessage,
  onCheckUpdate,
  floatingBarEnabled,
  onToggleFloatingBar,
}: Props) {
  const [view, setView] = useState<SettingsViewId>('menu');
  const [helpOpen, setHelpOpen] = useState(false);
  const [saveFlash, setSaveFlash] = useState(false);
  const [eqTheme, setEqTheme] = useState<EqThemeId>(loadEqTheme);
  const [eqSettings, setEqSettings] = useState<EqSettings>(loadEqSettings);
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const saveFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveFlashTimerRef.current != null) {
        window.clearTimeout(saveFlashTimerRef.current);
      }
    };
  }, []);

  // Reset contextual help closed whenever modal opens/closes or sub-view changes
  useEffect(() => {
    setHelpOpen(false);
    if (!open) {
      setView('menu');
      setThemePickerOpen(false);
    } else {
      setEqTheme(loadEqTheme());
      setEqSettings(loadEqSettings());
    }
  }, [open, view]);

  if (!open) return null;

  const handleBack = () => {
    if (view === 'menu') {
      setHelpOpen(false);
      onClose();
    } else {
      setView('menu');
    }
  };

  const handleBottomSave = () => {
    onSaveTheme();
    onSaveTypography();
    setSaveFlash(true);
    if (saveFlashTimerRef.current != null) {
      window.clearTimeout(saveFlashTimerRef.current);
    }
    saveFlashTimerRef.current = window.setTimeout(() => {
      setSaveFlash(false);
      saveFlashTimerRef.current = null;
    }, 300);
  };

  // Appearance console fills 100dvh vertically while keeping sleek thin rounded outer frame horizontally
  if (view === 'appearance') {
    return (
      <div
        className="sp-outer-frame fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden px-1.5 py-1"
        role="dialog"
        aria-modal="true"
        aria-label="Görünüm"
      >
        <AppearanceSection
          settings={themeSettings}
          studioMode={studioMode}
          advancedStudio={advancedStudio}
          onSelectStudioMode={onSelectStudioMode}
          onChangeAdvancedChannel={onChangeAdvancedChannel}
          onResetAdvancedStudio={onResetAdvancedStudio}
          customThemes={customThemes}
          activeScreenTheme={activeScreenTheme}
          currentTrackTitle={currentTrackTitle}
          uploadedScreenThemes={uploadedScreenThemes}
          screenThemeUrls={screenThemeUrls}
          onSelectScreenTheme={onSelectScreenTheme}
          onImportScreenThemeFile={onImportScreenThemeFile}
          onDownloadScreenThemeUrl={onDownloadScreenThemeUrl}
          onDeleteScreenTheme={onDeleteScreenTheme}
          onChangeChannel={onChangeChannel}
          onToggleSingleChannel={onToggleSingleChannel}
          onToggleMasterLock={onToggleMasterLock}
          onSetDimension={onSetDimension}
          onChangeMenuBg={onChangeMenuBg}
          onStepActiveChannel={onStepActiveChannel}
          onSave={onSaveTheme}
          onReset={onResetTheme}
          onBack={() => setView('menu')}
          onSaveCustomTheme={onSaveCustomTheme}
          onApplyCustomTheme={onApplyCustomTheme}
          onDeleteCustomTheme={onDeleteCustomTheme}
          onGoHome={onGoHome}
          onOpenSettings={() => setView('menu')}
        />
      </div>
    );
  }

  const titleMap: Record<Exclude<SettingsViewId, 'appearance'>, string> = {
    menu: 'Saha Music Ayarları',
    general: 'Genel',
    typography: 'Yazı Ayarları',
    sound: 'Ses',
    about: 'Hakkında',
  };

  const activeThemeName =
    EQ_THEME_LIST.find((t) => t.id === eqTheme)?.name ?? 'Saha Stüdyo';

  const handleSelectEqTheme = (nextTheme: EqThemeId) => {
    setEqTheme(nextTheme);
    saveEqTheme(nextTheme);
    onEqDataChanged();
  };

  const handleSetMaxBoost = (nextDb: EqMaxBoostDb) => {
    const maxPct = getMaxVolumePercent(nextDb);
    const next: EqSettings = {
      ...eqSettings,
      maxBoostDb: nextDb,
      volumePercent: Math.min(eqSettings.volumePercent, maxPct),
    };
    setEqSettings(next);
    saveEqSettings(next);
    onApplyEqSettings(next);
    onEqDataChanged();
  };

  const handleToggleAutoEnable = () => {
    const next: EqSettings = {
      ...eqSettings,
      autoEnableOnStart: !eqSettings.autoEnableOnStart,
    };
    setEqSettings(next);
    saveEqSettings(next);
    onEqDataChanged();
  };

  const handleExportEqBackup = () => {
    try {
      const json = createEqBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'saha-music-ekolayzer-yedek.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      void spAlert('Yedek dosyası oluşturulamadı.', 'Hata');
    }
  };

  const handleImportEqBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = parseEqBackupJson(text);
      saveEqTheme(restored.theme);
      saveEqSettings(restored.settings);
      saveCustomEqPresets(restored.presets);
      setEqTheme(restored.theme);
      setEqSettings(restored.settings);
      onApplyEqSettings(restored.settings);
      onEqDataChanged();
      await spAlert(
        `${restored.presets.length} özel profil ve ses ayarları geri yüklendi.`,
        'Yedek Yüklendi'
      );
    } catch {
      await spAlert('Seçilen dosya geçerli bir ses yedeği değil.', 'Geri Yükleme Hatası');
    }
  };

  // Live 4 round color dots for Görünüm row (Aktif, Pasif, Çerçeve, Fon)
  const paletteDots =
    studioMode === 'advanced'
      ? [
          resolveAdvancedTargetHex(advancedStudio.targets.aktif),
          resolveAdvancedTargetHex(advancedStudio.targets.pasif),
          resolveAdvancedTargetHex(advancedStudio.targets.cerceve),
          resolveAdvancedTargetHex(advancedStudio.targets.fon),
        ]
      : [
          rgbToHex(getHighResRgb(themeSettings.channels.aktif)),
          rgbToHex(getHighResRgb(themeSettings.channels.pasif)),
          rgbToHex(getHighResRgb(themeSettings.channels.cerceve)),
          rgbToHex(getHighResRgb(themeSettings.channels.fon)),
        ];

  const sleepOnlyBadge = formatSleepBadge(sleepRemaining, sleepEndOfTrack);
  const sleepBadge = alarmTimeLabel
    ? sleepOnlyBadge === 'Kapalı'
      ? `⏰ ${alarmTimeLabel}`
      : `${sleepOnlyBadge} • ⏰ ${alarmTimeLabel}`
    : sleepOnlyBadge;
  const activeHelp = HELP_MAP[view];

  return (
    <div
      className="sp-outer-frame fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden px-2 py-1.5"
      role="dialog"
      aria-modal="true"
      aria-label={titleMap[view]}
    >
      {/* Sleek rounded outer frame horizontally, full 100dvh vertical height */}
      <div className="sp-main-panel relative flex h-full w-full flex-col overflow-hidden rounded-[24px]">
        <ModalHeader
          title={titleMap[view]}
          roundedTop
          onBack={handleBack}
          helpOpen={helpOpen}
          onToggleHelp={() => setHelpOpen((prev) => !prev)}
          onCloseHelp={() => setHelpOpen(false)}
          helpTitle={activeHelp.title}
          helpText={activeHelp.text}
          onGoHome={onGoHome}
          onOpenSettings={() => {
            if (view !== 'menu') setView('menu');
          }}
        />

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4">
          {view === 'menu' && (
            <div className="flex flex-col gap-2.5 pb-2">
              {/* 1. Genel */}
              <button
                type="button"
                onClick={() => setView('general')}
                className="glass-3d-btn flex min-h-[62px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
              >
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                  style={{
                    background: 'linear-gradient(180deg, #60a5fa 0%, #2563eb 55%, #1e3a8a 100%)',
                  }}
                >
                  <Globe size={20} strokeWidth={2.3} />
                </span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="sp-fs-sm block truncate font-bold leading-snug">Genel</span>
                  <span className="block truncate text-[11px] leading-tight opacity-80">Dil</span>
                </span>
                <span className="glass-3d-pill-badge flex-shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold leading-none">
                  TR
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>

              {/* 2. Görünüm — 4 live palette dots instead of text */}
              <button
                type="button"
                onClick={() => setView('appearance')}
                className="glass-3d-btn flex min-h-[62px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
              >
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                  style={{
                    background: 'linear-gradient(180deg, #fb923c 0%, #ea580c 55%, #7c2d12 100%)',
                  }}
                >
                  <Palette size={20} strokeWidth={2.3} />
                </span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="sp-fs-sm block truncate font-bold leading-snug">Görünüm</span>
                  <span className="block truncate text-[11px] leading-tight opacity-80">Renk</span>
                </span>
                <span className="flex flex-shrink-0 items-center gap-1" aria-label="Aktif renk paleti">
                  {paletteDots.map((hex, i) => (
                    <span
                      key={i}
                      className="h-3.5 w-3.5 rounded-full ring-1 ring-white/35"
                      style={{
                        backgroundColor: hex,
                        boxShadow: `0 1px 3px rgba(0,0,0,0.45)`,
                      }}
                    />
                  ))}
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>

              {/* 3. Yazı Ayarları */}
              <button
                type="button"
                onClick={() => setView('typography')}
                className="glass-3d-btn flex min-h-[62px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
              >
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                  style={{
                    background: 'linear-gradient(180deg, #22d3ee 0%, #0284c7 55%, #0c4a6e 100%)',
                  }}
                >
                  <Type size={20} strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="sp-fs-sm block truncate font-bold leading-snug">Yazı Ayarları</span>
                  <span className="block truncate whitespace-nowrap text-[10.5px] leading-tight opacity-85">
                    Kontrast / Boyut / Tip
                  </span>
                </span>
                <span className="glass-3d-pill-badge flex-shrink-0 rounded-full px-2 py-1 text-[10.5px] font-extrabold leading-none tabular-nums">
                  %{typography.fontScale}
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>

              {/* 4. Ses */}
              <button
                type="button"
                onClick={() => setView('sound')}
                className="glass-3d-btn flex min-h-[62px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
              >
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                  style={{
                    background: 'linear-gradient(180deg, #c084fc 0%, #9333ea 55%, #4c1d95 100%)',
                  }}
                >
                  <Sliders size={20} strokeWidth={2.3} />
                </span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="sp-fs-sm block truncate font-bold leading-snug">Ses</span>
                  <span className="block truncate text-[11px] leading-tight opacity-80">
                    Ekolayzer ve ses
                  </span>
                </span>
                <span className="glass-3d-pill-badge flex-shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold leading-none">
                  10–30
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>

              {/* 5. Uyku Zamanlayıcı */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSleepTimer();
                }}
                className="glass-3d-btn flex min-h-[62px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
              >
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                  style={{
                    background: 'linear-gradient(180deg, #34d399 0%, #059669 55%, #064e3b 100%)',
                  }}
                >
                  <Timer size={20} strokeWidth={2.3} />
                </span>
                <span className="min-w-0 flex-1 overflow-hidden">
                  <span className="sp-fs-sm block truncate font-bold leading-snug">
                    Uyku Zamanlayıcı & Alarm
                  </span>
                  <span className="block truncate text-[11px] leading-tight opacity-80">
                    Otomatik duraklatma ve alarm
                  </span>
                </span>
                <span className="glass-3d-pill-badge flex-shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold leading-none tabular-nums">
                  {sleepBadge}
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>

              {/* 6. Hakkında */}
              <button
                type="button"
                onClick={() => setView('about')}
                className="glass-3d-btn flex min-h-[62px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left"
              >
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl text-white"
                  style={{
                    background: 'linear-gradient(180deg, #fde047 0%, #d97706 58%, #78350f 100%)',
                  }}
                >
                  <Info size={20} strokeWidth={2.3} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-snug">Hakkında</span>
                  <span className="block text-[11px] leading-tight opacity-80">
                    Sürüm ve bilgi
                  </span>
                </span>
                <span className="glass-3d-pill-badge flex-shrink-0 rounded-full px-2.5 py-1 text-[10.5px] font-extrabold leading-none tabular-nums">
                  {shortVersion(appVersion)}
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>
            </div>
          )}

          {view === 'general' && (
            <div className="flex flex-col gap-2.5 pb-2">
              <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl p-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
                    Gezinen Kontrol Çubuğu
                  </p>
                  <p className="mt-0.5 text-[11px]" style={{ color: 'var(--sp-surface-muted)' }}>
                    Ekranda serbestçe taşınan şeffaf çubuk
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleFloatingBar}
                  aria-pressed={floatingBarEnabled}
                  aria-label={`Gezinen Kontrol Çubuğu ${floatingBarEnabled ? 'açık' : 'kapalı'}`}
                  className={`relative box-border flex h-[26px] w-[48px] flex-shrink-0 items-center rounded-full p-[3px] transition-all active:scale-95 ${
                    floatingBarEnabled ? 'glass-3d-toggle-neon' : 'glass-3d-toggle-off'
                  }`}
                >
                  <span
                    className="glass-3d-knob h-[18px] w-[18px] rounded-full transition-transform duration-150"
                    style={{
                      transform: floatingBarEnabled ? 'translateX(22px)' : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              <div className="glass-3d-card flex items-center justify-between gap-2 rounded-2xl p-4">
                <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
                  Uygulama Dili
                </p>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  Türkçe (TR)
                </span>
              </div>

              <div className="glass-3d-card flex items-center justify-between gap-2 rounded-2xl p-4">
                <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
                  Depolama
                </p>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  Yerel
                </span>
              </div>

              <div className="glass-3d-card flex items-center justify-between gap-2 rounded-2xl p-4">
                <p className="text-sm font-bold" style={{ color: 'var(--sp-surface-text)' }}>
                  Tema Kilidi
                </p>
                <span className="glass-3d-pill-badge rounded-full px-3 py-1 text-xs font-extrabold">
                  {themeSettings.masterLocked ? 'Kilitli' : 'Açık'}
                </span>
              </div>
            </div>
          )}

          {view === 'typography' && (
            <TypographySection settings={typography} onChange={onChangeTypography} />
          )}

          {view === 'sound' && (
            <div className="flex flex-col gap-2.5 pb-2">
              <input
                ref={backupInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => void handleImportEqBackup(e)}
              />

              {/* Direct Shortcut to Fullscreen Equalizer */}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEqualizer();
                }}
                className="glass-3d-btn glass-3d-btn-active flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left"
              >
                <span className="flex items-center gap-2.5">
                  <Sliders size={19} strokeWidth={2.4} />
                  <span className="text-sm font-extrabold">Ekolayzeri Aç</span>
                </span>
                <span className="flex items-center gap-1 text-[11px] font-bold opacity-90">
                  <span>10 / 20 / 30</span>
                  <ChevronRight size={16} />
                </span>
              </button>

              {/* 1. Ekolayzer Teması */}
              <button
                type="button"
                onClick={() => setThemePickerOpen(true)}
                className="glass-3d-btn flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-snug">
                    Ekolayzer Teması
                  </span>
                  <span className="block truncate text-[11px] opacity-80">
                    {activeThemeName}
                  </span>
                </span>
                <ChevronRight size={18} className="flex-shrink-0 opacity-85" />
              </button>

              {/* 2. Maksimum Yükseltme Sınırı */}
              <div className="glass-3d-card flex flex-col gap-2 rounded-2xl p-3.5">
                <div>
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--sp-surface-text)' }}
                  >
                    Maksimum Yükseltme Sınırı
                  </p>
                  <p
                    className="mt-0.5 text-[11px]"
                    style={{ color: 'var(--sp-surface-muted)' }}
                  >
                    Hoparlör koruması için ses yükseltme üst tavanı
                  </p>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      { value: 'auto', label: 'Otomatik' },
                      { value: 6, label: '+6 dB' },
                      { value: 12, label: '+12 dB' },
                      { value: 15, label: '+15 dB' },
                    ] as Array<{ value: EqMaxBoostDb; label: string }>
                  ).map((opt) => {
                    const active = eqSettings.maxBoostDb === opt.value;
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        onClick={() => handleSetMaxBoost(opt.value)}
                        aria-pressed={active}
                        className={`glass-3d-btn flex h-[34px] items-center justify-center rounded-xl px-1 text-[11px] font-extrabold whitespace-nowrap ${
                          active ? 'glass-3d-btn-active' : ''
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Başlangıçta Otomatik Aç */}
              <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl p-3.5">
                <div className="min-w-0">
                  <p
                    className="text-sm font-bold"
                    style={{ color: 'var(--sp-surface-text)' }}
                  >
                    Başlangıçta Otomatik Aç
                  </p>
                  <p
                    className="mt-0.5 text-[11px]"
                    style={{ color: 'var(--sp-surface-muted)' }}
                  >
                    Uygulama açılışında son ekolayzer ayarını uygula
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleAutoEnable}
                  role="switch"
                  aria-checked={eqSettings.autoEnableOnStart}
                  aria-label="Başlangıçta Otomatik Aç"
                  className={`relative box-border flex h-[26px] w-[48px] flex-shrink-0 items-center rounded-full p-[3px] transition-all active:scale-95 ${
                    eqSettings.autoEnableOnStart ? 'sp-eq-switch-on' : 'sp-eq-switch-off'
                  }`}
                >
                  <span
                    className="h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-transform duration-150"
                    style={{
                      transform: eqSettings.autoEnableOnStart
                        ? 'translateX(22px)'
                        : 'translateX(0px)',
                    }}
                  />
                </button>
              </div>

              {/* 4. Ses Profillerini Yedekle / Geri Yükle */}
              <div className="glass-3d-card flex flex-col gap-2 rounded-2xl p-3.5">
                <p
                  className="text-sm font-bold"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  Ses Profillerini Yedekle / Geri Yükle
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleExportEqBackup}
                    className="glass-3d-btn flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-xs font-extrabold"
                  >
                    <Download size={14} />
                    <span>Yedekle</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backupInputRef.current?.click()}
                    className="glass-3d-btn flex min-h-[42px] items-center justify-center gap-1.5 rounded-2xl px-2.5 text-xs font-extrabold"
                  >
                    <Upload size={14} />
                    <span>Geri Yükle</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {view === 'about' && (
            <div className="flex flex-col items-center gap-3.5 pb-2 pt-2">
              <SahaPulseLogo variant="lg" />
              <div className="glass-3d-card w-full rounded-3xl p-4 text-center">
                <p
                  className="text-base font-extrabold"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  Saha Pulse Music Player
                </p>
                <p className="mt-0.5 text-xs font-semibold text-amber-400">
                  Paradise Edition
                </p>
              </div>
              <div className="grid w-full grid-cols-2 gap-3">
                <div className="glass-3d-card rounded-2xl p-3.5 text-center">
                  <p className="text-[11px]" style={{ color: 'var(--sp-surface-muted)' }}>
                    Kitaplık
                  </p>
                  <p
                    className="mt-1 text-2xl font-black tabular-nums"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {trackCount}
                  </p>
                </div>
                <div className="glass-3d-card rounded-2xl p-3.5 text-center">
                  <p className="text-[11px]" style={{ color: 'var(--sp-surface-muted)' }}>
                    Oynatma Listesi
                  </p>
                  <p
                    className="mt-1 text-2xl font-black tabular-nums"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {playlistCount}
                  </p>
                </div>
              </div>

              <div className="glass-3d-card flex w-full flex-col gap-3 rounded-3xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-[11px] font-semibold"
                      style={{ color: 'var(--sp-surface-muted)' }}
                    >
                      Aktif Sürüm
                    </p>
                    <p
                      className="mt-0.5 font-mono text-xs font-bold tabular-nums"
                      style={{ color: 'var(--sp-surface-text)' }}
                    >
                      {appVersion}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onCheckUpdate}
                    disabled={checkingUpdate}
                    className="glass-3d-btn flex min-h-[40px] items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-extrabold disabled:opacity-60"
                  >
                    <RefreshCw
                      size={14}
                      className={checkingUpdate ? 'animate-spin' : ''}
                    />
                    Güncellemeleri Kontrol Et
                  </button>
                </div>
                {updateStatusMessage && (
                  <p
                    className="text-center text-xs font-semibold"
                    style={{ color: 'var(--sp-active)' }}
                  >
                    {updateStatusMessage}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Dedicated non-overlapping bottom footer bar with prominent 💾 Save button */}
        <div
          className="flex flex-shrink-0 items-center justify-end border-t px-3.5 py-2.5"
          style={{ borderTopColor: 'var(--sp-frame-soft-border)' }}
        >
          <button
            type="button"
            onClick={handleBottomSave}
            className={`glass-3d-btn flex h-[48px] w-[52px] items-center justify-center rounded-2xl ${
              saveFlash ? 'sp-save-flash' : ''
            }`}
            aria-label="Ayarları kaydet"
            title="Kaydet"
          >
            <span
              aria-hidden="true"
              className="text-[24px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.38)]"
            >
              💾
            </span>
          </button>
        </div>
      </div>

      <EqThemePickerModal
        open={themePickerOpen}
        activeTheme={eqTheme}
        onSelect={handleSelectEqTheme}
        onClose={() => setThemePickerOpen(false)}
      />
    </div>
  );
}
