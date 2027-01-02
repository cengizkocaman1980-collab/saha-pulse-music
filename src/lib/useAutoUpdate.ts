import { useCallback, useEffect, useRef, useState } from 'react';

const CHECK_INTERVAL_MS = 30_000;
const RELOADED_KEY = 'saha_pulse_reloaded_version';

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev';

interface VersionPayload {
  version?: string;
}

async function clearCachesAndUpdateSw(): Promise<void> {
  // Update or unregister active Service Worker registrations (never touches localStorage or IndexedDB)
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(
        registrations.map(async (reg) => {
          try {
            await reg.update();
          } catch {
            // continue to unregister fallback
          }
          try {
            await reg.unregister();
          } catch {
            // ignore
          }
        })
      );
    } catch {
      // ignore SW access errors
    }
  }

  // Clear ONLY Cache Storage (localStorage & IndexedDB remain completely untouched)
  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    } catch {
      // ignore Cache Storage errors
    }
  }
}

export interface AutoUpdateState {
  updating: boolean;
  checking: boolean;
  statusMessage: string | null;
  checkNow: () => Promise<void>;
}

export function useAutoUpdate(): AutoUpdateState {
  const [updating, setUpdating] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const lastCheckRef = useRef<number>(0);
  const reloadingRef = useRef<boolean>(false);

  const triggerSafeReload = useCallback(async (targetVersion?: string) => {
    if (reloadingRef.current) return;
    reloadingRef.current = true;

    if (targetVersion) {
      try {
        sessionStorage.setItem(RELOADED_KEY, targetVersion);
      } catch {
        // ignore sessionStorage errors
      }
    }

    setUpdating(true);
    setStatusMessage('Yeni sürüm yükleniyor...');
    await clearCachesAndUpdateSw();

    window.setTimeout(() => {
      window.location.reload();
    }, 1000);
  }, []);

  const fetchRemoteVersion = useCallback(async (): Promise<string | null> => {
    const response = await fetch(`./version.json?v=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const data = (await response.json()) as VersionPayload;
    return typeof data.version === 'string' && data.version.trim()
      ? data.version.trim()
      : null;
  }, []);

  const checkForUpdate = useCallback(
    async (force = false) => {
      if (reloadingRef.current) return;
      const now = Date.now();
      if (!force && now - lastCheckRef.current < CHECK_INTERVAL_MS) return;
      lastCheckRef.current = now;

      if (force) {
        setChecking(true);
        setStatusMessage(null);
      }

      try {
        const remoteVersion = await fetchRemoteVersion();
        if (!remoteVersion) {
          if (force) {
            setStatusMessage('Sürüm bilgisi alınamadı.');
          }
          return;
        }

        if (remoteVersion !== APP_VERSION) {
          let alreadyReloaded = false;
          try {
            alreadyReloaded = sessionStorage.getItem(RELOADED_KEY) === remoteVersion;
          } catch {
            alreadyReloaded = false;
          }

          if (!alreadyReloaded || force) {
            await triggerSafeReload(remoteVersion);
            return;
          }
        } else if (force) {
          // Manual check performs the same safe cache/SW cleanup and reload when online
          await triggerSafeReload(remoteVersion);
          return;
        }
      } catch {
        if (force) {
          setStatusMessage('İnternet bağlantısı yok.');
        }
      } finally {
        if (force && !reloadingRef.current) {
          setChecking(false);
        }
      }
    },
    [fetchRemoteVersion, triggerSafeReload]
  );

  // Automatic check on launch, visibilitychange, and window focus (throttled to 30s)
  useEffect(() => {
    void checkForUpdate(false);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void checkForUpdate(false);
      }
    };

    const handleFocus = () => {
      void checkForUpdate(false);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
    };
  }, [checkForUpdate]);

  // Reload automatically when a new Service Worker takes control
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const hadController = Boolean(navigator.serviceWorker.controller);

    const handleControllerChange = () => {
      if (!hadController || reloadingRef.current) return;
      void triggerSafeReload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    return () => {
      navigator.serviceWorker.removeEventListener(
        'controllerchange',
        handleControllerChange
      );
    };
  }, [triggerSafeReload]);

  const checkNow = useCallback(() => checkForUpdate(true), [checkForUpdate]);

  return { updating, checking, statusMessage, checkNow };
}
