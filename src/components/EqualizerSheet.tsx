import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  MoreVertical,
  Pencil,
  RotateCcw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import {
  EQ_BAND_SPECS,
  EQ_PRESET_LIST,
  getPresetGains,
  interpolateGains,
  loadCustomEqPresets,
  loadEqSettings,
  saveCustomEqPresets,
} from '../lib/equalizer';
import type {
  CustomEqPreset,
  EqBandCount,
  EqSettings,
  EqTabMode,
} from '../lib/equalizer';
import { spAlert, spConfirm } from './ui/SpDialog';

interface Props {
  open: boolean;
  onClose: () => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
  onApply: (settings: EqSettings) => void;
}

const BAND_COUNTS: EqBandCount[] = [10, 20, 30];
const DB_MIN = -12;
const DB_MAX = 12;

function formatDbShort(val: number): string {
  const rounded = Math.round(val * 10) / 10;
  const display = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
  return rounded > 0 ? `+${display}` : display;
}

function gainToPercent(gain: number): number {
  const clamped = Math.max(DB_MIN, Math.min(DB_MAX, gain));
  return ((DB_MAX - clamped) / (DB_MAX - DB_MIN)) * 100;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

export default function EqualizerSheet({
  open,
  onClose,
  onGoHome,
  onOpenSettings,
  onApply,
}: Props) {
  const [settings, setSettings] = useState<EqSettings>(() => loadEqSettings());
  const [customPresets, setCustomPresets] = useState<CustomEqPreset[]>(() =>
    loadCustomEqPresets()
  );
  const [extraOpen, setExtraOpen] = useState(false);

  // Save / Rename modal state
  const [nameModal, setNameModal] = useState<{
    mode: 'save' | 'rename';
    presetId?: string;
    initialName: string;
  } | null>(null);
  const [draftName, setDraftName] = useState('');

  // Custom preset context menu state
  const [menuPreset, setMenuPreset] = useState<CustomEqPreset | null>(null);

  // Track vertical drag state so 20/30-band horizontal scrolling never alters sliders accidentally
  const sliderTrackRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tenBandStageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    index: number;
    startX: number;
    startY: number;
    mode: 'pending' | 'vertical' | 'ignore' | 'curve';
  } | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setSettings(loadEqSettings());
      setCustomPresets(loadCustomEqPresets());
      setExtraOpen(false);
      setMenuPreset(null);
      setNameModal(null);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (longPressTimerRef.current != null) {
        window.clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  const commit = useCallback(
    (next: EqSettings) => {
      setSettings(next);
      onApply(next);
    },
    [onApply]
  );

  const specs = EQ_BAND_SPECS[settings.bandCount];
  const isScrollableBands = settings.bandCount > 10;

  // Smooth SVG curve coordinates (normalized 0..1000 x 0..100 viewBox)
  const curvePath = useMemo(() => {
    const count = settings.gains.length;
    if (count === 0) return '';
    const pts = settings.gains.map((g, i) => ({
      x: ((i + 0.5) / count) * 1000,
      y: gainToPercent(g),
    }));
    return buildSmoothPath(pts);
  }, [settings.gains]);

  const updateSingleGain = useCallback(
    (index: number, rawGain: number) => {
      const snapped = Math.max(DB_MIN, Math.min(DB_MAX, Math.round(rawGain)));
      setSettings((prev) => {
        if (prev.gains[index] === snapped) return prev;
        const nextGains = prev.gains.map((g, i) => (i === index ? snapped : g));
        const next: EqSettings = {
          ...prev,
          gains: nextGains,
          isDirty: true,
        };
        onApply(next);
        return next;
      });
    },
    [onApply]
  );

  const gainFromClientY = (trackEl: HTMLDivElement, clientY: number): number => {
    const rect = trackEl.getBoundingClientRect();
    if (rect.height <= 0) return 0;
    const pct = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return DB_MAX - pct * (DB_MAX - DB_MIN);
  };

  // Single-band vertical slider pointer handling
  const handleBandPointerDown = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    if (!settings.enabled) return;
    if (isScrollableBands) {
      // Wait to confirm intentional vertical drag vs horizontal pan-x scrolling
      dragStateRef.current = {
        pointerId: e.pointerId,
        index,
        startX: e.clientX,
        startY: e.clientY,
        mode: 'pending',
      };
      return;
    }
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = {
      pointerId: e.pointerId,
      index,
      startX: e.clientX,
      startY: e.clientY,
      mode: 'vertical',
    };
    const trackEl = sliderTrackRefs.current[index];
    if (trackEl) {
      updateSingleGain(index, gainFromClientY(trackEl, e.clientY));
    }
  };

  const handleBandPointerMove = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId || !settings.enabled) return;

    if (st.mode === 'pending') {
      const dx = Math.abs(e.clientX - st.startX);
      const dy = Math.abs(e.clientY - st.startY);
      if (dx < 5 && dy < 5) return;
      if (dx > dy) {
        st.mode = 'ignore';
        return;
      }
      st.mode = 'vertical';
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }

    if (st.mode === 'vertical') {
      e.preventDefault();
      const trackEl = sliderTrackRefs.current[index];
      if (trackEl) {
        updateSingleGain(index, gainFromClientY(trackEl, e.clientY));
      }
    }
  };

  const handleBandPointerEnd = (index: number, e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    if (isScrollableBands && st.mode === 'pending') {
      // Deliberate stationary tap on a band track sets its value cleanly
      const dx = Math.abs(e.clientX - st.startX);
      const dy = Math.abs(e.clientY - st.startY);
      if (dx < 6 && dy < 6) {
        const trackEl = sliderTrackRefs.current[index];
        if (trackEl) {
          updateSingleGain(index, gainFromClientY(trackEl, e.clientY));
        }
      }
    }
    dragStateRef.current = null;
  };

  // Smooth curve drawing in 10-band mode
  const handleStageCurveMove = (clientX: number, clientY: number) => {
    const stageEl = tenBandStageRef.current;
    if (!stageEl || settings.bandCount !== 10 || !settings.enabled) return;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const idx = Math.max(
      0,
      Math.min(9, Math.floor(((clientX - rect.left) / rect.width) * 10))
    );
    const trackEl = sliderTrackRefs.current[idx];
    if (trackEl) {
      updateSingleGain(idx, gainFromClientY(trackEl, clientY));
    }
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!settings.enabled || isScrollableBands) return;
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    dragStateRef.current = {
      pointerId: e.pointerId,
      index: -1,
      startX: e.clientX,
      startY: e.clientY,
      mode: 'curve',
    };
    handleStageCurveMove(e.clientX, e.clientY);
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (!st || st.pointerId !== e.pointerId || st.mode !== 'curve') return;
    e.preventDefault();
    handleStageCurveMove(e.clientX, e.clientY);
  };

  const handleStagePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const st = dragStateRef.current;
    if (st && st.pointerId === e.pointerId && st.mode === 'curve') {
      dragStateRef.current = null;
    }
  };

  const toggleEnabled = () => {
    commit({ ...settings, enabled: !settings.enabled });
  };

  const handleResetFlat = () => {
    commit({
      ...settings,
      activeTab: 'presets',
      activePresetId: 'duz',
      isDirty: false,
      gains: getPresetGains('duz', settings.bandCount),
      preampDb: 0,
      bassBoostDb: 0,
    });
  };

  const handleSelectBandCount = (nextCount: EqBandCount) => {
    if (nextCount === settings.bandCount) return;
    const interpolated = interpolateGains(settings.gains, settings.bandCount, nextCount);
    commit({
      ...settings,
      bandCount: nextCount,
      gains: interpolated,
    });
  };

  const handleSelectTab = (nextTab: EqTabMode) => {
    if (nextTab === settings.activeTab) return;
    commit({ ...settings, activeTab: nextTab });
  };

  const handleApplyBuiltInPreset = (presetId: string) => {
    commit({
      ...settings,
      enabled: true,
      activeTab: 'presets',
      activePresetId: presetId,
      isDirty: false,
      gains: getPresetGains(presetId, settings.bandCount),
    });
  };

  const handleApplyCustomPreset = (preset: CustomEqPreset) => {
    commit({
      ...settings,
      enabled: true,
      activeTab: 'custom',
      activePresetId: `custom:${preset.id}`,
      isDirty: false,
      bandCount: preset.bandCount,
      gains: [...preset.gains],
      preampDb: preset.preampDb ?? 0,
      bassBoostDb: preset.bassBoostDb ?? 0,
    });
  };

  const openSaveModal = () => {
    setDraftName('');
    setNameModal({ mode: 'save', initialName: '' });
  };

  const openRenameModal = (preset: CustomEqPreset) => {
    setMenuPreset(null);
    setDraftName(preset.name);
    setNameModal({ mode: 'rename', presetId: preset.id, initialName: preset.name });
  };

  const handleSubmitNameModal = async () => {
    if (!nameModal) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      await spAlert('Lütfen geçerli bir profil adı gir.', 'Ad Gerekli');
      return;
    }

    const lower = trimmed.toLocaleLowerCase('tr-TR');
    const duplicate = customPresets.find(
      (p) =>
        p.name.toLocaleLowerCase('tr-TR') === lower &&
        (nameModal.mode === 'save' || p.id !== nameModal.presetId)
    );
    if (duplicate) {
      await spAlert(
        `"${trimmed}" adında zaten kayıtlı bir profil var. Farklı bir ad seç.`,
        'Aynı İsim Mevcut'
      );
      return;
    }

    const now = Date.now();
    if (nameModal.mode === 'save') {
      const id = `eq_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const entry: CustomEqPreset = {
        id,
        name: trimmed,
        bandCount: settings.bandCount,
        gains: [...settings.gains],
        preampDb: settings.preampDb,
        bassBoostDb: settings.bassBoostDb,
        createdAt: now,
        updatedAt: now,
      };
      const nextList = [entry, ...customPresets];
      setCustomPresets(nextList);
      saveCustomEqPresets(nextList);
      commit({
        ...settings,
        activeTab: 'custom',
        activePresetId: `custom:${id}`,
        isDirty: false,
      });
    } else if (nameModal.presetId) {
      const nextList = customPresets.map((p) =>
        p.id === nameModal.presetId ? { ...p, name: trimmed, updatedAt: now } : p
      );
      setCustomPresets(nextList);
      saveCustomEqPresets(nextList);
    }

    setNameModal(null);
    setDraftName('');
  };

  const handleOverwriteCustomPreset = async (preset: CustomEqPreset) => {
    setMenuPreset(null);
    const ok = await spConfirm(
      `"${preset.name}" profili şu anki ${settings.bandCount} bantlı ayarla güncellensin mi?`,
      'Üzerine Yaz',
      'Güncelle'
    );
    if (!ok) return;
    const now = Date.now();
    const nextList = customPresets.map((p) =>
      p.id === preset.id
        ? {
            ...p,
            bandCount: settings.bandCount,
            gains: [...settings.gains],
            preampDb: settings.preampDb,
            bassBoostDb: settings.bassBoostDb,
            updatedAt: now,
          }
        : p
    );
    setCustomPresets(nextList);
    saveCustomEqPresets(nextList);
    commit({
      ...settings,
      activeTab: 'custom',
      activePresetId: `custom:${preset.id}`,
      isDirty: false,
    });
  };

  const handleDeleteCustomPreset = async (preset: CustomEqPreset) => {
    setMenuPreset(null);
    const ok = await spConfirm(
      `"${preset.name}" özel ses profili silinsin mi?`,
      'Profili Sil',
      'Sil',
      true
    );
    if (!ok) return;
    const nextList = customPresets.filter((p) => p.id !== preset.id);
    setCustomPresets(nextList);
    saveCustomEqPresets(nextList);
    if (settings.activePresetId === `custom:${preset.id}`) {
      commit({
        ...settings,
        activePresetId: 'duz',
        isDirty: true,
      });
    }
  };

  const startPresetLongPress = (preset: CustomEqPreset) => {
    if (longPressTimerRef.current != null) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      setMenuPreset(preset);
    }, 520);
  };

  const cancelPresetLongPress = () => {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  if (!open) return null;

  return (
    <div
      className="sp-outer-frame fixed inset-0 z-[65] flex h-dvh w-full flex-col overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Ekolayzer"
    >
      {/* ROW 1: Compact Top Header (~50px, fits 360px cleanly in 1 line) */}
      <header className="glass-3d-topbar flex h-[52px] flex-shrink-0 items-center justify-between gap-1.5 px-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Geri"
            title="Geri"
          >
            <ChevronLeft size={18} strokeWidth={2.7} />
          </button>
          <h1
            className="truncate whitespace-nowrap text-[14.5px] font-extrabold leading-none sm:text-[16px]"
            style={{ color: 'var(--sp-frame-text)' }}
          >
            Ekolayzer
          </h1>
        </div>

        <div className="flex flex-shrink-0 items-center gap-[5px]">
          <button
            type="button"
            onClick={onGoHome}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-xl text-[15px] leading-none"
            aria-label="Ana menü"
            title="Ana menü"
          >
            <span aria-hidden="true">🏡</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-xl text-[15px] leading-none"
            aria-label="Ayarlar"
            title="Ayarlar"
          >
            <span aria-hidden="true">⚙️</span>
          </button>
          <button
            type="button"
            onClick={handleResetFlat}
            className="glass-3d-btn flex h-[31px] w-[31px] flex-shrink-0 items-center justify-center rounded-full"
            aria-label="Sıfırla"
            title="Tüm bantları 0 dB yap"
          >
            <RotateCcw size={14} strokeWidth={2.6} />
          </button>
          {/* Fixed theme-independent GREEN power switch */}
          <button
            type="button"
            onClick={toggleEnabled}
            role="switch"
            aria-checked={settings.enabled}
            aria-label={settings.enabled ? 'Ekolayzer açık' : 'Ekolayzer kapalı'}
            title={settings.enabled ? 'Açık (kapatmak için dokun)' : 'Kapalı (açmak için dokun)'}
            className={`relative ml-0.5 flex h-[24px] w-[42px] flex-shrink-0 items-center rounded-full p-[2px] transition-all active:scale-95 ${
              settings.enabled ? 'sp-eq-switch-on' : 'sp-eq-switch-off'
            }`}
          >
            <span
              className="h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-transform duration-150"
              style={{
                transform: settings.enabled ? 'translateX(18px)' : 'translateX(0px)',
              }}
            />
          </button>
        </div>
      </header>

      {/* Main full-height canvas inside outer frame */}
      <div className="sp-main-panel m-1.5 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[22px] p-2 sm:p-2.5">
        {/* ROW 2: Band Selector [10 | 20 | 30] & [Hazır | Özel] (~38px) */}
        <div className="mb-1.5 flex h-[36px] flex-shrink-0 items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="group" aria-label="Bant sayısı">
            {BAND_COUNTS.map((count) => {
              const active = settings.bandCount === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => handleSelectBandCount(count)}
                  aria-pressed={active}
                  className={`glass-3d-btn flex h-[31px] min-w-[36px] items-center justify-center rounded-full px-2.5 text-[11.5px] font-extrabold leading-none tabular-nums ${
                    active ? 'glass-3d-btn-active' : ''
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1" role="tablist" aria-label="Profil türü">
            <button
              type="button"
              role="tab"
              aria-selected={settings.activeTab === 'presets'}
              onClick={() => handleSelectTab('presets')}
              className={`glass-3d-btn flex h-[31px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[11.5px] font-extrabold leading-none ${
                settings.activeTab === 'presets' ? 'glass-3d-btn-active' : ''
              }`}
            >
              Hazır
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={settings.activeTab === 'custom'}
              onClick={() => handleSelectTab('custom')}
              className={`glass-3d-btn flex h-[31px] items-center justify-center whitespace-nowrap rounded-full px-3 text-[11.5px] font-extrabold leading-none ${
                settings.activeTab === 'custom' ? 'glass-3d-btn-active' : ''
              }`}
            >
              {customPresets.length > 0 ? `Özel (${customPresets.length})` : 'Özel'}
            </button>
          </div>
        </div>

        {/* ROW 3: Single-line Horizontal Scrollable Preset Strip (~40px) */}
        <div className="sp-no-scrollbar mb-2 flex h-[38px] flex-shrink-0 flex-nowrap items-center gap-2 overflow-x-auto pr-4">
          {settings.activeTab === 'presets' ? (
            <>
              {settings.isDirty && (
                <button
                  type="button"
                  onClick={openSaveModal}
                  className="glass-3d-btn glass-3d-btn-active flex h-[32px] flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[11.5px] font-extrabold leading-none"
                >
                  <span aria-hidden="true">💾</span>
                  <span>Kaydet</span>
                </button>
              )}
              {EQ_PRESET_LIST.map((preset) => {
                const isSelected = settings.activePresetId === preset.id;
                const modified = isSelected && settings.isDirty;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyBuiltInPreset(preset.id)}
                    aria-pressed={isSelected}
                    className={`glass-3d-btn flex h-[32px] flex-shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[11.5px] font-bold leading-none ${
                      isSelected ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    {preset.label}
                    {modified ? ' *' : ''}
                  </button>
                );
              })}
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={openSaveModal}
                className="glass-3d-btn glass-3d-btn-active flex h-[32px] flex-shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[11.5px] font-extrabold leading-none"
              >
                <span aria-hidden="true">💾</span>
                <span>Kaydet</span>
              </button>

              {customPresets.length === 0 ? (
                <span
                  className="flex-shrink-0 whitespace-nowrap pl-1 text-[11.5px] font-semibold"
                  style={{ color: 'var(--sp-text-muted)' }}
                >
                  Kendi ayarını kaydet
                </span>
              ) : (
                customPresets.map((preset) => {
                  const isSelected = settings.activePresetId === `custom:${preset.id}`;
                  return (
                    <div
                      key={preset.id}
                      className={`glass-3d-btn flex h-[32px] flex-shrink-0 items-center rounded-full pl-3 pr-1 ${
                        isSelected ? 'glass-3d-btn-active' : ''
                      }`}
                      onPointerDown={() => startPresetLongPress(preset)}
                      onPointerUp={cancelPresetLongPress}
                      onPointerCancel={cancelPresetLongPress}
                      onPointerLeave={cancelPresetLongPress}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setMenuPreset(preset);
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => handleApplyCustomPreset(preset)}
                        className="flex h-full items-center gap-1 whitespace-nowrap pr-1 text-[11.5px] font-bold leading-none"
                      >
                        <span>{preset.name}</span>
                        <span className="opacity-70 text-[10px]">({preset.bandCount})</span>
                        {isSelected && settings.isDirty ? ' *' : ''}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuPreset(preset);
                        }}
                        aria-label={`${preset.name} seçenekleri`}
                        className="flex h-6 w-6 items-center justify-center rounded-full opacity-85 hover:opacity-100"
                      >
                        <MoreVertical size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </>
          )}
        </div>

        {/* MIDDLE AREA: Main Vertical Slider Stage (~68-72% height) */}
        <div
          className={`sp-inset-surface relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl transition-opacity duration-200 ${
            settings.enabled ? 'opacity-100' : 'pointer-events-none opacity-[0.42]'
          }`}
        >
          {/* Horizontal scroll wrapper for 20/30 bands; full-width fit for 10 bands */}
          <div
            className={`sp-no-scrollbar flex h-full w-full flex-1 ${
              isScrollableBands ? 'overflow-x-auto overflow-y-hidden' : 'overflow-hidden'
            }`}
            style={{ touchAction: isScrollableBands ? 'pan-x' : 'none' }}
          >
            <div
              ref={tenBandStageRef}
              onPointerDown={handleStagePointerDown}
              onPointerMove={handleStagePointerMove}
              onPointerUp={handleStagePointerEnd}
              onPointerCancel={handleStagePointerEnd}
              className="relative flex h-full flex-col px-2 py-2.5"
              style={{
                width: isScrollableBands ? `${settings.bandCount * 38}px` : '100%',
                minWidth: '100%',
              }}
            >
              {/* Live dB Value Row (directly above sliders, crisp high contrast) */}
              <div className="mb-1.5 flex h-[18px] flex-shrink-0 items-center">
                {specs.map((spec, i) => {
                  const val = settings.gains[i] ?? 0;
                  return (
                    <span
                      key={`v_${spec.freq}`}
                      className="flex-1 text-center text-[10.5px] font-extrabold leading-none tabular-nums"
                      style={{
                        color: val === 0 ? 'var(--sp-text-muted)' : 'var(--sp-text)',
                      }}
                    >
                      {formatDbShort(val)}
                    </span>
                  );
                })}
              </div>

              {/* Slider Tracks + Dashed 0 dB Line + Smooth SVG Curve */}
              <div className="relative flex min-h-0 flex-1 items-stretch">
                {/* Dashed 0 dB reference line + end labels */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-1/2 z-0 -translate-y-1/2 border-t border-dashed opacity-45"
                  style={{ borderColor: 'var(--sp-text-muted)' }}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0.5 top-1/2 z-0 -translate-y-[14px] text-[9px] font-bold opacity-60"
                  style={{ color: 'var(--sp-text-muted)' }}
                >
                  0 dB
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0.5 top-1/2 z-0 -translate-y-[14px] text-[9px] font-bold opacity-60"
                  style={{ color: 'var(--sp-text-muted)' }}
                >
                  0 dB
                </span>

                {/* Smooth translucent --sp-active frequency curve connecting all knob centers */}
                <svg
                  viewBox="0 0 1000 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  <path
                    d={curvePath}
                    fill="none"
                    stroke="var(--sp-active)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeOpacity="0.62"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                {/* Vertical Band Columns */}
                {specs.map((spec, i) => {
                  const val = settings.gains[i] ?? 0;
                  const pct = gainToPercent(val); // 0 = +12 dB (top), 50 = 0 dB, 100 = -12 dB (bottom)
                  const fillTop = Math.min(50, pct);
                  const fillHeight = Math.abs(pct - 50);

                  return (
                    <div
                      key={spec.freq}
                      role="slider"
                      tabIndex={settings.enabled ? 0 : -1}
                      aria-label={`${spec.label} Hz kazanç`}
                      aria-valuemin={DB_MIN}
                      aria-valuemax={DB_MAX}
                      aria-valuenow={val}
                      onKeyDown={(e) => {
                        if (!settings.enabled) return;
                        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                          e.preventDefault();
                          updateSingleGain(i, val + 1);
                        } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                          e.preventDefault();
                          updateSingleGain(i, val - 1);
                        }
                      }}
                      onPointerDown={(e) => handleBandPointerDown(i, e)}
                      onPointerMove={(e) => handleBandPointerMove(i, e)}
                      onPointerUp={(e) => handleBandPointerEnd(i, e)}
                      onPointerCancel={(e) => handleBandPointerEnd(i, e)}
                      className="relative z-[2] flex flex-1 select-none flex-col items-center justify-center outline-none"
                      style={{
                        minWidth: isScrollableBands ? '36px' : undefined,
                        touchAction: isScrollableBands ? 'pan-x' : 'none',
                      }}
                    >
                      <div
                        ref={(el) => {
                          sliderTrackRefs.current[i] = el;
                        }}
                        className="relative h-full w-full"
                      >
                        {/* Recessed thin rail */}
                        <div
                          className="pointer-events-none absolute inset-y-0 left-1/2 w-[4px] -translate-x-1/2 rounded-full"
                          style={{ backgroundColor: 'var(--sp-track-bg)' }}
                        />

                        {/* Active --sp-active fill from 0 dB center line to knob */}
                        {fillHeight > 0.5 && (
                          <div
                            className="pointer-events-none absolute left-1/2 w-[4.5px] -translate-x-1/2 rounded-full"
                            style={{
                              top: `${fillTop}%`,
                              height: `${fillHeight}%`,
                              backgroundColor: 'var(--sp-active)',
                              boxShadow: '0 0 8px var(--sp-active-glow)',
                            }}
                          />
                        )}

                        {/* Theme-matched compact thumb knob */}
                        <div
                          className="glass-3d-btn glass-3d-btn-active pointer-events-none absolute left-1/2 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                          style={{ top: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Frequency Label Row */}
              <div className="mt-1.5 flex h-[16px] flex-shrink-0 items-center">
                {specs.map((spec) => (
                  <span
                    key={`l_${spec.freq}`}
                    className="flex-1 truncate text-center text-[9.5px] font-bold leading-none tabular-nums"
                    style={{ color: 'var(--sp-text-muted)' }}
                  >
                    {spec.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ROW: Slim info line + Ek Ses ▲ drawer toggle (~32px) */}
        <div className="relative mt-1.5 flex h-[30px] flex-shrink-0 items-center justify-between gap-2 px-0.5">
          <button
            type="button"
            onClick={() => setExtraOpen((v) => !v)}
            aria-expanded={extraOpen}
            className={`glass-3d-btn flex h-[28px] flex-shrink-0 items-center gap-1 rounded-full px-2.5 text-[10.5px] font-bold leading-none ${
              extraOpen ? 'glass-3d-btn-active' : ''
            }`}
          >
            <span>Ek Ses</span>
            {extraOpen ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
          </button>

          <p
            className="truncate text-right text-[10.5px] font-semibold"
            style={{ color: 'var(--sp-text-muted)' }}
          >
            {settings.enabled
              ? '±12 dB · 20/30 bantta yana kaydır'
              : 'Kapalı — ayarlar korumada'}
          </p>

          {/* Compact Pop-up Extra Audio Drawer (never shrinks sliders!) */}
          {extraOpen && (
            <div
              className="glass-3d-card absolute bottom-[36px] left-0 z-30 w-full max-w-[300px] rounded-2xl p-3 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-2 flex items-center justify-between">
                <span
                  className="text-xs font-extrabold"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  Ek Ses Ayarları
                </span>
                <button
                  type="button"
                  onClick={() => setExtraOpen(false)}
                  className="glass-3d-btn flex h-6 w-6 items-center justify-center rounded-lg"
                  aria-label="Kapat"
                >
                  <X size={13} />
                </button>
              </div>

              <div className="mb-2.5">
                <div className="mb-1 flex justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--sp-surface-text)' }}>Ön Kazanç (Preamp)</span>
                  <span className="tabular-nums" style={{ color: 'var(--sp-active)' }}>
                    {formatDbShort(settings.preampDb)} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={settings.preampDb}
                  onChange={(e) =>
                    commit({ ...settings, preampDb: Number(e.target.value), isDirty: true })
                  }
                  className="progress-range w-full"
                  style={
                    {
                      '--range-pct': `${((settings.preampDb + 6) / 12) * 100}%`,
                    } as React.CSSProperties
                  }
                  aria-label="Ön Kazanç"
                />
              </div>

              <div>
                <div className="mb-1 flex justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--sp-surface-text)' }}>Bas Güçlendirme</span>
                  <span className="tabular-nums" style={{ color: 'var(--sp-active)' }}>
                    +{settings.bassBoostDb} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={8}
                  step={0.5}
                  value={settings.bassBoostDb}
                  onChange={(e) =>
                    commit({ ...settings, bassBoostDb: Number(e.target.value), isDirty: true })
                  }
                  className="progress-range w-full"
                  style={
                    {
                      '--range-pct': `${(settings.bassBoostDb / 8) * 100}%`,
                    } as React.CSSProperties
                  }
                  aria-label="Bas Güçlendirme"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Preset Action Menu (Overwrite / Rename / Delete) */}
      {menuPreset && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/68 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`${menuPreset.name} işlemleri`}
          onClick={() => setMenuPreset(null)}
        >
          <div
            className="glass-3d-card w-full max-w-xs rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-sm font-extrabold"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  {menuPreset.name}
                </p>
                <p className="text-[11px]" style={{ color: 'var(--sp-surface-muted)' }}>
                  {menuPreset.bandCount} Bant Özel Profil
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuPreset(null)}
                className="glass-3d-btn flex h-8 w-8 items-center justify-center rounded-xl"
                aria-label="Kapat"
              >
                <X size={15} />
              </button>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => void handleOverwriteCustomPreset(menuPreset)}
                className="glass-3d-btn flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3.5 text-left text-xs font-bold"
              >
                <Save size={15} />
                <span>Üzerine Yaz (Güncelle)</span>
              </button>
              <button
                type="button"
                onClick={() => openRenameModal(menuPreset)}
                className="glass-3d-btn flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3.5 text-left text-xs font-bold"
              >
                <Pencil size={15} />
                <span>Adını Değiştir</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteCustomPreset(menuPreset)}
                className="glass-3d-btn flex min-h-[42px] w-full items-center gap-2.5 rounded-2xl px-3.5 text-left text-xs font-bold"
              >
                <Trash2 size={15} />
                <span>Sil</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Save / Rename Custom Preset Modal */}
      {nameModal && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/72 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={nameModal.mode === 'save' ? 'Profili Kaydet' : 'Adını Değiştir'}
          onClick={() => setNameModal(null)}
        >
          <div
            className="glass-3d-card w-full max-w-xs rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3
              className="mb-2.5 text-sm font-extrabold"
              style={{ color: 'var(--sp-surface-text)' }}
            >
              {nameModal.mode === 'save' ? 'Ses Profilini Kaydet' : 'Profil Adını Değiştir'}
            </h3>
            <input
              type="text"
              autoFocus
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSubmitNameModal()}
              placeholder="Örn: Kulaklık, Araba, Gece"
              className="glass-3d-inset mb-3 w-full rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
              style={{ color: '#f4f8ff' }}
              maxLength={32}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setNameModal(null)}
                className="glass-3d-btn flex min-h-[40px] flex-1 items-center justify-center rounded-2xl text-xs font-bold"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={() => void handleSubmitNameModal()}
                className="glass-3d-btn glass-3d-btn-active flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold"
              >
                <span aria-hidden="true">💾</span>
                <span>Kaydet</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
