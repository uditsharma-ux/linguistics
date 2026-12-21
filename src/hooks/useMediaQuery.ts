import { useCallback, useSyncExternalStore } from 'react';

/** Mobile tier: tabbed layout at or below 768px. */
export const MOBILE_QUERY = '(max-width: 768px)';
/** Desktop tier: ≥1024px. Tablet is everything between mobile and desktop. */
export const DESKTOP_QUERY = '(min-width: 1024px)';

const hasMatchMedia = (): boolean =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function';

/**
 * Returns whether the given CSS media query currently matches, and re-renders
 * when that changes. Returns `false` where `matchMedia` is unavailable (SSR).
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!hasMatchMedia()) return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    [query],
  );

  const getSnapshot = () => (hasMatchMedia() ? window.matchMedia(query).matches : false);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/** Convenience wrapper for the mobile breakpoint (max-width: 768px). */
export const useIsMobile = (): boolean => useMediaQuery(MOBILE_QUERY);

export default useMediaQuery;
