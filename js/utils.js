// utils.js - small helpers used by several modules

// Wait until the user stops typing for `delay` ms, then run fn once.
export function debounce(fn, delay = 300) {
  let timerId;
  return (...args) => {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn(...args), delay);
  };
}
