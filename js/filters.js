// filters.js - filter and sort the word bank (pure functions, no DOM)

/**
 * Given. Keeps only the words that match the text, the category and the status.
 * options = { query: "res", category: "Work" or "all", status: "new" or "all" }
 */
export function filterWords(words, { query = "", category = "all", status = "all" } = {}) {
  const q = query.trim().toLowerCase();
  return words.filter((w) => {
    const matchesText = !q || w.word.toLowerCase().includes(q) || w.note.toLowerCase().includes(q);
    const matchesCategory = category === "all" || w.category === category;
    const matchesStatus = status === "all" || w.status === status;
    return matchesText && matchesCategory && matchesStatus;
  });
}

/**
 * YOUR JOB: write this function.
 *
 * Goal: return a NEW sorted array (do not change the original array).
 * mode can be:
 *   "newest"  -> most recently added first
 *   "az"      -> alphabetical A to Z by word
 *   "hardest" -> lowest `level` first (the words you know least)
 *
 * Hints:
 *  - Copy first:  const sorted = [...words];
 *  - Then use sorted.sort((a, b) => ...)  and return sorted
 *  - newest : compare b.dateAdded with a.dateAdded using localeCompare,
 *             and if they are equal compare Number(b.id) - Number(a.id)
 *  - az     : a.word.localeCompare(b.word)
 *  - hardest: a.level - b.level   (if equal, sort A to Z)
 *  - A switch (mode) { case "newest": ... } is a clean way to write it.
 */
export function sortWords(words, mode) {
  // Temporary line so the page keeps working. Replace it with your code.
  return [...words];
}
