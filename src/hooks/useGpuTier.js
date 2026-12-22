import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'npp-low-power';
const EVENT_NAME = 'npp:power-mode-change';

function readStoredLowPower() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

let cachedTier = null;
let tierPromise = null;

async function resolveGpuTier() {
  if (cachedTier !== null) return cachedTier;
  if (!tierPromise) {
    tierPromise = import('@pmndrs/detect-gpu')
      .then(({ getGPUTier }) =>
        getGPUTier({
          benchmarksURL: '/benchmarks',
          failIfMajorPerformanceCaveat: false,
        })
      )
      .then((res) => {
        cachedTier = typeof res?.tier === 'number' ? res.tier : 2;
        return cachedTier;
      })
      .catch(() => {
        // Conservative fallback when benchmark lookup is unavailable
        cachedTier = 2;
        return cachedTier;
      });
  }
  return tierPromise;
}

/**
 * Classifies the client GPU tier using local @pmndrs/detect-gpu benchmarks,
 * monitors prefers-reduced-motion and manual Low-Power overrides, and exposes
 * effectiveQuality: 'static' | 'lite' | 'full'.
 */
export function useGpuTier() {
  const [tier, setTier] = useState(() => (cachedTier !== null ? cachedTier : 2));
  const [isReducedMotion, setIsReducedMotion] = useState(() =>
    typeof window === 'undefined'
      ? false
      : window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [isLowPower, setIsLowPowerState] = useState(readStoredLowPower);
  const [downgraded, setDowngraded] = useState(false);

  useEffect(() => {
    let alive = true;
    resolveGpuTier().then((resolved) => {
      if (alive) setTier(resolved);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setIsReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    const onPowerChange = (e) => {
      if (typeof e?.detail === 'boolean') {
        setIsLowPowerState(e.detail);
      } else {
        setIsLowPowerState(readStoredLowPower());
      }
    };
    window.addEventListener(EVENT_NAME, onPowerChange);
    return () => window.removeEventListener(EVENT_NAME, onPowerChange);
  }, []);

  const setLowPower = useCallback((next) => {
    const val = Boolean(next);
    setIsLowPowerState(val);
    try {
      window.localStorage.setItem(STORAGE_KEY, val ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: val }));
  }, []);

  const reportSlowFrames = useCallback(() => {
    setDowngraded(true);
  }, []);

  let effectiveQuality = 'full';
  if (isReducedMotion || isLowPower || tier === 0) {
    effectiveQuality = 'static';
  } else if (tier === 1 || downgraded) {
    effectiveQuality = 'lite';
  }

  return {
    tier,
    isReducedMotion,
    isLowPower,
    setLowPower,
    reportSlowFrames,
    effectiveQuality,
  };
}
