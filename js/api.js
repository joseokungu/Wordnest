// api.js - talks to the Free Dictionary API
// Docs: https://dictionaryapi.dev/
// Example URL: https://api.dictionaryapi.dev/api/v2/entries/en/hello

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
  throw new Error("fetchDefinition is not written yet");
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
