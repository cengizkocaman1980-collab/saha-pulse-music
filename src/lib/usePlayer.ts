import { useCallback, useEffect, useRef, useState } from 'react';
import type { Track } from './db';
import { db } from './db';
import { Equalizer, loadEqSettings } from './equalizer';
import type { EqSettings } from './equalizer';

export interface PlayerState {
  trackId: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
}

export type RepeatMode = 'off' | 'all' | 'one';

export type SleepTimerMode = { type: 'off' } | { type: 'minutes'; minutes: number } | { type: 'endOfTrack' };

const TIME_UPDATE_THROTTLE_MS = 250;

export function usePlayer(onTracksChanged: () => void) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<Track[]>([]);
  const indexRef = useRef<number>(-1);
  const repeatRef = useRef<RepeatMode>('off');
  const shuffleRef = useRef(false);
  const volumeRef = useRef(1);
  const mutedRef = useRef(false);
  const objectUrlRef = useRef<string | null>(null);
  const eqRef = useRef<Equalizer | null>(null);
  const pendingEqRef = useRef<EqSettings | null>(null);
  const crossfadeSecRef = useRef<number>(loadEqSettings().crossfadeSec);
  const crossfadeTriggeredRef = useRef<boolean>(false);
  const lastTimeEmitRef = useRef<number>(0);

  const sleepDeadlineRef = useRef<number | null>(null);
  const sleepEndOfTrackRef = useRef(false);
  const sleepIntervalRef = useRef<number | null>(null);
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const [sleepEndOfTrack, setSleepEndOfTrack] = useState(false);

  const [state, setState] = useState<PlayerState>({
    trackId: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 1,
    muted: false,
  });
  const [repeat, setRepeatState] = useState<RepeatMode>('off');
  const [shuffle, setShuffleState] = useState(false);

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = 'auto';
    }
    return audioRef.current;
  }, []);

  const ensureEq = useCallback(() => {
    if (!eqRef.current) {
      eqRef.current = new Equalizer(getAudio());
    }
    eqRef.current.ensure();
    return eqRef.current;
  }, [getAudio]);

  const applyVolumeSmooth = useCallback(
    (vol: number, isMuted: boolean) => {
      const target = isMuted ? 0 : Math.max(0, Math.min(1, vol));
      const eq = eqRef.current;
      if (eq && eq.isReady()) {
        eq.setMasterVolume(target, 0.015);
      } else {
        const audio = getAudio();
        audio.volume = target;
      }
    },
    [getAudio]
  );

  const getAnalyser = useCallback(() => {
    return eqRef.current?.getAnalyser() ?? null;
  }, []);

  const getStereoAnalysers = useCallback(() => {
    return eqRef.current?.getStereoAnalysers() ?? { left: null, right: null };
  }, []);

  const getInputAnalyser = useCallback(() => {
    return eqRef.current?.getInputAnalyser() ?? null;
  }, []);

  const getDynamicsReduction = useCallback(() => {
    return (
      eqRef.current?.getDynamicsReduction() ?? {
        limiterReduction: 0,
        compressorReduction: 0,
      }
    );
  }, []);

  const playIndex = useCallback(
    async (index: number) => {
      const queue = queueRef.current;
      if (index < 0 || index >= queue.length) return;
      const track = queue[index];
      const audio = getAudio();

      indexRef.current = index;

      const record = await db.getBlob(track.id).catch(() => undefined);
      if (!record || !(record.audio instanceof Blob)) {
        if (queue.length > 1) {
          await playIndex((index + 1) % queue.length);
        } else {
          indexRef.current = -1;
          setState((s) => ({ ...s, trackId: null, isPlaying: false }));
        }
        return;
      }

      const eq = ensureEq();
      if (pendingEqRef.current) {
        eq.apply(pendingEqRef.current);
        pendingEqRef.current = null;
      }
      eq.resume();

      const targetVol = mutedRef.current ? 0 : volumeRef.current;
      if (eq.isReady()) {
        eq.setMasterVolume(0, 0.008);
      }

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      const url = URL.createObjectURL(record.audio);
      objectUrlRef.current = url;
      audio.src = url;

      if (eq.isReady()) {
        audio.volume = 1;
        audio.muted = false;
      } else {
        audio.volume = targetVol;
      }

      const artworkUrl = record.artwork ? URL.createObjectURL(record.artwork) : undefined;

      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title,
          artist: track.artist || '',
          album: track.album || 'Müzik Çalar',
          artwork:
            artworkUrl && record.artwork
              ? [{ src: artworkUrl, sizes: '512x512', type: record.artwork.type || 'image/jpeg' }]
              : [],
        });
        navigator.mediaSession.playbackState = 'playing';
      }

      lastTimeEmitRef.current = 0;
      crossfadeTriggeredRef.current = false;
      setState((s) => ({ ...s, trackId: track.id, currentTime: 0 }));

      try {
        await audio.play();
        if (eq.isReady()) {
          eq.setMasterVolume(targetVol, 0.02);
        }
      } catch {
        // playback interrupted or blocked - state will follow events
      }

      const updated: Track = { ...track, playCount: track.playCount + 1, lastPlayedAt: Date.now() };
      await db.putTrack(updated).catch(() => undefined);
      onTracksChanged();

      if (artworkUrl && 'mediaSession' in navigator) {
        const prev = artworkUrl;
        setTimeout(() => URL.revokeObjectURL(prev), 60000);
      }
    },
    [ensureEq, getAudio, onTracksChanged]
  );

  const playTracks = useCallback(
    (tracks: Track[], startIndex: number) => {
      queueRef.current = [...tracks];
      return playIndex(startIndex);
    },
    [playIndex]
  );

  const togglePlay = useCallback(async () => {
    const audio = getAudio();
    if (!audio.src) {
      if (queueRef.current.length > 0) {
        await playIndex(0);
      }
      return;
    }
    const eq = ensureEq();
    eq.resume();
    const targetVol = mutedRef.current ? 0 : volumeRef.current;

    if (audio.paused) {
      if (eq.isReady()) {
        eq.setMasterVolume(0, 0.006);
      }
      await audio.play().catch(() => undefined);
      if (eq.isReady()) {
        eq.setMasterVolume(targetVol, 0.02);
      }
    } else if (eq.isReady()) {
      // Smooth 20ms fade-out before pausing to avoid speaker click
      eq.fadeToAndThen(0, 20, () => {
        audio.pause();
      });
    } else {
      audio.pause();
    }
  }, [ensureEq, getAudio, playIndex]);

  const pausePlayback = useCallback(() => {
    const audio = getAudio();
    const eq = eqRef.current;
    if (!audio.paused) {
      if (eq && eq.isReady()) {
        eq.fadeToAndThen(0, 20, () => {
          audio.pause();
          setState((s) => ({ ...s, isPlaying: false }));
        });
      } else {
        audio.pause();
        setState((s) => ({ ...s, isPlaying: false }));
      }
    } else {
      setState((s) => (s.isPlaying ? { ...s, isPlaying: false } : s));
    }
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
  }, [getAudio]);

  const prepareAudio = useCallback(() => {
    const eq = ensureEq();
    eq.resume();
  }, [ensureEq]);

  const ensureAudibleForAlarm = useCallback(() => {
    const nextVol = volumeRef.current < 0.2 ? 0.75 : volumeRef.current;
    volumeRef.current = nextVol;
    mutedRef.current = false;
    applyVolumeSmooth(nextVol, false);
    setState((s) => ({ ...s, volume: nextVol, muted: false }));
  }, [applyVolumeSmooth]);

  const next = useCallback(
    (userInitiated = true) => {
      const queue = queueRef.current;
      if (queue.length === 0) return;
      let idx: number;
      if (shuffleRef.current && queue.length > 1) {
        do {
          idx = Math.floor(Math.random() * queue.length);
        } while (idx === indexRef.current);
      } else {
        idx = indexRef.current + 1;
        if (idx >= queue.length) {
          if (repeatRef.current === 'all' || !userInitiated) idx = 0;
          else idx = queue.length - 1;
        }
      }
      if (!userInitiated && repeatRef.current === 'off' && indexRef.current === queue.length - 1) {
        const audio = getAudio();
        const eq = eqRef.current;
        if (eq && eq.isReady()) {
          eq.fadeToAndThen(0, 20, () => {
            audio.pause();
            setState((s) => ({ ...s, isPlaying: false }));
          });
        } else {
          audio.pause();
          setState((s) => ({ ...s, isPlaying: false }));
        }
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        return;
      }
      void playIndex(idx);
    },
    [getAudio, playIndex]
  );

  const prev = useCallback(() => {
    const queue = queueRef.current;
    if (queue.length === 0) return;
    const audio = getAudio();
    if (audio.currentTime > 3) {
      const eq = eqRef.current;
      if (eq && eq.isReady() && !audio.paused) {
        const targetVol = mutedRef.current ? 0 : volumeRef.current;
        eq.fadeToAndThen(0, 15, () => {
          audio.currentTime = 0;
          eq.setMasterVolume(targetVol, 0.018);
        });
      } else {
        audio.currentTime = 0;
      }
      return;
    }
    let idx = indexRef.current - 1;
    if (idx < 0) idx = queue.length - 1;
    void playIndex(idx);
  }, [getAudio, playIndex]);

  const seek = useCallback(
    (time: number) => {
      const audio = getAudio();
      if (!Number.isFinite(audio.duration)) return;
      const clamped = Math.max(0, Math.min(time, audio.duration));
      const eq = eqRef.current;
      if (eq && eq.isReady() && !audio.paused) {
        const targetVol = mutedRef.current ? 0 : volumeRef.current;
        eq.setMasterVolume(0, 0.006);
        audio.currentTime = clamped;
        window.setTimeout(() => {
          eq.setMasterVolume(targetVol, 0.018);
        }, 16);
      } else {
        audio.currentTime = clamped;
      }
      setState((s) => ({ ...s, currentTime: clamped }));
    },
    [getAudio]
  );

  const setVolume = useCallback(
    (value: number) => {
      volumeRef.current = Math.max(0, Math.min(1, value));
      mutedRef.current = false;
      applyVolumeSmooth(volumeRef.current, false);
      setState((s) => ({ ...s, volume: volumeRef.current, muted: false }));
    },
    [applyVolumeSmooth]
  );

  const toggleMute = useCallback(() => {
    mutedRef.current = !mutedRef.current;
    applyVolumeSmooth(volumeRef.current, mutedRef.current);
    setState((s) => ({ ...s, muted: mutedRef.current }));
  }, [applyVolumeSmooth]);

  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    const nextMode = order[(order.indexOf(repeatRef.current) + 1) % order.length];
    repeatRef.current = nextMode;
    setRepeatState(nextMode);
  }, []);

  const toggleShuffle = useCallback(() => {
    shuffleRef.current = !shuffleRef.current;
    setShuffleState(shuffleRef.current);
  }, []);

  const clearSleepTimer = useCallback(() => {
    if (sleepIntervalRef.current != null) {
      window.clearInterval(sleepIntervalRef.current);
      sleepIntervalRef.current = null;
    }
    sleepDeadlineRef.current = null;
    sleepEndOfTrackRef.current = false;
    setSleepRemaining(null);
    setSleepEndOfTrack(false);
  }, []);

  const setSleepTimer = useCallback(
    (mode: SleepTimerMode) => {
      if (sleepIntervalRef.current != null) {
        window.clearInterval(sleepIntervalRef.current);
        sleepIntervalRef.current = null;
      }
      sleepEndOfTrackRef.current = false;

      if (mode.type === 'off') {
        sleepDeadlineRef.current = null;
        setSleepRemaining(null);
        setSleepEndOfTrack(false);
        return;
      }

      if (mode.type === 'endOfTrack') {
        sleepDeadlineRef.current = null;
        sleepEndOfTrackRef.current = true;
        setSleepRemaining(null);
        setSleepEndOfTrack(true);
        return;
      }

      const ms = mode.minutes * 60_000;
      sleepDeadlineRef.current = Date.now() + ms;
      setSleepRemaining(mode.minutes * 60);
      sleepIntervalRef.current = window.setInterval(() => {
        const deadline = sleepDeadlineRef.current;
        if (deadline == null) return;
        const remaining = Math.round((deadline - Date.now()) / 1000);
        if (remaining <= 0) {
          clearSleepTimer();
          const audio = getAudio();
          const eq = eqRef.current;
          if (eq && eq.isReady()) {
            eq.fadeToAndThen(0, 25, () => audio.pause());
          } else {
            audio.pause();
          }
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        } else {
          setSleepRemaining(remaining);
        }
      }, 1000);
    },
    [clearSleepTimer, getAudio]
  );

  const applyEq = useCallback(
    (settings: EqSettings) => {
      crossfadeSecRef.current = settings.enabled ? settings.crossfadeSec : 0;
      const eq = ensureEq();
      eq.resume();
      eq.apply(settings);
      pendingEqRef.current = settings;
    },
    [ensureEq]
  );

  useEffect(() => {
    const audio = getAudio();

    const onTime = () => {
      const now = performance.now();
      if (now - lastTimeEmitRef.current < TIME_UPDATE_THROTTLE_MS) return;
      lastTimeEmitRef.current = now;
      const t = audio.currentTime;
      const d = audio.duration || 0;
      // Smooth crossfade out before track ends when enabled in EQ
      const cf = crossfadeSecRef.current;
      if (
        cf > 0 &&
        d > cf + 2 &&
        !sleepEndOfTrackRef.current &&
        repeatRef.current !== 'one' &&
        !crossfadeTriggeredRef.current &&
        d - t <= cf &&
        d - t > 0.2 &&
        !audio.paused
      ) {
        crossfadeTriggeredRef.current = true;
        const eq = eqRef.current;
        if (eq && eq.isReady()) {
          eq.fadeToAndThen(0, Math.min(cf * 1000, (d - t) * 900), () => {
            next(false);
          });
        }
      }
      setState((s) =>
        Math.abs(s.currentTime - t) < 0.08 && s.duration === d
          ? s
          : { ...s, currentTime: t, duration: d }
      );
    };
    const onPlay = () => {
      setState((s) => ({ ...s, isPlaying: true }));
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    };
    const onPause = () => {
      setState((s) => ({ ...s, isPlaying: false }));
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    };
    const onEnded = () => {
      if (sleepEndOfTrackRef.current) {
        clearSleepTimer();
        audio.pause();
        setState((s) => ({ ...s, isPlaying: false }));
        if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
        return;
      }
      if (repeatRef.current === 'one') {
        audio.currentTime = 0;
        void audio.play().catch(() => undefined);
        return;
      }
      next(false);
    };
    const onLoaded = () => {
      setState((s) => ({ ...s, duration: audio.duration || 0 }));
    };

    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('durationchange', onLoaded);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('durationchange', onLoaded);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, [clearSleepTimer, getAudio, next]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => void togglePlay());
      ms.setActionHandler('pause', () => void togglePlay());
      ms.setActionHandler('previoustrack', () => prev());
      ms.setActionHandler('nexttrack', () => next(true));
      ms.setActionHandler('seekbackward', () => seek(getAudio().currentTime - 10));
      ms.setActionHandler('seekforward', () => seek(getAudio().currentTime + 10));
      ms.setActionHandler('seekto', (details) => {
        if (details.seekTime != null) seek(details.seekTime);
      });
    } catch {
      // some actions unsupported on this device
    }
  }, [getAudio, next, prev, seek, togglePlay]);

  return {
    ...state,
    repeat,
    shuffle,
    playTracks,
    playIndex,
    togglePlay,
    pausePlayback,
    prepareAudio,
    ensureAudibleForAlarm,
    next,
    prev,
    seek,
    setVolume,
    toggleMute,
    cycleRepeat,
    toggleShuffle,
    applyEq,
    getAnalyser,
    getInputAnalyser,
    getStereoAnalysers,
    getDynamicsReduction,
    sleepRemaining,
    sleepEndOfTrack,
    setSleepTimer,
    queue: queueRef,
  };
}
