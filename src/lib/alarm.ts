const ALARM_STORAGE_KEY = 'sp_music_alarm_v1';

export interface AlarmConfig {
  enabled: boolean;
  hour: number;
  minute: number;
  trackId: string | null;
  nextTriggerAt: number | null;
}

export function formatClock(hour: number, minute: number): string {
  return `${Math.max(0, Math.min(23, hour)).toString().padStart(2, '0')}:${Math.max(
    0,
    Math.min(59, minute)
  )
    .toString()
    .padStart(2, '0')}`;
}

export function computeNextAlarmTimestamp(
  hour: number,
  minute: number,
  nowMs = Date.now()
): number {
  const target = new Date(nowMs);
  target.setHours(
    Math.max(0, Math.min(23, Math.floor(hour))),
    Math.max(0, Math.min(59, Math.floor(minute))),
    0,
    0
  );
  if (target.getTime() <= nowMs) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

export function loadAlarmConfig(): AlarmConfig {
  const fallback: AlarmConfig = {
    enabled: false,
    hour: 8,
    minute: 0,
    trackId: null,
    nextTriggerAt: null,
  };
  try {
    const raw = localStorage.getItem(ALARM_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AlarmConfig>;
    const hour =
      typeof parsed.hour === 'number' && Number.isFinite(parsed.hour)
        ? Math.max(0, Math.min(23, Math.floor(parsed.hour)))
        : fallback.hour;
    const minute =
      typeof parsed.minute === 'number' && Number.isFinite(parsed.minute)
        ? Math.max(0, Math.min(59, Math.floor(parsed.minute)))
        : fallback.minute;
    const trackId = typeof parsed.trackId === 'string' && parsed.trackId ? parsed.trackId : null;
    const now = Date.now();
    const rawTrigger =
      typeof parsed.nextTriggerAt === 'number' && Number.isFinite(parsed.nextTriggerAt)
        ? parsed.nextTriggerAt
        : null;
    // Keep active only if it is still upcoming (or within a 50s grace window)
    const enabled = Boolean(parsed.enabled) && rawTrigger != null && rawTrigger >= now - 50_000;
    return {
      enabled,
      hour,
      minute,
      trackId,
      nextTriggerAt: enabled ? rawTrigger : null,
    };
  } catch {
    return fallback;
  }
}

export function saveAlarmConfig(config: AlarmConfig): void {
  try {
    localStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

/**
 * Lightweight fallback Web Audio chime used only if the alarm fires when
 * the music library has no playable track.
 */
export class FallbackAlarmChime {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;

  start(): void {
    this.stop();
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const playPulse = () => {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => undefined);
      }
      const now = this.ctx.currentTime;
      [0, 0.22].forEach((offset, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 659.25 : 880, now + offset);
        gain.gain.setValueAtTime(0.0001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.22, now + offset + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.22);
      });
    };

    playPulse();
    this.timer = window.setInterval(playPulse, 1400);
  }

  stop(): void {
    if (this.timer != null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}
