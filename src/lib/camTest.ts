import { useEffect, useState } from 'react';

export type CamLevel = 1 | 2 | 3;

export const CAM_LEVEL_MULTIPLIERS: Record<CamLevel, number> = {
  1: 0.72,
  2: 1.0,
  3: 1.3,
};

const STORAGE_KEY = 'sp_music_cam_level';
const CHANGE_EVENT = 'sp-cam-level-change';

function normalizeLevel(raw: unknown): CamLevel {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3) return n;
  return 2;
}

export function applyCamLevelToDocument(level: CamLevel): void {
  if (typeof document === 'undefined') return;
  const mult = CAM_LEVEL_MULTIPLIERS[normalizeLevel(level)];
  document.documentElement.style.setProperty('--sp-cam-lvl', String(mult));
}

export function loadCamLevel(): CamLevel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 2;
    return normalizeLevel(raw);
  } catch {
    return 2;
  }
}

export function saveCamLevel(level: CamLevel): void {
  const normalized = normalizeLevel(level);
  applyCamLevelToDocument(normalized);
  try {
    localStorage.setItem(STORAGE_KEY, String(normalized));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<CamLevel>(CHANGE_EVENT, { detail: normalized }));
  }
}

export function useCamLevel(): [CamLevel, (next: CamLevel) => void] {
  const [level, setLevel] = useState<CamLevel>(() => loadCamLevel());

  useEffect(() => {
    applyCamLevelToDocument(level);
  }, [level]);

  useEffect(() => {
    const onChange = (e: Event) => {
      const custom = e as CustomEvent<CamLevel>;
      const next = normalizeLevel(custom.detail ?? loadCamLevel());
      setLevel(next);
      applyCamLevelToDocument(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        const next = normalizeLevel(e.newValue);
        setLevel(next);
        applyCamLevelToDocument(next);
      }
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = (next: CamLevel) => {
    const normalized = normalizeLevel(next);
    setLevel(normalized);
    saveCamLevel(normalized);
  };

  return [level, update];
}
