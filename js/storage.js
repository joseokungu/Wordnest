// storage.js - everything that reads/writes localStorage
import { todayISO } from "./utils.js";

const WORDS_KEY = "wordnest_words";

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

// ---- Stats and quiz history (Step 7) ----
const STATS_KEY = "wordnest_stats";

export function getStats() {
  try {
    const stats = JSON.parse(localStorage.getItem(STATS_KEY)) || {};
    return { quizHistory: [], dailyCounts: {}, ...stats };
  } catch {
    return { quizHistory: [], dailyCounts: {} };
  }
}

export function addQuizResult({ score, total }) {
  const stats = getStats();
  stats.quizHistory.push({ date: todayISO(), score, total });
  stats.quizHistory = stats.quizHistory.slice(-50); // keep the last 50 only
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (error) {
    console.error("Could not save quiz result:", error);
  }
}

// ---- Settings (Step 8: daily goal) ----
export function getSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem("wordnest_settings")) || {};
    return { theme: "light", dailyGoal: 10, ...saved };
  } catch {
    return { theme: "light", dailyGoal: 10 };
  }
}

// ---- Study activity (Step 9): how many cards/questions were answered each day ----
// dailyCounts = { "2026-12-08": 12, "2026-12-09": 5, ... }  (used for the streak and the chart)
export function recordActivity(count = 1) {
  const stats = getStats();
  const today = todayISO();
  stats.dailyCounts[today] = (stats.dailyCounts[today] || 0) + count;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (error) {
    console.error("Could not save activity:", error);
  }
}
