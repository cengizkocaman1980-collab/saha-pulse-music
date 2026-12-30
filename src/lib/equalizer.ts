export const EQ_BANDS = [60, 230, 910, 3600, 14000];
export const EQ_LABELS = ['60', '230', '1K', '3.6K', '14K'];

export const EQ_PRESETS: Record<string, number[]> = {
  Düz: [0, 0, 0, 0, 0],
  Bas: [7, 5, 0, -2, 1],
  Vokal: [-2, -1, 3, 3, 1],
  Rock: [5, 2, -2, 3, 5],
  Pop: [-1, 3, 4, 2, -1],
  Jazz: [3, 2, -2, 2, 3],
  Klasik: [4, 3, 1, 2, 4],
  Elektronik: [6, 2, -2, 2, 6],
};

export interface EqSettings {
  enabled: boolean;
  preset: string;
  gains: number[];
}

const STORAGE_KEY = 'muzik-calar-ekolayzir';
const RAMP_TC = 0.015; // 15ms smooth exponential target transition (eliminates zipper noise)

// Singleton AudioContext & per-element MediaElementAudioSourceNode cache (zero duplicate graphs)
let sharedAudioCtx: AudioContext | null = null;
const sourceNodeCache = new WeakMap<HTMLAudioElement, MediaElementAudioSourceNode>();

function getSharedAudioContext(): AudioContext | null {
  if (sharedAudioCtx && sharedAudioCtx.state !== 'closed') {
    return sharedAudioCtx;
  }
  const AC =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    // 'playback' latencyHint prevents buffer underrun crackle on Android Chrome / mobile WebView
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

export function loadEqSettings(): EqSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EqSettings>;
      if (Array.isArray(parsed.gains) && parsed.gains.length === EQ_BANDS.length) {
        return {
          enabled: Boolean(parsed.enabled),
          preset: typeof parsed.preset === 'string' ? parsed.preset : 'Düz',
          gains: parsed.gains.map((g) => Math.max(-12, Math.min(12, Number(g) || 0))),
        };
      }
    }
  } catch {
    // bozuk kayıt - varsayılana dön
  }
  return { enabled: false, preset: 'Düz', gains: [...EQ_PRESETS['Düz']] };
}

/**
 * Compute gentle automatic preamp headroom when EQ boosts positive bands
 * so bass/treble boosts never push the signal past 0 dBFS into harsh digital clipping.
 */
function computePreampGain(settings: EqSettings): number {
  if (!settings.enabled) return 0.94;
  const maxBoostDb = settings.gains.reduce((m, g) => Math.max(m, g), 0);
  if (maxBoostDb <= 0) return 0.94;
  const trimDb = -Math.min(8.5, maxBoostDb * 0.62);
  return Math.max(0.36, Math.min(0.94, Math.pow(10, trimDb / 20) * 0.94));
}

export class Equalizer {
  private ctx: AudioContext | null = null;
  private source: MediaElementAudioSourceNode | null = null;
  private preamp: GainNode | null = null;
  private filters: BiquadFilterNode[] = [];
  private limiter: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private settings: EqSettings;
  private connected = false;
  private targetMasterVolume = 1;

  constructor(private audio: HTMLAudioElement) {
    this.settings = loadEqSettings();
  }

  /**
   * Clean single signal chain:
   *   source -> preampGain -> EQ filters (5 bands) -> DynamicsCompressor (limiter) -> masterGain -> analyser -> destination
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

      source.connect(preamp);
      let node: AudioNode = preamp;

      this.filters = EQ_BANDS.map((freq, i) => {
        const filter = ctx.createBiquadFilter();
        filter.type =
          i === 0 ? 'lowshelf' : i === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.setValueAtTime(freq, ctx.currentTime);
        filter.Q.setValueAtTime(1, ctx.currentTime);
        filter.gain.setValueAtTime(
          this.settings.enabled ? this.settings.gains[i] : 0,
          ctx.currentTime
        );
        node.connect(filter);
        node = filter;
        return filter;
      });

      // Soft peak limiter preventing 0 dB clipping & pops on boosted bass / loud MP3s
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.setValueAtTime(-2, ctx.currentTime);
      limiter.knee.setValueAtTime(6, ctx.currentTime);
      limiter.ratio.setValueAtTime(12, ctx.currentTime);
      limiter.attack.setValueAtTime(0.003, ctx.currentTime);
      limiter.release.setValueAtTime(0.15, ctx.currentTime);
      this.limiter = limiter;
      node.connect(limiter);
      node = limiter;

      // Master gain for click-free volume, mute/unmute, play/pause, and seek fades
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(this.targetMasterVolume, ctx.currentTime);
      this.masterGain = masterGain;
      node.connect(masterGain);
      node = masterGain;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      this.analyser = analyser;
      node.connect(analyser);
      analyser.connect(ctx.destination);

      // Keep element volume locked at 1.0 when Web Audio masterGain controls level cleanly
      this.audio.volume = 1;
      this.audio.muted = false;
      this.connected = true;
      return true;
    } catch {
      this.connected = false;
      this.preamp = null;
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

  setMasterVolume(value: number, timeConstant = RAMP_TC): void {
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
    this.settings = {
      ...settings,
      gains: settings.gains.map((g) => Math.max(-12, Math.min(12, Number(g) || 0))),
    };

    if (this.ctx) {
      const now = this.ctx.currentTime;
      if (this.preamp) {
        this.preamp.gain.cancelScheduledValues(now);
        this.preamp.gain.setTargetAtTime(computePreampGain(this.settings), now, RAMP_TC);
      }
      this.filters.forEach((filter, i) => {
        const nextGain = this.settings.enabled ? this.settings.gains[i] : 0;
        filter.gain.cancelScheduledValues(now);
        filter.gain.setTargetAtTime(nextGain, now, RAMP_TC);
      });
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // kayıt başarısız - sessizce devam
    }
  }
}
