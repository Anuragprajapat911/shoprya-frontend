import { useState, useEffect, useRef } from 'react';

/**
 * Detects the current scroll direction.
 *
 * @param {number} [threshold=5] — Minimum scroll distance (px) to register a direction change.
 * @returns {'up' | 'down' | null} — Current scroll direction, or null on first render.
 *
 * @example
 * const direction = useScrollDirection();
 * // direction === 'up' when scrolling up, 'down' when scrolling down
 */
export default function useScrollDirection(threshold = 5) {
  const [scrollDirection, setScrollDirection] = useState(null);
  const lastScrollY = useRef(0);
  const ticking = useRef(false);

  useEffect(() => {
    // Capture the initial scroll position
    lastScrollY.current = window.scrollY;

    const updateDirection = () => {
      const currentScrollY = window.scrollY;
      const diff = currentScrollY - lastScrollY.current;

      // Only register a direction change if the scroll distance exceeds the threshold
      if (Math.abs(diff) >= threshold) {
        const nextDirection = diff > 0 ? 'down' : 'up';

        setScrollDirection((prev) => (prev !== nextDirection ? nextDirection : prev));
        lastScrollY.current = currentScrollY > 0 ? currentScrollY : 0;
      }

      ticking.current = false;
    };

    const onScroll = () => {
      if (!ticking.current) {
        window.requestAnimationFrame(updateDirection);
        ticking.current = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [threshold]);

  return scrollDirection;
}
