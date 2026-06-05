import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Observes an element's intersection with the viewport (or a custom root).
 *
 * @param {Object}  [options]
 * @param {number|number[]}  [options.threshold=0]     — IntersectionObserver threshold.
 * @param {string}           [options.rootMargin='0px'] — IntersectionObserver rootMargin.
 * @param {Element|null}     [options.root=null]        — IntersectionObserver root.
 * @param {boolean}          [options.triggerOnce=false] — If true, unobserves after first intersection.
 *
 * @returns {[React.RefCallback, boolean, IntersectionObserverEntry|null]}
 *   - `ref`            — Attach to the target element.
 *   - `isIntersecting` — Whether the element is currently (or was) intersecting.
 *   - `entry`          — The latest IntersectionObserverEntry, or null.
 *
 * @example
 * const [ref, isVisible] = useIntersectionObserver({ threshold: 0.2, triggerOnce: true });
 * return <div ref={ref} className={isVisible ? 'anim-reveal' : ''}>Content</div>;
 */
export default function useIntersectionObserver(options = {}) {
  const {
    threshold = 0,
    rootMargin = '0px',
    root = null,
    triggerOnce = false,
  } = options;

  const [isIntersecting, setIsIntersecting] = useState(false);
  const [entry, setEntry] = useState(null);
  const observerRef = useRef(null);
  const elementRef = useRef(null);
  const frozenRef = useRef(false);

  // Cleanup observer
  const disconnect = useCallback(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  }, []);

  // Callback ref so we can observe dynamically-rendered elements
  const ref = useCallback(
    (node) => {
      // If the node is the same element we're already observing, bail
      if (elementRef.current === node) return;

      // Disconnect previous observer
      disconnect();

      elementRef.current = node;

      // If we already triggered and triggerOnce is true, don't re-observe
      if (frozenRef.current) return;

      if (!node) return;

      // SSR guard
      if (typeof IntersectionObserver === 'undefined') return;

      observerRef.current = new IntersectionObserver(
        ([observedEntry]) => {
          setIsIntersecting(observedEntry.isIntersecting);
          setEntry(observedEntry);

          if (observedEntry.isIntersecting && triggerOnce) {
            frozenRef.current = true;
            disconnect();
          }
        },
        { threshold, rootMargin, root }
      );

      observerRef.current.observe(node);
    },
    [threshold, rootMargin, root, triggerOnce, disconnect]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return [ref, isIntersecting, entry];
}
