// questions.js - builds quiz questions from saved words (no DOM here)
import { shuffle } from "./utils.js";
import { fetchLookalikes } from "./api.js";

export const QUESTION_TYPES = {
  DEF_TO_WORD: "def-to-word",   // definition shown -> choose the word
  WORD_TO_DEF: "word-to-def",   // word shown -> choose the definition
  FILL_BLANK: "fill-blank",     // sentence with a gap -> type the word
};

const OPTION_COUNT = 4;
const FALLBACK_WORDS = ["happy", "journey", "simple", "borrow", "careful", "promise", "gather", "wander"];
let starterWordsCache = null;

async function loadStarterWords() {
  if (starterWordsCache) return starterWordsCache;
  try {
    const response = await fetch("data/starter-words.json");
    if (!response.ok) throw new Error("Status " + response.status);
    const data = await response.json();
    starterWordsCache = data.map((item) => item.word);
  } catch {
    starterWordsCache = FALLBACK_WORDS;
  }
  return starterWordsCache;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// remove duplicates (ignoring case) and the correct word itself
function uniqueWords(list, excluded) {
  const seen = new Set([excluded.toLowerCase()]);
  const result = [];
  list.forEach((word) => {
    const key = word.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(word);
    }
  });
  return result;
}

// 3 wrong WORDS: saved words first, then Datamuse lookalikes, then starter words
async function getWordDistractors(correctWord, savedWords) {
  const needed = OPTION_COUNT - 1;
  let pool = shuffle(uniqueWords(savedWords.map((w) => w.word), correctWord));

  if (pool.length < needed) {
    try {
      const lookalikes = await fetchLookalikes(correctWord);
      pool = uniqueWords([...pool, ...shuffle(lookalikes)], correctWord);
    } catch (error) {
      console.warn("Datamuse unavailable, using local words:", error);
    }
  }
  if (pool.length < needed) {
    const starters = await loadStarterWords();
    pool = uniqueWords([...pool, ...shuffle(starters)], correctWord);
  }
  return pool.slice(0, needed);
}

// 3 wrong DEFINITIONS (only from other saved words)
function getDefinitionDistractors(item, savedWords) {
  const others = savedWords.filter(
    (w) => w.id !== item.id && w.definition && w.definition !== item.definition
  );
  return shuffle(others).slice(0, OPTION_COUNT - 1).map((w) => w.definition);
}

function makeBlank(word, example) {
  if (!example) return null;
  const pattern = new RegExp(`\\b${escapeRegExp(word)}\\b`, "i");
  return pattern.test(example) ? example.replace(pattern, "_____") : null;
}

async function buildOne(item, savedWords, types) {
  const feasible = [];

  if (types.includes(QUESTION_TYPES.DEF_TO_WORD) && item.definition) {
    feasible.push(QUESTION_TYPES.DEF_TO_WORD);
  }
  if (
    types.includes(QUESTION_TYPES.WORD_TO_DEF) &&
    item.definition &&
    getDefinitionDistractors(item, savedWords).length >= OPTION_COUNT - 1
  ) {
    feasible.push(QUESTION_TYPES.WORD_TO_DEF);
  }
  if (types.includes(QUESTION_TYPES.FILL_BLANK) && makeBlank(item.word, item.example)) {
    feasible.push(QUESTION_TYPES.FILL_BLANK);
  }

  // The chosen types did not fit this word: fall back to the simplest type
  let type = feasible.length ? shuffle(feasible)[0] : item.definition ? QUESTION_TYPES.DEF_TO_WORD : null;
  if (!type) return null;

  const base = { type, wordId: item.id, word: item.word, definition: item.definition };

  if (type === QUESTION_TYPES.DEF_TO_WORD) {
    const wrong = await getWordDistractors(item.word, savedWords);
    return { ...base, prompt: item.definition, options: shuffle([item.word, ...wrong]), answer: item.word };
  }
  if (type === QUESTION_TYPES.WORD_TO_DEF) {
    const wrong = getDefinitionDistractors(item, savedWords);
    return { ...base, prompt: item.word, options: shuffle([item.definition, ...wrong]), answer: item.definition };
  }
  return {
    ...base,
    prompt: makeBlank(item.word, item.example),
    hint: `Starts with "${item.word[0]}"${item.partOfSpeech ? ` · ${item.partOfSpeech}` : ""}`,
    answer: item.word,
  };
}

/**
 * savedWords = ALL saved words (used for wrong options)
 * deck       = the words to be tested
 * options    = { count: 10, types: [QUESTION_TYPES.DEF_TO_WORD, ...] }
 */
export async function buildQuestions(savedWords, deck, { count = 10, types }) {
  const chosen = shuffle(deck).slice(0, count);
  const questions = await Promise.all(chosen.map((item) => buildOne(item, savedWords, types)));
  return questions.filter(Boolean);
}
