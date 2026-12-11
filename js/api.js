// api.js - talks to the Free Dictionary API
// Docs: https://dictionaryapi.dev/
// Example URL: https://api.dictionaryapi.dev/api/v2/entries/en/hello

import { getCachedEntry, cacheEntry } from "./storage.js";

const DICTIONARY_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

/**
 * YOUR JOB: write this function.
 *
 * Goal: return a clean word object for `word`,
 *       or return null if the word does not exist.
 *
 * Steps:
 *  1. Build the URL: DICTIONARY_URL + encodeURIComponent(word.toLowerCase())
 *  2. Use `await fetch(url)` to get the response
 *  3. If response.status === 404  ->  return null   (word not found)
 *  4. If !response.ok             ->  throw new Error("Server error: " + response.status)
 *  5. Read the JSON: `const data = await response.json()`
 *     (the API returns an ARRAY, so use data[0])
 *  6. Return normalizeEntry(data[0])
 *
 * Do not forget: the function must be `async`.
 * Network errors (no internet) are handled in word.js with try/catch.
 */
export async function fetchDefinition(word) {
  const url = DICTIONARY_URL + encodeURIComponent(word.toLowerCase());

  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    // no connection: use the saved copy of a word searched before, if we have one
    const cached = getCachedEntry(word);
    if (cached) return { ...cached, offline: true };
    throw error;
  }

  if (response.status === 404) return null; // word not found
  if (!response.ok) throw new Error("Server error: " + response.status);

  const data = await response.json(); // the API returns an array
  const entry = normalizeEntry(data[0]);
  cacheEntry(word, entry);
  return entry;
}

/**
 * Given: turns the big API object into a small, simple one.
 * We store this shape in localStorage later.
 */
export function normalizeEntry(entry) {
  const phonetics = entry.phonetics || [];

  return {
    word: entry.word,
    phonetic: entry.phonetic || phonetics.find((p) => p.text)?.text || "",
    audioUrl: phonetics.find((p) => p.audio)?.audio || "",
    meanings: (entry.meanings || []).map((meaning) => ({
      partOfSpeech: meaning.partOfSpeech,
      definitions: meaning.definitions.slice(0, 3).map((d) => ({
        definition: d.definition,
        example: d.example || "",
      })),
      synonyms: (meaning.synonyms || []).slice(0, 3),
    })),
  };
}

// ---------------------------------------------------------------
// Datamuse API (Step 4) - docs: https://www.datamuse.com/api/
// Autocomplete example: https://api.datamuse.com/sug?s=resil&max=6
// It returns an array like: [{ "word": "resilient", "score": 3021 }, ...]
// ---------------------------------------------------------------
const DATAMUSE_URL = "https://api.datamuse.com";

/**
 * YOUR JOB: write this function.
 *
 * Goal: given the beginning of a word (prefix), return an array of
 *       suggested words as plain strings, e.g. ["resilient", "resilience"].
 *
 * Hints:
 *  - URL: `${DATAMUSE_URL}/sug?s=${encodeURIComponent(prefix)}&max=6`
 *  - Same pattern as fetchDefinition: fetch -> check response.ok -> json
 *  - If !response.ok, throw an Error
 *  - The JSON is an array of objects. You only need the `word` of each one.
 *    Use .map() to turn [{word, score}, ...] into [word, ...]
 */
export async function fetchSuggestions(prefix) {
  // Temporary line so the site keeps working. Replace it with your code.
  return [];
}

/**
 * Given: "Did you mean...?" suggestions for a misspelled word.
 * sp= means "spelled like". Example: sp=resilent -> resilient
 */
export async function fetchSimilarSpelling(word) {
  const response = await fetch(`${DATAMUSE_URL}/words?sp=${encodeURIComponent(word)}&max=5`);
  if (!response.ok) throw new Error("Server error: " + response.status);
  const data = await response.json();
  return data.map((item) => item.word);
}

/**
 * Words that start with the same two letters (Step 7: quiz distractors).
 * Example: "resilient" -> re* -> ["read", "real", "reason", ...]
 * We do NOT use Datamuse "means like" (ml=) here, because synonyms
 * could also be correct answers and confuse the learner.
 */
export async function fetchLookalikes(word) {
  const prefix = word.slice(0, 2).toLowerCase();
  const response = await fetch(`${DATAMUSE_URL}/words?sp=${encodeURIComponent(prefix)}*&max=20`);
  if (!response.ok) throw new Error("Server error: " + response.status);
  const data = await response.json();
  return data.map((item) => item.word).filter((w) => /^[a-z]{4,}$/i.test(w));
}
