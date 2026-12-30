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

export function loadEqSettings(): EqSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<EqSettings>;
      if (Array.isArray(parsed.gains) && parsed.gains.length === EQ_BANDS.length) {
        return {
          enabled: Boolean(parsed.enabled),
          preset: typeof parsed.preset === 'string' ? parsed.preset : 'Düz',
          gains: parsed.gains.map((g) => Number(g) || 0),
        };
      }
    }
  } catch {
    // bozuk kayıt - varsayılana dön
  }
  return { enabled: false, preset: 'Düz', gains: [...EQ_PRESETS['Düz']] };
}

export class Equalizer {
  private ctx: AudioContext | null = null;
  private filters: BiquadFilterNode[] = [];
  private analyser: AnalyserNode | null = null;
  private settings: EqSettings;

  constructor(private audio: HTMLAudioElement) {
    this.settings = loadEqSettings();
  }

  ensure(): void {
    if (this.ctx) return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      const source = this.ctx.createMediaElementSource(this.audio);
      let node: AudioNode = source;
      this.filters = EQ_BANDS.map((freq, i) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type =
          i === 0 ? 'lowshelf' : i === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1;
        filter.gain.value = this.settings.enabled ? this.settings.gains[i] : 0;
        node.connect(filter);
        node = filter;
        return filter;
      });
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.78;
      node.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
      this.filters = [];
      this.analyser = null;
    }
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  resume(): void {
    void this.ctx?.resume().catch(() => undefined);
  }

  apply(settings: EqSettings): void {
    this.settings = { ...settings, gains: [...settings.gains] };
    this.filters.forEach((filter, i) => {
      filter.gain.value = this.settings.enabled ? this.settings.gains[i] : 0;
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // kayıt başarısız - sessizce devam
    }
  }
}
