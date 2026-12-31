export interface LyricLine {
  time: number | null;
  text: string;
}

export interface ParsedLyrics {
  raw: string;
  lines: LyricLine[];
  isSynced: boolean;
}

const LYRICS_PREFIX = 'sp_music_lyrics_';
const TIMESTAMP_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const META_TAG_RE = /^\[(ar|ti|al|au|length|by|offset|re|ve|id|#):.*\]$/i;

export function parseLrc(raw: string): ParsedLyrics {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rows = normalized.split('\n');

  let offsetSec = 0;
  for (const row of rows) {
    const m = row.trim().match(/^\[offset:([+-]?\d+)\]/i);
    if (m) {
      const ms = Number(m[1]);
      if (Number.isFinite(ms)) offsetSec = ms / 1000;
    }
  }

  const timed: LyricLine[] = [];
  const plain: LyricLine[] = [];

  for (const row of rows) {
    const trimmed = row.trim();
    if (!trimmed) continue;
    if (META_TAG_RE.test(trimmed)) continue;

    TIMESTAMP_RE.lastIndex = 0;
    const matches = Array.from(trimmed.matchAll(TIMESTAMP_RE));
    if (matches.length > 0) {
      const text = trimmed.replace(TIMESTAMP_RE, '').trim();
      for (const m of matches) {
        const min = Number(m[1]);
        const sec = Number(m[2]);
        const fracRaw = m[3] ?? '0';
        const frac =
          fracRaw.length === 1
            ? Number(fracRaw) / 10
            : fracRaw.length === 2
              ? Number(fracRaw) / 100
              : Number(fracRaw) / 1000;
        const time = Math.max(0, min * 60 + sec + frac + offsetSec);
        timed.push({ time, text: text || '♪' });
      }
    } else {
      plain.push({ time: null, text: trimmed });
    }
  }

  if (timed.length > 0) {
    timed.sort((a, b) => (a.time ?? 0) - (b.time ?? 0));
    return { raw: normalized, lines: timed, isSynced: true };
  }
  return { raw: normalized, lines: plain, isSynced: false };
}

export function getActiveLyricIndex(lines: LyricLine[], currentTime: number): number {
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].time;
    if (t === null) return -1;
    if (currentTime + 0.08 >= t) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

export function loadTrackLyrics(trackId: string): string {
  try {
    return localStorage.getItem(`${LYRICS_PREFIX}${trackId}`) ?? '';
  } catch {
    return '';
  }
}

export function saveTrackLyrics(trackId: string, raw: string): void {
  try {
    const trimmed = raw.trim();
    if (!trimmed) {
      localStorage.removeItem(`${LYRICS_PREFIX}${trackId}`);
    } else {
      localStorage.setItem(`${LYRICS_PREFIX}${trackId}`, raw);
    }
  } catch {
    // ignore quota errors
  }
}

export function deleteTrackLyrics(trackId: string): void {
  try {
    localStorage.removeItem(`${LYRICS_PREFIX}${trackId}`);
  } catch {
    // ignore storage errors
  }
}
