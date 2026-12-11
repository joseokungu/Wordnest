// wordlist.js - helpers shared by "CSV import" and "shared list" (never trust imported text!)
import { fetchDefinition } from "./api.js";

const WORD_RE = /^\p{L}[\p{L}\p{M}'’ -]{0,79}$/u;

// "  Resilient " -> "resilient"; anything that is not a word -> ""
export function cleanWord(value) {
  if (typeof value !== "string") return "";
  const word = value.replace(/[\u0000-\u001F\u007F]/g, " ").trim().replace(/\s+/g, " ").toLowerCase();
  return WORD_RE.test(word) ? word : "";
}

export function cleanText(value, max = 400) {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/^'(?=[=+\-@])/, "") // remove the guard we add when exporting CSV
    .trim()
    .slice(0, max);
}

// Fills definition, phonetic, audio... of each item (modifies the items).
// Stops quietly if the internet is gone. Returns { notFound, offline }.
export async function enrichWithDefinitions(items, { onProgress } = {}) {
  let next = 0;
  let done = 0;
  let notFound = 0;
  let offline = false;

  async function worker() {
    while (!offline) {
      const index = next++;
      if (index >= items.length) return;
      const item = items[index];

      if (!item.definition) {
        try {
          const entry = await fetchDefinition(item.word);
          if (entry) {
            const meaning = entry.meanings[0];
            const first = meaning?.definitions[0];
            item.phonetic = entry.phonetic;
            item.audioUrl = entry.audioUrl;
            item.partOfSpeech = meaning?.partOfSpeech || "";
            item.definition = first?.definition || "";
            item.example = first?.example || "";
          } else {
            notFound += 1;
          }
        } catch {
          offline = true; // network problem: stop asking
          return;
        }
      }
      done += 1;
      onProgress?.(done, items.length);
    }
  }

  // 4 requests at the same time is polite and fast enough
  await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
  return { notFound, offline };
}
