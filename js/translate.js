// translate.js - optional translation suggestions (MyMemory, free, no key)
// Docs: https://mymemory.translated.net/doc/spec.php
import { getCachedTranslation, cacheTranslation } from "./storage.js";

const API_URL = "https://api.mymemory.translated.net/get";
export const LANGUAGES = { fr: "French", sw: "Swahili" };

export function mergeNote(oldNote, addition) {
  if (!oldNote) return addition;
  if (oldNote.toLowerCase().includes(addition.toLowerCase())) return oldNote;
  return `${oldNote}; ${addition}`;
}

// API answer -> up to 3 clean suggestions (best first)
export function parseTranslation(data, original) {
  if (Number(data?.responseStatus) === 429) throw new Error("The free translation limit for today is reached. Try again tomorrow.");

  const mainText = data?.responseData?.translatedText;
  if (typeof mainText === "string" && /MYMEMORY WARNING/i.test(mainText)) {
    throw new Error("The free translation limit for today is reached. Try again tomorrow.");
  }

  const suggestions = [];
  const seen = new Set();
  const add = (value) => {
    if (typeof value !== "string") return;
    let text = value.replace(/\s+/g, " ").trim();
    if (!text || text.length > 40 || /MYMEMORY/i.test(text)) return;
    if (text.toLowerCase() === original.toLowerCase()) return; // not translated
    // the service sometimes answers in CAPITALS
    if (text === text.toUpperCase() && text !== text.toLowerCase() && original !== original.toUpperCase()) {
      text = text.toLowerCase();
    }
    if (seen.has(text.toLowerCase())) return;
    seen.add(text.toLowerCase());
    suggestions.push(text);
  };

  add(mainText);
  (Array.isArray(data?.matches) ? data.matches : [])
    .filter((m) => m && typeof m.translation === "string")
    .sort((a, b) => (Number(b.match) || 0) - (Number(a.match) || 0))
    .forEach((m) => add(m.translation));

  return suggestions.slice(0, 3);
}

// "resilient", "fr" -> ["résilient", "élastique"]
export async function translateWord(word, lang) {
  if (!LANGUAGES[lang]) return [];
  const cached = getCachedTranslation(word, lang);
  if (cached) return cached;

  let response;
  try {
    response = await fetch(`${API_URL}?q=${encodeURIComponent(word)}&langpair=${encodeURIComponent("en|" + lang)}`);
  } catch {
    throw new Error("Translations need an internet connection.");
  }
  if (!response.ok) throw new Error("The translation service is not available right now.");

  let suggestions;
  try {
    suggestions = parseTranslation(await response.json(), word);
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("The translation service is not available right now.");
    throw error;
  }
  if (suggestions.length) cacheTranslation(word, lang, suggestions);
  return suggestions;
}
