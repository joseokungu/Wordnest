// utils.js - small helpers used by several modules

// Wait until the user stops typing for `delay` ms, then run fn once.
export function debounce(fn, delay = 300) {
  let timerId;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}

/**
 * YOUR JOB: write this function.
 *
 * Goal: return a NEW array with the same items in random order.
 * (Do not change the original array.)
 *
 * Hints (Fisher-Yates shuffle):
 *  1. Copy first:  const copy = [...array];
 *  2. Loop i from copy.length - 1 down to 1
 *  3. Pick a random index j between 0 and i:
 *       const j = Math.floor(Math.random() * (i + 1));
 *  4. Swap copy[i] and copy[j]:
 *       [copy[i], copy[j]] = [copy[j], copy[i]];
 *  5. Return copy
 */
export function shuffle(array) {
  // Temporary line so the page keeps working. Replace it with your code.
  return [...array];
}
