// storage.js - everything that reads/writes localStorage
const WORDS_KEY = "wordnest_words";

function todayISO() {
  return new Date().toISOString().slice(0, 10); // "2026-12-05"
}

export function getWords() {
  try {
    return JSON.parse(localStorage.getItem(WORDS_KEY)) || [];
  } catch {
    return []; // corrupted data: start clean instead of crashing
  }
}

function saveWords(words) {
  try {
    localStorage.setItem(WORDS_KEY, JSON.stringify(words));
    return true;
  } catch (error) {
    console.error("Could not save words:", error);
    return false;
  }
}

export function isSaved(word) {
  return getWords().some((w) => w.word.toLowerCase() === word.toLowerCase());
}

// entry = the object returned by fetchDefinition()
export function addWord(entry) {
  if (isSaved(entry.word)) return { added: false, reason: "duplicate" };

  const meaning = entry.meanings[0];
  const firstDefinition = meaning?.definitions[0];

  const newWord = {
    id: Date.now().toString(),
    word: entry.word,
    phonetic: entry.phonetic,
    audioUrl: entry.audioUrl,
    partOfSpeech: meaning?.partOfSpeech || "",
    definition: firstDefinition?.definition || "",
    example: firstDefinition?.example || "",
    note: "",
    category: "General",
    status: "new",       // new -> learning -> mastered
    level: 0,            // spaced repetition level (Step 6)
    nextReview: todayISO(),
    dateAdded: todayISO(),
  };

  const words = getWords();
  words.push(newWord);
  const ok = saveWords(words);
  return { added: ok, reason: ok ? "" : "storage" };
}

export function updateWord(id, changes) {
  const words = getWords().map((w) => (w.id === id ? { ...w, ...changes } : w));
  saveWords(words);
}

export function removeWord(id) {
  saveWords(getWords().filter((w) => w.id !== id));
}

// ---- Custom categories (Step 5) ----
const CATEGORIES_KEY = "wordnest_categories";

export function getCustomCategories() {
  try {
    return JSON.parse(localStorage.getItem(CATEGORIES_KEY)) || [];
  } catch {
    return [];
  }
}

export function addCustomCategory(name) {
  const list = getCustomCategories();
  list.push(name);
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(list));
  } catch (error) {
    console.error("Could not save category:", error);
  }
}
