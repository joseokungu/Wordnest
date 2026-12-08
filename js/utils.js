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

// ---------- Dates (local time, format "YYYY-MM-DD") ----------
function formatDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayISO() {
  return formatDate(new Date());
}

// addDays("2026-12-30", 3) -> "2027-01-02"
export function addDays(isoDate, days) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return formatDate(new Date(year, month - 1, day + days));
}

// daysBetween("2026-12-08", "2026-12-12") -> 4
export function daysBetween(fromISO, toISO) {
  const [y1, m1, d1] = fromISO.split("-").map(Number);
  const [y2, m2, d2] = toISO.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
