import { FolderOpen, Globe, Music2, Palette, Sliders, Sparkles, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BUILT_IN_SCREEN_THEMES } from '../../lib/screenThemes';
import type {
  ScreenThemeSelection,
  UploadedScreenThemeMeta,
} from '../../lib/screenThemes';
import { getCustomThemeStudioMode, getHighResRgb, rgbToHex } from '../../lib/theme';
import type { CustomTheme } from '../../lib/theme';
import { resolveAdvancedTargetHex } from '../../lib/advancedStudio';
import type { AdvancedChannelState, StudioMode } from '../../lib/advancedStudio';
import ScreenThemeBackdrop from '../ScreenThemeBackdrop';
import { spAlert, spConfirm, spPrompt } from '../ui/SpDialog';

export type LogoModalTab = 'presets' | 'import' | 'palettes';

interface Props {
  open: boolean;
  initialTab?: LogoModalTab;
  studioMode: StudioMode;
  onSelectStudioMode: (mode: StudioMode) => void;
  onClose: () => void;
  customThemes: CustomTheme[];
  activeThemeId: string;
  activeScreenTheme: ScreenThemeSelection;
  currentTrackTitle?: string | null;
  uploadedScreenThemes: UploadedScreenThemeMeta[];
  screenThemeUrls: Record<string, string>;
  onSelectScreenTheme: (sel: ScreenThemeSelection) => void;
  onImportScreenThemeFile: (file: File) => Promise<void>;
  onDownloadScreenThemeUrl: (url: string) => Promise<void>;
  onDeleteScreenTheme: (id: string) => Promise<void>;
  onSaveNew: (name: string) => void;
  onApply: (theme: CustomTheme) => void;
  onDelete: (id: string) => void;
}

export default function CustomThemesModal({
  open,
  initialTab = 'presets',
  studioMode,
  onSelectStudioMode,
  onClose,
  customThemes,
  activeThemeId,
  activeScreenTheme,
  currentTrackTitle = null,
  uploadedScreenThemes,
  screenThemeUrls,
  onSelectScreenTheme,
  onImportScreenThemeFile,
  onDownloadScreenThemeUrl,
  onDeleteScreenTheme,
  onSaveNew,
  onApply,
  onDelete,
}: Props) {
  const [tab, setTab] = useState<LogoModalTab>(initialTab);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const paletteInputRef = useRef<HTMLInputElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setClosing(false);
      setTab(initialTab);
      if (initialTab === 'palettes') {
        window.setTimeout(() => {
          paletteInputRef.current?.focus();
        }, 80);
      }
    }
  }, [open, initialTab]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current != null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const triggerAnimatedClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    if (closeTimerRef.current != null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setClosing(false);
      onClose();
    }, 370);
  }, [closing, onClose]);

  if (!open) return null;

  const studioPalettes = customThemes.filter(
    (item) => getCustomThemeStudioMode(item) === studioMode
  );
  const studioLabel = studioMode === 'advanced' ? 'Gelişmiş Stüdyo' : 'Klasik Stüdyo';

  const handleSavePalette = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      void spAlert('Lütfen özel renk paleti için bir isim yaz.', 'Tema Adı Gerekli');
      return;
    }
    onSaveNew(trimmed);
    setName('');
  };

  const handleDeletePalette = async (theme: CustomTheme) => {
    const ok = await spConfirm(
      `"${theme.name}" özel paleti silinsin mi?`,
      'Paleti Sil',
      'Sil',
      true
    );
    if (ok) onDelete(theme.id);
  };

  const handleDeleteUpload = async (item: UploadedScreenThemeMeta) => {
    const ok = await spConfirm(
      `"${item.name}" görsel teması silinsin mi?`,
      'Temayı Sil',
      'Sil',
      true
    );
    if (ok) await onDeleteScreenTheme(item.id);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      await onImportScreenThemeFile(file);
      setTab('presets');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Dosya yüklenemedi. Lütfen desteklenen bir görsel, video veya JSON seç.';
      void spAlert(msg, 'Yükleme Hatası');
    } finally {
      setBusy(false);
    }
  };

  const handleUrlDownload = async () => {
    const url = await spPrompt(
      'Görsel, GIF, MP4 veya JSON tema bağlantısını (URL) yapıştır:',
      '',
      'İnternetten İndir',
      'https://...',
      { hideCancel: true, diskIconOnly: true }
    );
    if (!url || !url.trim()) return;
    setBusy(true);
    try {
      await onDownloadScreenThemeUrl(url.trim());
      setTab('presets');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'İndirilemedi. Dosyayı cihaza indirip "Telefondan Yükle" ile ekleyebilirsiniz.';
      void spAlert(msg, 'İndirme Bilgisi');
    } finally {
      setBusy(false);
    }
  };

  const toggleScreenSelection = (sel: ScreenThemeSelection) => {
    const isSame =
      activeScreenTheme.kind === sel.kind && activeScreenTheme.id === sel.id;
    onSelectScreenTheme(isSame ? { kind: 'tube', id: 'tube' } : sel);
  };

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-black/72 p-1.5 backdrop-blur-sm transition-opacity duration-300 ${
        closing ? 'opacity-0' : 'opacity-100'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Görünüm Menüsü ve Temalar"
      onClick={triggerAnimatedClose}
    >
      <div
        className={`glass-3d-card relative flex h-[94dvh] w-[96vw] max-w-[540px] flex-col rounded-3xl p-3.5 sm:p-4 ${
          closing ? 'sp-modal-shrink-to-logo' : 'help-box-enter'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.json,image/*,video/mp4,video/webm,application/json"
          className="hidden"
          onChange={(e) => void handleFileChange(e)}
        />

        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3
            className="min-w-0 text-[16px] font-extrabold leading-tight sm:text-[17px]"
            style={{ color: 'var(--sp-surface-text)' }}
          >
            Görünüm Menüsü &amp; Temalar
          </h3>
          <button
            type="button"
            onClick={triggerAnimatedClose}
            className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Kapat"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Dedicated "Görünüm Menüsü" — Independent Studio Layout Switcher (NO auto-close) */}
        <div className="sp-inset-surface mb-3 flex flex-col gap-1.5 rounded-2xl p-2.5">
          <span
            className="px-1 text-[10.5px] font-extrabold uppercase tracking-wider opacity-85"
            style={{ color: 'var(--sp-surface-muted)' }}
          >
            Görünüm Menüsü
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSelectStudioMode('classic')}
              aria-pressed={studioMode === 'classic'}
              className={`glass-3d-btn flex h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-extrabold whitespace-nowrap ${
                studioMode === 'classic' ? 'glass-3d-btn-active' : ''
              }`}
            >
              <Sliders size={14} />
              <span>Klasik Stüdyo</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectStudioMode('advanced')}
              aria-pressed={studioMode === 'advanced'}
              className={`glass-3d-btn flex h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-extrabold whitespace-nowrap ${
                studioMode === 'advanced' ? 'glass-3d-btn-active' : ''
              }`}
            >
              <Sparkles size={14} />
              <span>Gelişmiş Stüdyo</span>
            </button>
          </div>
        </div>

        {/* 3 Clean Navigation Tabs: Ekran | Yükle | Paletler (Öncekiler removed) */}
        <div className="mb-3 grid grid-cols-3 gap-2">
          {[
            { id: 'presets' as LogoModalTab, label: 'Ekran' },
            { id: 'import' as LogoModalTab, label: 'Yükle' },
            { id: 'palettes' as LogoModalTab, label: 'Paletler' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`glass-3d-btn flex h-[36px] items-center justify-center whitespace-nowrap rounded-xl px-2 text-xs font-extrabold leading-none ${
                  active ? 'glass-3d-btn-active' : ''
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          {/* 1) Ekran: Buz Cam Işığı + Uploaded Photos, GIFs & Videos directly here (per track) */}
          {tab === 'presets' && (
            <div className="flex flex-col gap-3">
              {/* Per-track status pill */}
              <div
                className="sp-inset-surface flex items-center gap-2 rounded-xl px-3 py-2 text-[11.5px] font-bold"
                style={{ color: 'var(--sp-surface-muted)' }}
              >
                <Music2 size={14} className="flex-shrink-0" style={{ color: 'var(--sp-active)' }} />
                <span className="min-w-0 flex-1 truncate">
                  {currentTrackTitle
                    ? `Seçili şarkı: ${currentTrackTitle}`
                    : 'Önce bir şarkı seç; görseller şarkıya özel kaydedilir'}
                </span>
                {activeScreenTheme.kind !== 'tube' && (
                  <button
                    type="button"
                    onClick={() => onSelectScreenTheme({ kind: 'tube', id: 'tube' })}
                    className="glass-3d-btn flex-shrink-0 rounded-lg px-2 py-1 text-[10.5px] font-extrabold"
                  >
                    Boşalt
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Only built-in template: Buz Cam Işığı */}
                {BUILT_IN_SCREEN_THEMES.map((preset) => {
                  const isSelected =
                    activeScreenTheme.kind === 'preset' &&
                    activeScreenTheme.id === preset.id;
                  const sel: ScreenThemeSelection = { kind: 'preset', id: preset.id };

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => toggleScreenSelection(sel)}
                      className="sp-inset-surface group flex flex-col overflow-hidden rounded-2xl p-1.5 text-left transition-transform active:scale-[0.98]"
                      style={{
                        borderWidth: isSelected ? '2px' : '1px',
                        borderColor: isSelected ? 'var(--sp-active)' : undefined,
                        boxShadow: isSelected ? '0 0 12px var(--sp-active-glow)' : undefined,
                      }}
                    >
                      <div className="relative h-24 w-full overflow-hidden rounded-xl">
                        <ScreenThemeBackdrop
                          selection={sel}
                          isPlaying={isSelected}
                          className="h-full w-full"
                        />
                        {isSelected && (
                          <span
                            className="glass-3d-pill-badge absolute right-1.5 top-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                            aria-hidden="true"
                          >
                            Aktif
                          </span>
                        )}
                      </div>
                      <p
                        className="mt-1.5 px-1 text-xs font-extrabold leading-tight"
                        style={{ color: 'var(--sp-surface-text)' }}
                      >
                        {preset.name}
                      </p>
                      <p
                        className="px-1 text-[10.5px] leading-tight"
                        style={{ color: 'var(--sp-surface-muted)' }}
                      >
                        {preset.subtitle}
                      </p>
                    </button>
                  );
                })}

                {/* All Uploaded Photos, GIFs & Videos appear directly under Ekran */}
                {uploadedScreenThemes.map((item) => {
                  const isSelected =
                    activeScreenTheme.kind === 'custom' &&
                    activeScreenTheme.id === item.id;
                  const mediaUrl = screenThemeUrls[item.id] ?? null;
                  return (
                    <div
                      key={item.id}
                      className="sp-inset-surface relative flex flex-col overflow-hidden rounded-2xl p-1.5"
                      style={{
                        borderWidth: isSelected ? '2px' : '1px',
                        borderColor: isSelected ? 'var(--sp-active)' : undefined,
                        boxShadow: isSelected ? '0 0 12px var(--sp-active-glow)' : undefined,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          toggleScreenSelection({ kind: 'custom', id: item.id })
                        }
                        className="relative h-24 w-full overflow-hidden rounded-xl text-left"
                      >
                        <ScreenThemeBackdrop
                          selection={{ kind: 'custom', id: item.id }}
                          mediaUrl={mediaUrl}
                          mediaMeta={item}
                          isPlaying
                          className="h-full w-full"
                        />
                        {isSelected && (
                          <span
                            className="glass-3d-pill-badge absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                            aria-hidden="true"
                          >
                            Aktif
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteUpload(item)}
                        className="glass-3d-btn absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full"
                        aria-label={`${item.name} görselini sil`}
                        title="Sil"
                      >
                        <X size={12} strokeWidth={3} />
                      </button>
                      <p
                        className="mt-1.5 px-1 text-xs font-bold leading-tight break-words"
                        style={{ color: 'var(--sp-surface-text)' }}
                      >
                        {item.name}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2) Tema / Medya Yükle & İndir */}
          {tab === 'import' && (
            <div className="flex flex-col gap-3 py-1">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="glass-3d-btn glass-3d-btn-active flex min-h-[68px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left disabled:opacity-55"
              >
                <span className="glass-3d-icon-box flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <FolderOpen size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold leading-snug">
                    Telefondan Yükle
                  </span>
                  <span className="block text-[11.5px] leading-tight opacity-85">
                    JPG, PNG, WEBP, GIF, MP4 veya JSON
                  </span>
                </span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleUrlDownload()}
                className="glass-3d-btn flex min-h-[68px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left disabled:opacity-55"
              >
                <span className="glass-3d-icon-box flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-white/20">
                  <Globe size={22} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-extrabold leading-snug">
                    İnternetten İndir
                  </span>
                  <span className="block text-[11.5px] leading-tight opacity-85">
                    URL ile görsel, GIF, MP4 veya JSON ekle
                  </span>
                </span>
              </button>

              <p
                className="sp-inset-surface rounded-2xl px-3.5 py-3 text-xs leading-relaxed"
                style={{ color: 'var(--sp-surface-muted)' }}
              >
                Yüklenen fotoğraf, GIF ve videolar doğrudan &quot;Ekran&quot; sekmesinin altına
                eklenir ve çalan şarkıya özel olarak kaydedilir.
              </p>
            </div>
          )}

          {/* 3) Kayıtlı Renk Paletlerim — Isolated per studioMode (Klasik vs Gelişmiş) */}
          {tab === 'palettes' && (
            <div className="flex flex-col gap-3">
              <div
                className="sp-inset-surface flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[11px] font-extrabold"
                style={{ color: 'var(--sp-surface-muted)' }}
              >
                <span>{studioLabel} Paletleri</span>
                <span style={{ color: 'var(--sp-active)' }}>{studioPalettes.length} kayıt</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={paletteInputRef}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSavePalette()}
                  placeholder={`${studioLabel} palet adı...`}
                  maxLength={36}
                  className="glass-3d-inset min-w-0 flex-1 rounded-2xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
                  style={{ color: '#f4f8ff' }}
                />
                <button
                  type="button"
                  onClick={handleSavePalette}
                  className="glass-3d-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl"
                  aria-label="Özel renk paletini kaydet"
                  title="Kaydet"
                >
                  <span
                    aria-hidden="true"
                    className="text-[21px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.38)]"
                  >
                    💾
                  </span>
                </button>
              </div>

              {studioPalettes.length === 0 ? (
                <div
                  className="sp-inset-surface flex flex-col items-center gap-2 rounded-2xl px-4 py-8 text-center text-xs font-semibold"
                  style={{ color: 'var(--sp-surface-muted)' }}
                >
                  <Palette size={22} className="opacity-70" />
                  <span>
                    {studioLabel} için henüz kayıtlı palet yok. Yukarıdan isim verip mevcut
                    tüp düzenini kaydedebilirsin.
                  </span>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {studioPalettes.map((item) => {
                    const isActive = activeThemeId === `custom:${item.id}`;
                    const adv = item.advancedTargets as
                      | Record<string, AdvancedChannelState>
                      | undefined;
                    const dots =
                      item.studioMode === 'advanced' &&
                      adv?.aktif &&
                      adv?.pasif &&
                      adv?.cerceve &&
                      adv?.fon
                        ? [
                            resolveAdvancedTargetHex(adv.aktif),
                            resolveAdvancedTargetHex(adv.pasif),
                            resolveAdvancedTargetHex(adv.cerceve),
                            resolveAdvancedTargetHex(adv.fon),
                          ]
                        : [
                            rgbToHex(getHighResRgb(item.channels.aktif)),
                            rgbToHex(getHighResRgb(item.channels.pasif)),
                            rgbToHex(getHighResRgb(item.channels.cerceve)),
                            rgbToHex(getHighResRgb(item.channels.fon)),
                          ];
                    return (
                      <div
                        key={item.id}
                        className="sp-inset-surface flex flex-col gap-2 rounded-2xl px-3.5 py-3"
                        style={
                          isActive
                            ? {
                                borderWidth: '1.5px',
                                borderColor: 'var(--sp-active)',
                              }
                            : undefined
                        }
                      >
                        {/* Full, unclipped palette name on its own row */}
                        <p
                          className="w-full break-words text-[14px] font-extrabold leading-snug"
                          style={{ color: 'var(--sp-surface-text)' }}
                        >
                          {item.name}
                        </p>

                        {/* Second row: 4 color dots + "Ekle" button (no ✓, stays open) + Delete */}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-shrink-0 items-center gap-1.5">
                            {dots.map((hex, i) => (
                              <span
                                key={i}
                                className="h-4 w-4 rounded-full border border-white/65"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onApply(item)}
                              className={`glass-3d-btn flex min-h-[34px] items-center justify-center rounded-xl px-4 text-xs font-extrabold ${
                                isActive ? 'glass-3d-btn-active' : ''
                              }`}
                            >
                              Ekle
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeletePalette(item)}
                              className="glass-3d-btn flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-xl"
                              aria-label={`${item.name} paletini sil`}
                              title="Sil"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
