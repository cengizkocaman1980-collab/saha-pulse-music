export type EqBandCount = 10 | 20 | 30;
export type EqTabMode = 'presets' | 'custom';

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

export interface CustomEqPreset {
  id: string;
  name: string;
  bandCount: EqBandCount;
  gains: number[];
  preampDb?: number;
  bassBoostDb?: number;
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
  preampDb: number;
  bassBoostDb: number;
}

export const EQ_SETTINGS_KEY = 'sp_music_eq_settings';
export const EQ_CUSTOM_PRESETS_KEY = 'sp_music_eq_presets';
const RAMP_TC = 0.025; // 25ms smooth exponential transition (click-free Web Audio updates)

// Singleton AudioContext & per-element MediaElementAudioSourceNode cache (zero duplicate graphs)
let sharedAudioCtx: AudioContext | null = null;
const sourceNodeCache = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();

function clampDb(value: number, min = -12, max = 12): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(min, Math.min(max, Math.round(value * 2) / 2));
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

/**
 * Smooth log-frequency linear interpolation between any two band counts (e.g. 10 <-> 20 <-> 30)
 * so the audible EQ curve stays faithfully intact when changing resolution.
 */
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
    // Generic normalized index interpolation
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
    preampDb: 0,
    bassBoostDb: 0,
  };
}

export function loadEqSettings(): EqSettings {
  try {
    const raw = localStorage.getItem(EQ_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EqSettings>;
      const bandCount: EqBandCount =
        parsed.bandCount === 20 || parsed.bandCount === 30 ? parsed.bandCount : 10;
      const activeTab: EqTabMode = parsed.activeTab === 'custom' ? 'custom' : 'presets';
      const activePresetId =
        typeof parsed.activePresetId === 'string' && parsed.activePresetId
          ? parsed.activePresetId
          : 'duz';
      const gains =
        Array.isArray(parsed.gains) && parsed.gains.length > 0
          ? interpolateGains(
              parsed.gains.map((g) => Number(g) || 0),
              parsed.gains.length,
              bandCount
            )
          : getPresetGains(activePresetId, bandCount);
      return {
        enabled: Boolean(parsed.enabled),
        bandCount,
        activeTab,
        activePresetId,
        isDirty: Boolean(parsed.isDirty),
        gains,
        preampDb:
          typeof parsed.preampDb === 'number' && Number.isFinite(parsed.preampDb)
            ? clampDb(parsed.preampDb, -6, 6)
            : 0,
        bassBoostDb:
          typeof parsed.bassBoostDb === 'number' && Number.isFinite(parsed.bassBoostDb)
            ? clampDb(parsed.bassBoostDb, 0, 8)
            : 0,
      };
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

export function loadCustomEqPresets(): CustomEqPreset[] {
  try {
    const raw = localStorage.getItem(EQ_CUSTOM_PRESETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is CustomEqPreset =>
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
          preampDb:
            typeof item.preampDb === 'number' && Number.isFinite(item.preampDb)
              ? clampDb(item.preampDb, -6, 6)
              : 0,
          bassBoostDb:
            typeof item.bassBoostDb === 'number' && Number.isFinite(item.bassBoostDb)
              ? clampDb(item.bassBoostDb, 0, 8)
              : 0,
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

/**
 * Automatic anti-clipping headroom trim combined with optional user preamp gain.
 */
function computePreampGain(settings: EqSettings): number {
  const userDb = settings.enabled ? settings.preampDb : 0;
  if (!settings.enabled) {
    return 0.94;
  }
  const maxBandBoost = settings.gains.reduce((m, g) => Math.max(m, g), 0);
  const effectiveBoost = Math.max(maxBandBoost, settings.bassBoostDb * 0.85);
  const autoTrimDb = effectiveBoost > 0 ? -Math.min(8.5, effectiveBoost * 0.56) : 0;
  const totalDb = userDb + autoTrimDb;
  return Math.max(0.28, Math.min(1.5, Math.pow(10, totalDb / 20) * 0.94));
}

export class Equalizer {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private preamp: GainNode | null = null;
  private bassBoost: BiquadFilterNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private activeBandCount: EqBandCount = 10;
  private limiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private settings: EqSettings;
  private connected = false;
  private targetMasterVolume = 1;

  constructor(private audio: HTMLAudioElement) {
    this.settings = loadEqSettings();
    this.activeBandCount = this.settings.bandCount;
  }

  private rebuildFilterChain(bandCount: EqBandCount): void {
    const ctx = this.ctx;
    const bassBoost = this.bassBoost;
    const limiter = this.limiter;
    if (!ctx || !bassBoost || !limiter) return;

    // Disconnect old filters safely
    try {
      bassBoost.disconnect();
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
    let node: AudioNode = bassBoost;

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

    node.connect(limiter);
    this.activeBandCount = bandCount;
  }

  /**
   * Clean single signal chain:
   * source -> preamp -> bassBoost (lowshelf 80Hz) -> EQ filters (10/20/30) -> limiter -> masterGain -> analyser -> destination
   */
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

      const preamp = ctx.createGain();
      preamp.gain.setValueAtTime(computePreampGain(this.settings), ctx.currentTime);
      this.preamp = preamp;

      const bassBoost = ctx.createBiquadFilter();
      bassBoost.type = 'lowshelf';
      bassBoost.frequency.setValueAtTime(80, ctx.currentTime);
      bassBoost.gain.setValueAtTime(
        this.settings.enabled ? this.settings.bassBoostDb : 0,
        ctx.currentTime
      );
      this.bassBoost = bassBoost;

      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-2, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(12, ctx.currentTime);
      limiter.attack.setValueAtTime(0.003, ctx.currentTime);
      limiter.release.setValueAtTime(0.15, ctx.currentTime);
      this.limiter = limiter;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.targetMasterVolume, ctx.currentTime);
      this.masterGain = masterGain;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      this.analyser = analyser;

      source.connect(preamp);
      preamp.connect(bassBoost);
      this.rebuildFilterChain(this.settings.bandCount);
      limiter.connect(masterGain);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      this.audio.volume = 1;
      this.audio.muted = false;
      this.connected = true;
      return true;
    } catch {
      this.connected = false;
      this.preamp = null;
      this.bassBoost = null;
      this.filters = [];
      this.limiter = null;
      this.masterGain = null;
      this.analyser = null;
      return false;
    }
  }

  isReady(): boolean {
    return this.connected && this.masterGain != null && this.ctx != null;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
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
    const normalizedGains =
      settings.gains.length === settings.bandCount
        ? settings.gains.map((g) => clampDb(g))
        : interpolateGains(settings.gains, settings.gains.length, settings.bandCount);

    this.settings = {
      ...settings,
      gains: normalizedGains,
      preampDb: clampDb(settings.preampDb ?? 0, -6, 6),
      bassBoostDb: clampDb(settings.bassBoostDb ?? 0, 0, 8),
    };

    if (this.ctx && this.connected) {
      if (this.activeBandCount !== this.settings.bandCount) {
        this.rebuildFilterChain(this.settings.bandCount);
      }
      const now = this.ctx.currentTime;
      if (this.preamp) {
        this.preamp.gain.cancelScheduledValues(now);
        this.preamp.gain.setTargetAtTime(computePreampGain(this.settings), now, RAMP_TC);
      }
      if (this.bassBoost) {
        this.bassBoost.gain.cancelScheduledValues(now);
        this.bassBoost.gain.setTargetAtTime(
          this.settings.enabled ? this.settings.bassBoostDb : 0,
          now,
          RAMP_TC
        );
      }
      this.filters.forEach((filter, i) => {
        const nextGain = this.settings.enabled ? this.settings.gains[i] ?? 0 : 0;
        filter.gain.cancelScheduledValues(now);
        filter.gain.setTargetAtTime(nextGain, now, RAMP_TC);
      });
    }

    saveEqSettings(this.settings);
  }
}
