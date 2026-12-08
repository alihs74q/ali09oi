import React, { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';

interface ChillMoodContextType {
  isChill: boolean;
  toggleChillMood: () => void;
  audioState: 'idle' | 'playing' | 'paused';
}

const ChillMoodContext = createContext<ChillMoodContextType | undefined>(undefined);

const AUDIO_SRC = '/audio/oliva-chill-mood.mp3';
const TARGET_VOLUME = 0.22; // In required range: 0.15–0.25
const FADE_IN_DURATION_MS = 750; // In required range: 500–900ms
const FADE_OUT_DURATION_MS = 450; // In required range: 300–700ms

export const ChillMoodProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isChill, setIsChill] = useState<boolean>(false);
  const [audioState, setAudioState] = useState<'idle' | 'playing' | 'paused'>('idle');

  // Single reusable audio element reference - never recreated on render
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRafRef = useRef<number>(0);
  const isChillRef = useRef<boolean>(false);
  const wasPlayingBeforeHiddenRef = useRef<boolean>(false);

  // Keep ref synchronized with state for callbacks/listeners
  useEffect(() => {
    isChillRef.current = isChill;
  }, [isChill]);

  // Check prefers-reduced-motion
  const getIsReducedMotion = useCallback(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  // Cancel any running volume animation frame
  const cancelFade = useCallback(() => {
    if (fadeRafRef.current) {
      cancelAnimationFrame(fadeRafRef.current);
      fadeRafRef.current = 0;
    }
  }, []);

  // Smooth fade-in without infinite loops
  const fadeIn = useCallback((audio: HTMLAudioElement) => {
    cancelFade();
    const reducedMotion = getIsReducedMotion();
    const duration = reducedMotion ? 80 : FADE_IN_DURATION_MS;
    const startVolume = audio.volume;
    const startTime = performance.now();

    // Start playback if paused
    if (audio.paused) {
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setAudioState('playing');
          })
          .catch(() => {
            // Silently handle autoplay / permission policy restrictions
            setAudioState('paused');
          });
      }
    } else {
      setAudioState('playing');
    }

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Smooth ease-out quad curve
      const ease = 1 - Math.pow(1 - progress, 2);
      const newVol = Math.min(TARGET_VOLUME, startVolume + (TARGET_VOLUME - startVolume) * ease);
      audio.volume = Math.max(0, Math.min(1, newVol));

      if (progress < 1 && isChillRef.current) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        if (isChillRef.current) {
          audio.volume = TARGET_VOLUME;
        }
        fadeRafRef.current = 0;
      }
    };

    fadeRafRef.current = requestAnimationFrame(step);
  }, [cancelFade, getIsReducedMotion]);

  // Smooth fade-out without infinite loops
  const fadeOut = useCallback((audio: HTMLAudioElement) => {
    cancelFade();
    const reducedMotion = getIsReducedMotion();
    const duration = reducedMotion ? 80 : FADE_OUT_DURATION_MS;
    const startVolume = audio.volume;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Smooth ease-in curve
      const ease = progress * progress;
      const newVol = Math.max(0, startVolume - startVolume * ease);
      audio.volume = Math.max(0, Math.min(1, newVol));

      if (progress < 1 && !isChillRef.current) {
        fadeRafRef.current = requestAnimationFrame(step);
      } else {
        audio.volume = 0;
        audio.pause();
        setAudioState('paused');
        fadeRafRef.current = 0;
      }
    };

    fadeRafRef.current = requestAnimationFrame(step);
  }, [cancelFade, getIsReducedMotion]);

  // Lazily get or initialize the single audio instance only upon explicit user click
  const getOrCreateAudio = useCallback(() => {
    if (!audioRef.current) {
      const audio = new Audio();
      audio.src = AUDIO_SRC;
      audio.preload = 'none'; // strictly required: zero initial download
      audio.loop = true;
      audio.volume = 0;
      audioRef.current = audio;
    }
    return audioRef.current;
  }, []);

  const toggleChillMood = useCallback(() => {
    const nextState = !isChillRef.current;
    isChillRef.current = nextState;
    setIsChill(nextState);

    const audio = getOrCreateAudio();

    if (nextState) {
      fadeIn(audio);
    } else {
      fadeOut(audio);
    }
  }, [getOrCreateAudio, fadeIn, fadeOut]);

  // Pause audio when browser tab is hidden, resume when visible if still in chill mood
  useEffect(() => {
    const handleVisibilityChange = () => {
      const audio = audioRef.current;
      if (!audio) return;

      if (document.visibilityState === 'hidden') {
        if (!audio.paused && isChillRef.current) {
          wasPlayingBeforeHiddenRef.current = true;
          cancelFade();
          audio.pause();
          setAudioState('paused');
        } else {
          wasPlayingBeforeHiddenRef.current = false;
        }
      } else if (document.visibilityState === 'visible') {
        if (wasPlayingBeforeHiddenRef.current && isChillRef.current) {
          fadeIn(audio);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [cancelFade, fadeIn]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelFade();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, [cancelFade]);

  return (
    <ChillMoodContext.Provider value={{ isChill, toggleChillMood, audioState }}>
      {children}
    </ChillMoodContext.Provider>
  );
};

export const useChillMood = (): ChillMoodContextType => {
  const context = useContext(ChillMoodContext);
  if (!context) {
    throw new Error('useChillMood must be used within a ChillMoodProvider');
  }
  return context;
};
