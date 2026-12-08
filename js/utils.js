// utils.js - small helpers used by several modules

// Wait until the user stops typing for `delay` ms, then run fn once.
export function debounce(fn, delay = 300) {
  let timerId;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}

// Return a NEW array with the same items in random order (Fisher-Yates).
export function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); // random index between 0 and i
    [copy[i], copy[j]] = [copy[j], copy[i]];       // swap
  }
  return copy;
}
