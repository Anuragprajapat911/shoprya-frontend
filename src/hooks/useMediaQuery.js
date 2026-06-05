import { useState, useEffect, useCallback } from 'react';

/**
 * Reactively matches a CSS media query.
 *
 * SSR-safe — returns `false` when `window` is unavailable.
 *
 * @param {string} query — A valid CSS media query string, e.g. '(min-width: 768px)'.
 * @returns {boolean}    — `true` when the query currently matches.
 *
 * @example
 * const isDesktop = useMediaQuery('(min-width: 1024px)');
 * const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
 */
export default function useMediaQuery(query) {
  const getMatches = useCallback(() => {
    // SSR guard
    if (typeof window === 'undefined') return false;
    return window.matchMedia(query).matches;
  }, [query]);

  const [matches, setMatches] = useState(getMatches);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQueryList = window.matchMedia(query);

    // Sync immediately in case the value changed between render and effect
    const currentMatch = mediaQueryList.matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMatches(currentMatch);

    // Listen for changes
    const handleChange = (event) => {
      setMatches(event.matches);
    };

    // Modern browsers
    if (mediaQueryList.addEventListener) {
      mediaQueryList.addEventListener('change', handleChange);
    } else {
      // Safari < 14 fallback
      mediaQueryList.addListener(handleChange);
    }

    return () => {
      if (mediaQueryList.removeEventListener) {
        mediaQueryList.removeEventListener('change', handleChange);
      } else {
        mediaQueryList.removeListener(handleChange);
      }
    };
  }, [query]);

  return matches;
}
