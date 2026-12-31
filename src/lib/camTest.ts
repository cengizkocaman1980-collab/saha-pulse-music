import { useEffect, useState } from 'react';

export type CamTestLevel = 1 | 2 | 3;

const STORAGE_KEY = 'sp_music_cam_test_level';
const CHANGE_EVENT = 'sp-cam-test-level-change';

function normalizeLevel(raw: unknown): CamTestLevel {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3) return n;
  return 2;
}

export function loadCamTestLevel(): CamTestLevel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return 2;
    return normalizeLevel(raw);
  } catch {
    return 2;
  }
}

export function saveCamTestLevel(level: CamTestLevel): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(level));
  } catch {
    // ignore storage errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<CamTestLevel>(CHANGE_EVENT, { detail: level }));
  }
}

export function useCamTestLevel(): [CamTestLevel, (next: CamTestLevel) => void] {
  const [level, setLevel] = useState<CamTestLevel>(() => loadCamTestLevel());

  useEffect(() => {
    const onChange = (e: Event) => {
      const custom = e as CustomEvent<CamTestLevel>;
      setLevel(normalizeLevel(custom.detail ?? loadCamTestLevel()));
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setLevel(normalizeLevel(e.newValue));
      }
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const update = (next: CamTestLevel) => {
    setLevel(next);
    saveCamTestLevel(next);
  };

  return [level, update];
}

export function isCamDimensionActive(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.dataset.dimension === 'cam';
}

export function useIsCamDimension(enabled: boolean): boolean {
  const [isCam, setIsCam] = useState<boolean>(() =>
    enabled ? isCamDimensionActive() : false
  );

  useEffect(() => {
    if (!enabled) {
      setIsCam(false);
      return;
    }
    setIsCam(isCamDimensionActive());
    const observer = new MutationObserver(() => {
      setIsCam(isCamDimensionActive());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-dimension'],
    });
    return () => observer.disconnect();
  }, [enabled]);

  return isCam;
}
