import { useState, useEffect } from 'react';

/**
 * Debounces a rapidly-changing value.
 *
 * The returned value will only update after `delay` ms of inactivity.
 *
 * @template T
 * @param {T} value      — The value to debounce.
 * @param {number} [delay=300] — Debounce delay in milliseconds.
 * @returns {T}          — The debounced value.
 *
 * @example
 * const [search, setSearch] = useState('');
 * const debouncedSearch = useDebounce(search, 400);
 *
 * useEffect(() => {
 *   // Will only fire 400 ms after the user stops typing
 *   fetchResults(debouncedSearch);
 * }, [debouncedSearch]);
 */
export default function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    // Set a timeout to update the debounced value
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    // Clear the timeout if value or delay changes (or on unmount)
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}
