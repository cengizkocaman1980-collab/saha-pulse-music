export type EqBandCount = 10 | 20 | 30;
export type EqTabMode = 'presets' | 'custom';
export type EqThemeId =
  | 'studio'
  | 'amp'
  | 'spectrum'
  | 'fader'
  | 'quicklist'
  | 'prolimiter'
  | 'orchestra';
export type EqMaxBoostDb = 'auto' | 6 | 12 | 15;

export type OrchestraInstrumentId =
  | 'davul'
  | 'trampet'
  | 'zil'
  | 'basgitar'
  | 'piyano'
  | 'flut'
  | 'gitar'
  | 'vokal'
  | 'keman';

export type OrchestraLevels = Record<OrchestraInstrumentId, number>;

export interface OrchestraInstrumentSpec {
  id: OrchestraInstrumentId;
  label: string;
  row: 'back' | 'mid' | 'front';
  bands: Array<{ minHz: number; maxHz: number; weight: number }>;
  meterRange: [number, number]; // normalized frequency bin fraction [0..1]
}

export const ORCHESTRA_INSTRUMENTS: OrchestraInstrumentSpec[] = [
  // Back row (Ritim & Parlaklık)
  {
    id: 'davul',
    label: 'Davul',
    row: 'back',
    bands: [{ minHz: 30, maxHz: 110, weight: 1 }],
    meterRange: [0.0, 0.08],
  },
  {
    id: 'trampet',
    label: 'Trampet',
    row: 'back',
    bands: [
      { minHz: 150, maxHz: 240, weight: 0.75 },
      { minHz: 2200, maxHz: 4200, weight: 0.7 },
    ],
    meterRange: [0.08, 0.25],
  },
  {
    id: 'zil',
    label: 'Zil',
    row: 'back',
    bands: [{ minHz: 7000, maxHz: 20000, weight: 1 }],
    meterRange: [0.58, 0.96],
  },
  // Middle row (Gövde & Armoni)
  {
    id: 'basgitar',
    label: 'Bas Gitar',
    row: 'mid',
    bands: [{ minHz: 55, maxHz: 220, weight: 1 }],
    meterRange: [0.03, 0.14],
  },
  {
    id: 'piyano',
    label: 'Piyano',
    row: 'mid',
    bands: [{ minHz: 230, maxHz: 2200, weight: 0.9 }],
    meterRange: [0.14, 0.36],
  },
  {
    id: 'flut',
    label: 'Flüt',
    row: 'mid',
    bands: [{ minHz: 1400, maxHz: 5500, weight: 0.9 }],
    meterRange: [0.34, 0.56],
  },
  // Front row (Solo & Melodi)
  {
    id: 'gitar',
    label: 'Gitar',
    row: 'front',
    bands: [{ minHz: 480, maxHz: 3200, weight: 0.9 }],
    meterRange: [0.18, 0.42],
  },
  {
    id: 'vokal',
    label: 'Vokal',
    row: 'front',
    bands: [{ minHz: 950, maxHz: 4200, weight: 1 }],
    meterRange: [0.24, 0.48],
  },
  {
    id: 'keman',
    label: 'Keman',
    row: 'front',
    bands: [{ minHz: 1900, maxHz: 6800, weight: 0.95 }],
    meterRange: [0.38, 0.68],
  },
];

export function createDefaultOrchestraLevels(): OrchestraLevels {
  return {
    davul: 0,
    trampet: 0,
    zil: 0,
    basgitar: 0,
    piyano: 0,
    flut: 0,
    gitar: 0,
    vokal: 0,
    keman: 0,
  };
}

export interface EqBandSpec {
  freq: number;
  label: string;
}

export const EQ_BAND_SPECS: Record<EqBandCount, EqBandSpec[]> = {
  10: [
    { freq: 31, label: '31' },
    { freq: 62, label: '62' },
    { freq: 125, label: '125' },
    { freq: 250, label: '250' },
    { freq: 500, label: '500' },
    { freq: 1000, label: '1K' },
    { freq: 2000, label: '2K' },
    { freq: 4000, label: '4K' },
    { freq: 8000, label: '8K' },
    { freq: 16000, label: '16K' },
  ],
  20: [
    { freq: 31, label: '31' },
    { freq: 45, label: '45' },
    { freq: 62, label: '62' },
    { freq: 90, label: '90' },
    { freq: 125, label: '125' },
    { freq: 180, label: '180' },
    { freq: 250, label: '250' },
    { freq: 355, label: '355' },
    { freq: 500, label: '500' },
    { freq: 710, label: '710' },
    { freq: 1000, label: '1K' },
    { freq: 1400, label: '1.4K' },
    { freq: 2000, label: '2K' },
    { freq: 2800, label: '2.8K' },
    { freq: 4000, label: '4K' },
    { freq: 5600, label: '5.6K' },
    { freq: 8000, label: '8K' },
    { freq: 11300, label: '11.3K' },
    { freq: 16000, label: '16K' },
    { freq: 20000, label: '20K' },
  ],
  30: [
    { freq: 25, label: '25' },
    { freq: 31.5, label: '31.5' },
    { freq: 40, label: '40' },
    { freq: 50, label: '50' },
    { freq: 63, label: '63' },
    { freq: 80, label: '80' },
    { freq: 100, label: '100' },
    { freq: 125, label: '125' },
    { freq: 160, label: '160' },
    { freq: 200, label: '200' },
    { freq: 250, label: '250' },
    { freq: 315, label: '315' },
    { freq: 400, label: '400' },
    { freq: 500, label: '500' },
    { freq: 630, label: '630' },
    { freq: 800, label: '800' },
    { freq: 1000, label: '1K' },
    { freq: 1250, label: '1.25K' },
    { freq: 1600, label: '1.6K' },
    { freq: 2000, label: '2K' },
    { freq: 2500, label: '2.5K' },
    { freq: 3150, label: '3.15K' },
    { freq: 4000, label: '4K' },
    { freq: 5000, label: '5K' },
    { freq: 6300, label: '6.3K' },
    { freq: 8000, label: '8K' },
    { freq: 10000, label: '10K' },
    { freq: 12500, label: '12.5K' },
    { freq: 16000, label: '16K' },
    { freq: 20000, label: '20K' },
  ],
};

export interface EqPresetDef {
  id: string;
  label: string;
  gains10: number[];
}

export const EQ_PRESET_LIST: EqPresetDef[] = [
  { id: 'duz', label: 'Düz', gains10: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'bas', label: 'Bas', gains10: [6, 5, 4, 2, 0, 0, 0, 0, 0, 0] },
  { id: 'vokal', label: 'Vokal', gains10: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1] },
  { id: 'rock', label: 'Rock', gains10: [4, 3, 1, -1, -2, 0, 2, 3, 4, 4] },
  { id: 'pop', label: 'Pop', gains10: [2, 3, 2, 0, -1, 0, 2, 3, 2, 1] },
  { id: 'jazz', label: 'Jazz', gains10: [3, 2, 1, 2, -1, -1, 0, 2, 3, 3] },
  { id: 'klasik', label: 'Klasik', gains10: [3, 2, 0, 0, 0, 0, -1, 1, 2, 3] },
  { id: 'elektronik', label: 'Elektronik', gains10: [5, 4, 2, 0, -2, 0, 1, 3, 4, 5] },
];

export interface EqThemeDef {
  id: EqThemeId;
  name: string;
  description: string;
}

export const EQ_THEME_LIST: EqThemeDef[] = [
  {
    id: 'studio',
    name: 'Saha Stüdyo',
    description: '3D cam sürgüler + 3 pot + hızlı % tuşları + Limiter',
  },
  {
    id: 'amp',
    name: 'Amfi Efektleri',
    description: 'Sürgüler | Amfi çift yüzlü, büyük potlar + Sol/Sağ LED metre',
  },
  {
    id: 'spectrum',
    name: 'Canlı Spektrum',
    description: 'Gerçek zamanlı frekans spektrumu üstü tam ekran sürgüler',
  },
  {
    id: 'fader',
    name: 'Dikey Güç Kızak',
    description: 'Dev 3D dikey güç kızağı, parçalı LED bar ve hızlı % sütunu',
  },
  {
    id: 'quicklist',
    name: 'Hızlı Liste & LED',
    description: 'Açılır profil listesi, LED sürgüler, dikey VU metre ve Süper Bas',
  },
  {
    id: 'prolimiter',
    name: 'Pro Limiter & Dalga',
    description: 'Çift Limiter / Kompresör modülü ve canlı ÖNCE | SONRA dalga',
  },
  {
    id: 'orchestra',
    name: 'Orkestra Sahnesi',
    description: '9 etkileşimli enstrüman, sahne spotu ve canlı akustik kontrolü',
  },
];

export interface CustomEqPreset {
  id: string;
  name: string;
  bandCount: EqBandCount;
  gains: number[];
  bassBoost: number;
  virtualizer: number;
  volumePercent: number;
  reverb: number;
  surround3d: boolean;
  trebleBoost: number;
  balance: number;
  crossfadeSec: number;
  limiter: boolean;
  superBass?: boolean;
  compressorEnabled?: boolean;
  compressorThreshold?: number;
  limiterThreshold?: number;
  orchestraLevels?: OrchestraLevels;
  createdAt: number;
  updatedAt: number;
}

export interface EqSettings {
  enabled: boolean;
  bandCount: EqBandCount;
  activeTab: EqTabMode;
  activePresetId: string;
  isDirty: boolean;
  gains: number[];
  bassBoost: number;        // 0..100 -> 0..+12 dB
  virtualizer: number;      // 0..100
  volumePercent: number;    // 0..maxBoostPercent
  reverb: number;           // 0..100 (Kuru -> Oda -> Salon -> Konser)
  surround3d: boolean;
  trebleBoost: number;      // 0..100 -> 0..+8 dB
  balance: number;          // -100..+100 (-1..+1 pan)
  crossfadeSec: number;     // 0..10
  limiter: boolean;
  limiterThreshold: number; // -24..0 dB
  compressorEnabled: boolean;
  compressorThreshold: number; // -24..0 dB
  superBass: boolean;       // +6 dB sub-bass + auto limiter protection
  orchestraLevels: OrchestraLevels;
  maxBoostDb: EqMaxBoostDb;
  autoEnableOnStart: boolean;
}

export interface EqBackupPayload {
  app: 'saha-music';
  version: 2;
  exportedAt: number;
  theme: EqThemeId;
  settings: EqSettings;
  presets: CustomEqPreset[];
}

export const EQ_SETTINGS_KEY = 'sp_music_eq_settings';
export const EQ_CUSTOM_PRESETS_KEY = 'sp_music_eq_presets';
export const EQ_THEME_KEY = 'sp_music_eq_theme';
const RAMP_TC = 0.025; // 25ms click-free transition

let sharedAudioCtx: AudioContext | null = null;
const sourceNodeCache = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function clampDb(value: number, min = -12, max = 12): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(min, Math.min(max, Math.round(value * 2) / 2));
}

export function getMaxVolumePercent(maxBoostDb: EqMaxBoostDb): number {
  switch (maxBoostDb) {
    case 6:
      return 200;
    case 12:
      return 400;
    case 15:
      return 560;
    default:
      return 180;
  }
}

export function getReverbStageLabel(reverb: number): string {
  if (reverb < 10) return 'Kuru';
  if (reverb < 40) return 'Oda';
  if (reverb < 75) return 'Salon';
  return 'Konser';
}

export function volumePercentToDb(pct: number): string {
  if (pct <= 0) return '−∞ dB';
  const db = 20 * Math.log10(pct / 100);
  const rounded = Math.round(db * 10) / 10;
  if (rounded > 0) return `+${rounded.toFixed(rounded % 1 === 0 ? 0 : 1)} dB`;
  return `${rounded.toFixed(rounded % 1 === 0 ? 0 : 1)} dB`;
}

/**
 * Computes effective EQ band gains from the 9 interactive Orchestra Stage instrument levels,
 * clamped safely inside [-12, +12] dB.
 */
export function computeOrchestraBandGains(
  levels: OrchestraLevels,
  bandCount: EqBandCount
): number[] {
  const specs = EQ_BAND_SPECS[bandCount];
  return specs.map((spec) => {
    let acc = 0;
    for (const inst of ORCHESTRA_INSTRUMENTS) {
      const lv = levels[inst.id] ?? 0;
      if (lv === 0) continue;
      let hitWeight = 0;
      for (const range of inst.bands) {
        if (spec.freq >= range.minHz && spec.freq <= range.maxHz) {
          hitWeight = Math.max(hitWeight, range.weight);
        } else {
          // Soft skirt roll-off for musical smoothness
          const logFreq = Math.log10(spec.freq);
          const logMin = Math.log10(range.minHz);
          const logMax = Math.log10(range.maxHz);
          const dist = Math.min(Math.abs(logFreq - logMin), Math.abs(logFreq - logMax));
          if (dist < 0.22) {
            hitWeight = Math.max(hitWeight, range.weight * (1 - dist / 0.22) * 0.45);
          }
        }
      }
      acc += lv * hitWeight;
    }
    return clampDb(acc, -12, 12);
  });
}

function normalizeOrchestraLevels(raw?: Partial<OrchestraLevels>): OrchestraLevels {
  const def = createDefaultOrchestraLevels();
  if (!raw || typeof raw !== 'object') return def;
  for (const inst of ORCHESTRA_INSTRUMENTS) {
    const val = raw[inst.id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      def[inst.id] = clampDb(val, -6, 10);
    }
  }
  return def;
}

function getQForBandCount(bandCount: EqBandCount): number {
  if (bandCount === 30) return 4.3;
  if (bandCount === 20) return 2.8;
  return 1.41;
}

function getSharedAudioContext(): AudioContext | null {
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    sharedAudioCtx = new AC({ latencyHint: 'playback' });
    return sharedAudioCtx;
  } catch {
    try {
      sharedAudioCtx = new AC();
      return sharedAudioCtx;
    } catch {
      return null;
    }
  }
}

function createReverbImpulse(ctx: AudioContext, durationSec = 1.65, decay = 2.6): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let prev = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      prev = prev * 0.58 + white * 0.42;
      data[i] = prev * env * (i < 160 ? i / 160 : 1);
    }
  }
  return buffer;
}

export function interpolateGains(
  sourceGains: number[],
  sourceCount: number,
  targetCount: EqBandCount
): number[] {
  if (sourceGains.length === targetCount) {
    return sourceGains.map((g) => clampDb(g));
  }
  const srcSpecs =
    sourceCount === 10 || sourceCount === 20 || sourceCount === 30
      ? EQ_BAND_SPECS[sourceCount]
      : null;
  const dstSpecs = EQ_BAND_SPECS[targetCount];

  if (!srcSpecs || sourceGains.length !== srcSpecs.length) {
    const lastSrc = Math.max(1, sourceGains.length - 1);
    return dstSpecs.map((_, idx) => {
      const pos = (idx / Math.max(1, targetCount - 1)) * lastSrc;
      const lo = Math.floor(pos);
      const hi = Math.min(sourceGains.length - 1, lo + 1);
      const frac = pos - lo;
      const val = (sourceGains[lo] ?? 0) * (1 - frac) + (sourceGains[hi] ?? 0) * frac;
      return clampDb(val);
    });
  }

  const srcLogs = srcSpecs.map((s) => Math.log10(s.freq));
  return dstSpecs.map((d) => {
    const targetLog = Math.log10(d.freq);
    if (targetLog <= srcLogs[0]) return clampDb(sourceGains[0] ?? 0);
    const lastIdx = srcLogs.length - 1;
    if (targetLog >= srcLogs[lastIdx]) return clampDb(sourceGains[lastIdx] ?? 0);
    for (let i = 0; i < lastIdx; i++) {
      if (targetLog >= srcLogs[i] && targetLog <= srcLogs[i + 1]) {
        const span = srcLogs[i + 1] - srcLogs[i] || 1;
        const frac = (targetLog - srcLogs[i]) / span;
        return clampDb(sourceGains[i] * (1 - frac) + sourceGains[i + 1] * frac);
      }
    }
    return 0;
  });
}

export function getPresetGains(presetId: string, bandCount: EqBandCount): number[] {
  const def = EQ_PRESET_LIST.find((p) => p.id === presetId) ?? EQ_PRESET_LIST[0];
  return interpolateGains(def.gains10, 10, bandCount);
}

export function createDefaultEqSettings(): EqSettings {
  return {
    enabled: false,
    bandCount: 10,
    activeTab: 'presets',
    activePresetId: 'duz',
    isDirty: false,
    gains: [...EQ_PRESET_LIST[0].gains10],
    bassBoost: 0,
    virtualizer: 0,
    volumePercent: 100,
    reverb: 0,
    surround3d: false,
    trebleBoost: 0,
    balance: 0,
    crossfadeSec: 0,
    limiter: true,
    limiterThreshold: -1.5,
    compressorEnabled: false,
    compressorThreshold: -12,
    superBass: false,
    orchestraLevels: createDefaultOrchestraLevels(),
    maxBoostDb: 'auto',
    autoEnableOnStart: false,
  };
}

function normalizeMaxBoostDb(value: unknown): EqMaxBoostDb {
  if (value === 6 || value === 12 || value === 15) return value;
  return 'auto';
}

function normalizeThemeId(value: unknown): EqThemeId {
  switch (value) {
    case 'amp':
    case 'spectrum':
    case 'fader':
    case 'quicklist':
    case 'prolimiter':
    case 'orchestra':
    case 'studio':
      return value;
    default:
      return 'studio';
  }
}

export function normalizeEqSettings(raw: Partial<EqSettings> & { bassBoostDb?: number }): EqSettings {
  const bandCount: EqBandCount =
    raw.bandCount === 20 || raw.bandCount === 30 ? raw.bandCount : 10;
  const activeTab: EqTabMode = raw.activeTab === 'custom' ? 'custom' : 'presets';
  const activePresetId =
    typeof raw.activePresetId === 'string' && raw.activePresetId
      ? raw.activePresetId
      : 'duz';
  const gains =
    Array.isArray(raw.gains) && raw.gains.length > 0
      ? interpolateGains(
          raw.gains.map((g) => Number(g) || 0),
          raw.gains.length,
          bandCount
        )
      : getPresetGains(activePresetId, bandCount);
  const maxBoostDb = normalizeMaxBoostDb(raw.maxBoostDb);
  const maxPct = getMaxVolumePercent(maxBoostDb);

  const legacyBass =
    typeof raw.bassBoost !== 'number' && typeof raw.bassBoostDb === 'number'
      ? Math.round((raw.bassBoostDb / 12) * 100)
      : 0;

  return {
    enabled: Boolean(raw.enabled),
    bandCount,
    activeTab,
    activePresetId,
    isDirty: Boolean(raw.isDirty),
    gains,
    bassBoost: Math.round(clamp(Number(raw.bassBoost ?? legacyBass), 0, 100)),
    virtualizer: Math.round(clamp(Number(raw.virtualizer ?? 0), 0, 100)),
    volumePercent: Math.round(
      clamp(
        typeof raw.volumePercent === 'number' && Number.isFinite(raw.volumePercent)
          ? raw.volumePercent
          : 100,
        0,
        maxPct
      )
    ),
    reverb: Math.round(clamp(Number(raw.reverb ?? 0), 0, 100)),
    surround3d: Boolean(raw.surround3d),
    trebleBoost: Math.round(clamp(Number(raw.trebleBoost ?? 0), 0, 100)),
    balance: Math.round(clamp(Number(raw.balance ?? 0), -100, 100)),
    crossfadeSec: Math.round(clamp(Number(raw.crossfadeSec ?? 0), 0, 10)),
    limiter: raw.limiter === undefined ? true : Boolean(raw.limiter),
    limiterThreshold: clampDb(Number(raw.limiterThreshold ?? -1.5), -24, 0),
    compressorEnabled: Boolean(raw.compressorEnabled),
    compressorThreshold: clampDb(Number(raw.compressorThreshold ?? -12), -24, 0),
    superBass: Boolean(raw.superBass),
    orchestraLevels: normalizeOrchestraLevels(raw.orchestraLevels),
    maxBoostDb,
    autoEnableOnStart: Boolean(raw.autoEnableOnStart),
  };
}

export function loadEqSettings(): EqSettings {
  try {
    const raw = localStorage.getItem(EQ_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EqSettings> & { bassBoostDb?: number };
      const normalized = normalizeEqSettings(parsed);
      if (normalized.autoEnableOnStart && !normalized.enabled) {
        return { ...normalized, enabled: true };
      }
      return normalized;
    }
  } catch {
    // ignore corrupt storage
  }
  return createDefaultEqSettings();
}

export function saveEqSettings(settings: EqSettings): void {
  try {
    localStorage.setItem(EQ_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function loadEqTheme(): EqThemeId {
  try {
    return normalizeThemeId(localStorage.getItem(EQ_THEME_KEY));
  } catch {
    return 'studio';
  }
}

export function saveEqTheme(theme: EqThemeId): void {
  try {
    localStorage.setItem(EQ_THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadCustomEqPresets(): CustomEqPreset[] {
  try {
    const raw = localStorage.getItem(EQ_CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is Partial<CustomEqPreset> & { id: string; name: string; gains: number[] } =>
          item &&
          typeof item.id === 'string' &&
          typeof item.name === 'string' &&
          Array.isArray(item.gains)
      )
      .map((item) => {
        const bandCount: EqBandCount =
          item.bandCount === 20 || item.bandCount === 30 ? item.bandCount : 10;
        return {
          id: item.id,
          name: item.name.trim(),
          bandCount,
          gains: interpolateGains(
            item.gains.map((g) => Number(g) || 0),
            item.gains.length,
            bandCount
          ),
          bassBoost: Math.round(clamp(Number(item.bassBoost ?? 0), 0, 100)),
          virtualizer: Math.round(clamp(Number(item.virtualizer ?? 0), 0, 100)),
          volumePercent: Math.round(clamp(Number(item.volumePercent ?? 100), 0, 560)),
          reverb: Math.round(clamp(Number(item.reverb ?? 0), 0, 100)),
          surround3d: Boolean(item.surround3d),
          trebleBoost: Math.round(clamp(Number(item.trebleBoost ?? 0), 0, 100)),
          balance: Math.round(clamp(Number(item.balance ?? 0), -100, 100)),
          crossfadeSec: Math.round(clamp(Number(item.crossfadeSec ?? 0), 0, 10)),
          limiter: item.limiter === undefined ? true : Boolean(item.limiter),
          superBass: Boolean(item.superBass),
          compressorEnabled: Boolean(item.compressorEnabled),
          compressorThreshold: clampDb(Number(item.compressorThreshold ?? -12), -24, 0),
          limiterThreshold: clampDb(Number(item.limiterThreshold ?? -1.5), -24, 0),
          orchestraLevels: item.orchestraLevels
            ? normalizeOrchestraLevels(item.orchestraLevels)
            : undefined,
          createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
        };
      });
  } catch {
    return [];
  }
}

export function saveCustomEqPresets(list: CustomEqPreset[]): void {
  try {
    localStorage.setItem(EQ_CUSTOM_PRESETS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

export function createEqBackupJson(): string {
  const payload: EqBackupPayload = {
    app: 'saha-music',
    version: 2,
    exportedAt: Date.now(),
    theme: loadEqTheme(),
    settings: loadEqSettings(),
    presets: loadCustomEqPresets(),
  };
  return JSON.stringify(payload, null, 2);
}

export function parseEqBackupJson(rawText: string): {
  theme: EqThemeId;
  settings: EqSettings;
  presets: CustomEqPreset[];
} {
  const parsed = JSON.parse(rawText) as Partial<EqBackupPayload>;
  if (!parsed || typeof parsed !== 'object' || !parsed.settings) {
    throw new Error('Geçersiz yedek dosyası.');
  }
  const theme = normalizeThemeId(parsed.theme);
  const settings = normalizeEqSettings(parsed.settings);
  const presets = Array.isArray(parsed.presets)
    ? parsed.presets
        .filter(
          (item): item is CustomEqPreset =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.name === 'string' &&
            Array.isArray(item.gains)
        )
        .map((item) => {
          const bandCount: EqBandCount =
            item.bandCount === 20 || item.bandCount === 30 ? item.bandCount : 10;
          return {
            id: item.id,
            name: item.name.trim(),
            bandCount,
            gains: interpolateGains(
              item.gains.map((g) => Number(g) || 0),
              item.gains.length,
              bandCount
            ),
            bassBoost: Math.round(clamp(Number(item.bassBoost ?? 0), 0, 100)),
            virtualizer: Math.round(clamp(Number(item.virtualizer ?? 0), 0, 100)),
            volumePercent: Math.round(clamp(Number(item.volumePercent ?? 100), 0, 560)),
            reverb: Math.round(clamp(Number(item.reverb ?? 0), 0, 100)),
            surround3d: Boolean(item.surround3d),
            trebleBoost: Math.round(clamp(Number(item.trebleBoost ?? 0), 0, 100)),
            balance: Math.round(clamp(Number(item.balance ?? 0), -100, 100)),
            crossfadeSec: Math.round(clamp(Number(item.crossfadeSec ?? 0), 0, 10)),
            limiter: item.limiter === undefined ? true : Boolean(item.limiter),
            superBass: Boolean(item.superBass),
            compressorEnabled: Boolean(item.compressorEnabled),
            compressorThreshold: clampDb(Number(item.compressorThreshold ?? -12), -24, 0),
            limiterThreshold: clampDb(Number(item.limiterThreshold ?? -1.5), -24, 0),
            orchestraLevels: item.orchestraLevels
              ? normalizeOrchestraLevels(item.orchestraLevels)
              : undefined,
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
            updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
          };
        })
    : [];
  return { theme, settings, presets };
}

function computePreampTrim(settings: EqSettings): number {
  if (!settings.enabled) return 0.96;
  const maxBandBoost = settings.gains.reduce((m, g) => Math.max(m, g), 0);
  const bassDb = (settings.bassBoost / 100) * 12 + (settings.superBass ? 6 : 0);
  const trebleDb = (settings.trebleBoost / 100) * 8;
  const peak = Math.max(maxBandBoost, bassDb * 0.65, trebleDb * 0.45);
  const trimDb = peak > 0 ? -Math.min(7.5, peak * 0.46) : 0;
  return Math.max(0.36, Math.pow(10, trimDb / 20) * 0.96);
}

export class Equalizer {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private inputTrim: GainNode | null = null;
  private inputAnalyser: AnalyserNode | null = null;
  private bassBoostNode: BiquadFilterNode | null = null;
  private trebleBoostNode: BiquadFilterNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private activeBandCount: EqBandCount = 10;
  private panner: StereoPannerNode | null = null;
  private dryGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private delayL: DelayNode | null = null;
  private delayR: DelayNode | null = null;
  private spatialPanL: StereoPannerNode | null = null;
  private spatialPanR: StereoPannerNode | null = null;
  private spatialGain: GainNode | null = null;
  private mixBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private boostGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private analyserL: AnalyserNode | null = null;
  private analyserR: AnalyserNode | null = null;
  private settings: EqSettings;
  private connected = false;
  private targetMasterVolume = 1;

  constructor(private audio: HTMLAudioElement) {
    this.settings = loadEqSettings();
    this.activeBandCount = this.settings.bandCount;
  }

  private rebuildFilterChain(bandCount: EqBandCount): void {
    const ctx = this.ctx;
    const trebleNode = this.trebleBoostNode;
    const panner = this.panner;
    if (!ctx || !trebleNode || !panner) return;

    try {
      trebleNode.disconnect();
    } catch {
      // ignore
    }
    this.filters.forEach((f) => {
      try {
        f.disconnect();
      } catch {
        // ignore
      }
    });

    const specs = EQ_BAND_SPECS[bandCount];
    const q = getQForBandCount(bandCount);
    let node: AudioNode = trebleNode;

    this.filters = specs.map((spec, i) => {
      const filter = ctx.createBiquadFilter();
      filter.type =
        i === 0 ? 'lowshelf' : i === specs.length - 1 ? 'highshelf' : 'peaking';
      filter.frequency.setValueAtTime(spec.freq, ctx.currentTime);
      filter.Q.setValueAtTime(q, ctx.currentTime);
      const gainVal = this.settings.enabled ? this.settings.gains[i] ?? 0 : 0;
      filter.gain.setValueAtTime(gainVal, ctx.currentTime);
      node.connect(filter);
      node = filter;
      return filter;
    });

    node.connect(panner);
    this.activeBandCount = bandCount;
  }

  ensure(): boolean {
    if (this.connected && this.ctx && this.ctx.state !== 'closed') {
      return true;
    }
    const ctx = getSharedAudioContext();
    if (!ctx) return false;

    try {
      this.ctx = ctx;

      let source = sourceNodeCache.get(this.audio) ?? null;
      if (!source) {
        source = ctx.createMediaElementSource(this.audio);
        sourceNodeCache.set(this.audio, source);
      } else {
        try {
          source.disconnect();
        } catch {
          // ignore
        }
      }
      this.source = source;

      // Raw input analyser for Theme 6 "ÖNCE | SONRA" oscilloscope
      const inputAnalyser = ctx.createAnalyser();
      inputAnalyser.fftSize = 256;
      inputAnalyser.smoothingTimeConstant = 0.72;
      this.inputAnalyser = inputAnalyser;

      const inputTrim = ctx.createGain();
      inputTrim.gain.setValueAtTime(computePreampTrim(this.settings), ctx.currentTime);
      this.inputTrim = inputTrim;

      const bassBoostNode = ctx.createBiquadFilter();
      bassBoostNode.type = 'lowshelf';
      bassBoostNode.frequency.setValueAtTime(90, ctx.currentTime);
      const bassDb = this.settings.enabled
        ? Math.min(18, (this.settings.bassBoost / 100) * 12 + (this.settings.superBass ? 6 : 0))
        : 0;
      bassBoostNode.gain.setValueAtTime(bassDb, ctx.currentTime);
      this.bassBoostNode = bassBoostNode;

      const trebleBoostNode = ctx.createBiquadFilter();
      trebleBoostNode.type = 'highshelf';
      trebleBoostNode.frequency.setValueAtTime(8000, ctx.currentTime);
      trebleBoostNode.gain.setValueAtTime(
        this.settings.enabled ? (this.settings.trebleBoost / 100) * 8 : 0,
        ctx.currentTime
      );
      this.trebleBoostNode = trebleBoostNode;

      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(
        this.settings.enabled ? clamp(this.settings.balance / 100, -1, 1) : 0,
        ctx.currentTime
      );
      this.panner = panner;

      const mixBus = ctx.createGain();
      mixBus.gain.setValueAtTime(1, ctx.currentTime);
      this.mixBus = mixBus;

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(1, ctx.currentTime);
      this.dryGain = dryGain;

      const reverbNode = ctx.createConvolver();
      reverbNode.buffer = createReverbImpulse(ctx);
      this.reverbNode = reverbNode;

      const reverbGain = ctx.createGain();
      reverbGain.gain.setValueAtTime(
        this.settings.enabled ? (this.settings.reverb / 100) * 0.42 : 0,
        ctx.currentTime
      );
      this.reverbGain = reverbGain;

      const delayL = ctx.createDelay(0.05);
      delayL.delayTime.setValueAtTime(0.009, ctx.currentTime);
      const delayR = ctx.createDelay(0.05);
      delayR.delayTime.setValueAtTime(0.015, ctx.currentTime);
      const spatialPanL = ctx.createStereoPanner();
      spatialPanL.pan.setValueAtTime(-0.85, ctx.currentTime);
      const spatialPanR = ctx.createStereoPanner();
      spatialPanR.pan.setValueAtTime(0.85, ctx.currentTime);
      const spatialGain = ctx.createGain();
      const spatialAmt = this.settings.enabled
        ? Math.min(0.45, (this.settings.virtualizer / 100) * 0.28 + (this.settings.surround3d ? 0.17 : 0))
        : 0;
      spatialGain.gain.setValueAtTime(spatialAmt, ctx.currentTime);

      this.delayL = delayL;
      this.delayR = delayR;
      this.spatialPanL = spatialPanL;
      this.spatialPanR = spatialPanR;
      this.spatialGain = spatialGain;

      // Soft dynamics compressor (Theme 6 "KOMPRESÖR")
      const compressor = ctx.createDynamicsCompressor();
      if (this.settings.enabled && this.settings.compressorEnabled) {
        compressor.threshold.setValueAtTime(this.settings.compressorThreshold, ctx.currentTime);
        compressor.knee.setValueAtTime(18, ctx.currentTime);
        compressor.ratio.setValueAtTime(4, ctx.currentTime);
        compressor.attack.setValueAtTime(0.015, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);
      } else {
        compressor.threshold.setValueAtTime(0, ctx.currentTime);
        compressor.knee.setValueAtTime(0, ctx.currentTime);
        compressor.ratio.setValueAtTime(1, ctx.currentTime);
        compressor.attack.setValueAtTime(0.015, ctx.currentTime);
        compressor.release.setValueAtTime(0.18, ctx.currentTime);
      }
      this.compressor = compressor;

      const boostGain = ctx.createGain();
      const maxPct = getMaxVolumePercent(this.settings.maxBoostDb);
      const boostRatio = this.settings.enabled
        ? clamp(this.settings.volumePercent, 0, maxPct) / 100
        : 1;
      boostGain.gain.setValueAtTime(boostRatio, ctx.currentTime);
      this.boostGain = boostGain;

      // Peak limiter (Theme 6 "LİMİTER" + auto-protect when superBass is ON)
      const limiter = ctx.createDynamicsCompressor();
      const limiterActive =
        this.settings.enabled && (this.settings.limiter || this.settings.superBass);
      if (limiterActive) {
        limiter.threshold.setValueAtTime(this.settings.limiterThreshold, ctx.currentTime);
        limiter.knee.setValueAtTime(2, ctx.currentTime);
        limiter.ratio.setValueAtTime(20, ctx.currentTime);
        limiter.attack.setValueAtTime(0.002, ctx.currentTime);
        limiter.release.setValueAtTime(0.12, ctx.currentTime);
      } else {
        limiter.threshold.setValueAtTime(0, ctx.currentTime);
        limiter.knee.setValueAtTime(0, ctx.currentTime);
        limiter.ratio.setValueAtTime(1, ctx.currentTime);
        limiter.attack.setValueAtTime(0.003, ctx.currentTime);
        limiter.release.setValueAtTime(0.1, ctx.currentTime);
      }
      this.limiter = limiter;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.targetMasterVolume, ctx.currentTime);
      this.masterGain = masterGain;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;
      this.analyser = analyser;

      const splitter = ctx.createChannelSplitter(2);
      const analyserL = ctx.createAnalyser();
      analyserL.fftSize = 128;
      analyserL.smoothingTimeConstant = 0.72;
      const analyserR = ctx.createAnalyser();
      analyserR.fftSize = 128;
      analyserR.smoothingTimeConstant = 0.72;
      this.splitter = splitter;
      this.analyserL = analyserL;
      this.analyserR = analyserR;

      // Connect graph cleanly
      source.connect(inputAnalyser);
      source.connect(inputTrim);
      inputTrim.connect(bassBoostNode);
      bassBoostNode.connect(trebleBoostNode);
      this.rebuildFilterChain(this.settings.bandCount);

      panner.connect(dryGain);
      dryGain.connect(mixBus);

      panner.connect(reverbNode);
      reverbNode.connect(reverbGain);
      reverbGain.connect(mixBus);

      panner.connect(delayL);
      delayL.connect(spatialPanL);
      spatialPanL.connect(spatialGain);
      panner.connect(delayR);
      delayR.connect(spatialPanR);
      spatialPanR.connect(spatialGain);
      spatialGain.connect(mixBus);

      mixBus.connect(compressor);
      compressor.connect(boostGain);
      boostGain.connect(limiter);
      limiter.connect(masterGain);

      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      masterGain.connect(splitter);
      splitter.connect(analyserL, 0);
      splitter.connect(analyserR, 1);

      this.audio.volume = 1;
      this.audio.muted = false;
      this.connected = true;
      return true;
    } catch {
      this.connected = false;
      this.inputTrim = null;
      this.inputAnalyser = null;
      this.bassBoostNode = null;
      this.trebleBoostNode = null;
      this.filters = [];
      this.panner = null;
      this.dryGain = null;
      this.reverbNode = null;
      this.reverbGain = null;
      this.spatialGain = null;
      this.mixBus = null;
      this.compressor = null;
      this.boostGain = null;
      this.limiter = null;
      this.masterGain = null;
      this.analyser = null;
      this.splitter = null;
      this.analyserL = null;
      this.analyserR = null;
      return false;
    }
  }

  isReady(): boolean {
    return this.connected && this.masterGain != null && this.ctx != null;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  getInputAnalyser(): AnalyserNode | null {
    return this.inputAnalyser;
  }

  getStereoAnalysers(): { left: AnalyserNode | null; right: AnalyserNode | null } {
    return { left: this.analyserL, right: this.analyserR };
  }

  getDynamicsReduction(): { limiterReduction: number; compressorReduction: number } {
    return {
      limiterReduction: this.limiter?.reduction ?? 0,
      compressorReduction: this.compressor?.reduction ?? 0,
    };
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  setMasterVolume(value: number, timeConstant = 0.015): void {
    const clamped = Math.max(0, Math.min(1, value));
    this.targetMasterVolume = clamped;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(clamped, now, Math.max(0.004, timeConstant));
    }
  }

  fadeToAndThen(target: number, durationMs: number, callback: () => void): void {
    if (!this.ctx || !this.masterGain) {
      callback();
      return;
    }
    const clamped = Math.max(0, Math.min(1, target));
    const now = this.ctx.currentTime;
    const durSec = Math.max(0.01, durationMs / 1000);
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(clamped, now + durSec);
    window.setTimeout(callback, durationMs);
  }

  apply(settings: EqSettings): void {
    const normalized = normalizeEqSettings(settings);
    this.settings = normalized;

    if (this.ctx && this.connected) {
      if (this.activeBandCount !== this.settings.bandCount) {
        this.rebuildFilterChain(this.settings.bandCount);
      }
      const now = this.ctx.currentTime;
      const on = this.settings.enabled;

      if (this.inputTrim) {
        this.inputTrim.gain.cancelScheduledValues(now);
        this.inputTrim.gain.setTargetAtTime(computePreampTrim(this.settings), now, RAMP_TC);
      }
      if (this.bassBoostNode) {
        const bassDb = on
          ? Math.min(18, (this.settings.bassBoost / 100) * 12 + (this.settings.superBass ? 6 : 0))
          : 0;
        this.bassBoostNode.gain.cancelScheduledValues(now);
        this.bassBoostNode.gain.setTargetAtTime(bassDb, now, RAMP_TC);
      }
      if (this.trebleBoostNode) {
        this.trebleBoostNode.gain.cancelScheduledValues(now);
        this.trebleBoostNode.gain.setTargetAtTime(
          on ? (this.settings.trebleBoost / 100) * 8 : 0,
          now,
          RAMP_TC
        );
      }
      this.filters.forEach((filter, i) => {
        const nextGain = on ? this.settings.gains[i] ?? 0 : 0;
        filter.gain.cancelScheduledValues(now);
        filter.gain.setTargetAtTime(nextGain, now, RAMP_TC);
      });
      if (this.panner) {
        this.panner.pan.cancelScheduledValues(now);
        this.panner.pan.setTargetAtTime(
          on ? clamp(this.settings.balance / 100, -1, 1) : 0,
          now,
          RAMP_TC
        );
      }
      if (this.reverbGain) {
        this.reverbGain.gain.cancelScheduledValues(now);
        this.reverbGain.gain.setTargetAtTime(
          on ? (this.settings.reverb / 100) * 0.42 : 0,
          now,
          RAMP_TC
        );
      }
      if (this.spatialGain) {
        const spatialAmt = on
          ? Math.min(0.45, (this.settings.virtualizer / 100) * 0.28 + (this.settings.surround3d ? 0.17 : 0))
          : 0;
        this.spatialGain.gain.cancelScheduledValues(now);
        this.spatialGain.gain.setTargetAtTime(spatialAmt, now, RAMP_TC);
      }
      if (this.compressor) {
        if (on && this.settings.compressorEnabled) {
          this.compressor.threshold.setTargetAtTime(this.settings.compressorThreshold, now, RAMP_TC);
          this.compressor.knee.setTargetAtTime(18, now, RAMP_TC);
          this.compressor.ratio.setTargetAtTime(4, now, RAMP_TC);
          this.compressor.attack.setTargetAtTime(0.015, now, RAMP_TC);
          this.compressor.release.setTargetAtTime(0.18, now, RAMP_TC);
        } else {
          this.compressor.threshold.setTargetAtTime(0, now, RAMP_TC);
          this.compressor.knee.setTargetAtTime(0, now, RAMP_TC);
          this.compressor.ratio.setTargetAtTime(1, now, RAMP_TC);
        }
      }
      if (this.boostGain) {
        const maxPct = getMaxVolumePercent(this.settings.maxBoostDb);
        const boostRatio = on ? clamp(this.settings.volumePercent, 0, maxPct) / 100 : 1;
        this.boostGain.gain.cancelScheduledValues(now);
        this.boostGain.gain.setTargetAtTime(boostRatio, now, RAMP_TC);
      }
      if (this.limiter) {
        const limiterActive = on && (this.settings.limiter || this.settings.superBass);
        if (limiterActive) {
          this.limiter.threshold.setTargetAtTime(this.settings.limiterThreshold, now, RAMP_TC);
          this.limiter.knee.setTargetAtTime(2, now, RAMP_TC);
          this.limiter.ratio.setTargetAtTime(20, now, RAMP_TC);
          this.limiter.attack.setTargetAtTime(0.002, now, RAMP_TC);
          this.limiter.release.setTargetAtTime(0.12, now, RAMP_TC);
        } else {
          this.limiter.threshold.setTargetAtTime(0, now, RAMP_TC);
          this.limiter.knee.setTargetAtTime(0, now, RAMP_TC);
          this.limiter.ratio.setTargetAtTime(1, now, RAMP_TC);
        }
      }
    }

    saveEqSettings(this.settings);
  }
}
