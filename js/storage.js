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
export function addWord(entry, extra = {}) {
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
    note: (extra.note || "").slice(0, 400),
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
    return { theme: "light", dailyGoal: 10, autoplayAudio: false, translationLang: "off", ...saved };
  } catch {
    return { theme: "light", dailyGoal: 10, autoplayAudio: false, translationLang: "off" };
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

// merge new values into the saved settings: saveSettings({ dailyGoal: 20 })
export function saveSettings(changes) {
  const next = { ...getSettings(), ...changes };
  try {
    localStorage.setItem("wordnest_settings", JSON.stringify(next));
    return true;
  } catch (error) {
    console.error("Could not save settings:", error);
    return false;
  }
}

// ---- Backup, restore and reset (Step 10) ----
const DATA_KEYS = ["wordnest_words", "wordnest_stats", "wordnest_settings", "wordnest_categories"];
const TEMP_KEYS = ["wordnest_cache", "wordnest_daily", "wordnest_translations"];

export function exportAllData() {
  return {
    words: getWords(),
    categories: getCustomCategories(),
    stats: getStats(),
    settings: getSettings(),
  };
}

// Replaces everything. If the browser refuses (storage full), the old data is restored.
export function replaceAllData({ words, categories, stats, settings }) {
  const entries = {
    wordnest_words: JSON.stringify(words),
    wordnest_categories: JSON.stringify(categories),
    wordnest_stats: JSON.stringify(stats),
    wordnest_settings: JSON.stringify(settings),
  };
  const previous = Object.fromEntries(DATA_KEYS.map((key) => [key, localStorage.getItem(key)]));
  try {
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
    TEMP_KEYS.forEach((key) => localStorage.removeItem(key));
    return true;
  } catch (error) {
    console.error("Import failed, restoring old data:", error);
    DATA_KEYS.forEach((key) => {
      if (previous[key] === null) localStorage.removeItem(key);
      else localStorage.setItem(key, previous[key]);
    });
    return false;
  }
}

export function clearAllData() {
  [...DATA_KEYS, ...TEMP_KEYS].forEach((key) => localStorage.removeItem(key));
}

// Approximate size (in bytes) of everything WordNest keeps in this browser
export function getStorageSize() {
  return [...DATA_KEYS, ...TEMP_KEYS].reduce((total, key) => {
    const value = localStorage.getItem(key);
    return total + (value ? new Blob([value]).size : 0);
  }, 0);
}

// ---- Dictionary cache (Step 12): last searched words, for offline lookups ----
const CACHE_KEY = "wordnest_cache";
const CACHE_LIMIT = 50;

export function getCachedEntry(word) {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    return cache[word.toLowerCase()]?.entry || null;
  } catch {
    return null;
  }
}

export function cacheEntry(word, entry) {
  try {
    const cache = JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
    cache[word.toLowerCase()] = { entry, time: Date.now() };

    const keys = Object.keys(cache);
    if (keys.length > CACHE_LIMIT) {
      keys
        .sort((a, b) => cache[a].time - cache[b].time) // oldest first
        .slice(0, keys.length - CACHE_LIMIT)
        .forEach((key) => delete cache[key]);
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.warn("Could not cache the word:", error);
  }
}

// ---- Step 13: translation cache and bulk import ----
const TRANSLATIONS_KEY = "wordnest_translations";
const TRANSLATIONS_LIMIT = 100;

export function getCachedTranslation(word, lang) {
  try {
    const cache = JSON.parse(localStorage.getItem(TRANSLATIONS_KEY)) || {};
    return cache[`${lang}:${word.toLowerCase()}`]?.list || null;
  } catch {
    return null;
  }
}

export function cacheTranslation(word, lang, list) {
  try {
    const cache = JSON.parse(localStorage.getItem(TRANSLATIONS_KEY)) || {};
    cache[`${lang}:${word.toLowerCase()}`] = { list, time: Date.now() };
    const keys = Object.keys(cache);
    if (keys.length > TRANSLATIONS_LIMIT) {
      keys
        .sort((a, b) => cache[a].time - cache[b].time)
        .slice(0, keys.length - TRANSLATIONS_LIMIT)
        .forEach((key) => delete cache[key]);
    }
    localStorage.setItem(TRANSLATIONS_KEY, JSON.stringify(cache));
  } catch (error) {
    console.warn("Could not cache the translation:", error);
  }
}

const DEFAULT_CATEGORY_NAMES = ["General", "Daily Life", "Work", "School", "Travel", "Emotions"];

// list = [{ word, note, category, definition, phonetic, audioUrl, partOfSpeech, example }]
// Adds only the words that are not saved yet. One single write to localStorage.
export function addWords(list) {
  const words = getWords();
  const existing = new Set(words.map((w) => w.word.toLowerCase()));
  const today = todayISO();

  const categories = new Map(
    [...DEFAULT_CATEGORY_NAMES, ...getCustomCategories()].map((name) => [name.toLowerCase(), name])
  );
  const newCategories = [];

  let added = 0;
  let duplicates = 0;
  list.forEach((item, i) => {
    const key = item.word.toLowerCase();
    if (existing.has(key)) { duplicates += 1; return; }
    existing.add(key);

    let category = "General";
    const wanted = (item.category || "").trim().slice(0, 24);
    if (wanted) {
      if (!categories.has(wanted.toLowerCase())) {
        categories.set(wanted.toLowerCase(), wanted);
        newCategories.push(wanted);
      }
      category = categories.get(wanted.toLowerCase());
    }

    words.push({
      id: `${Date.now()}${String(i).padStart(3, "0")}`,
      word: item.word,
      phonetic: item.phonetic || "",
      audioUrl: item.audioUrl || "",
      partOfSpeech: item.partOfSpeech || "",
      definition: item.definition || "",
      example: item.example || "",
      note: (item.note || "").slice(0, 400),
      category,
      status: "new",
      level: 0,
      nextReview: today,
      dateAdded: today,
    });
    added += 1;
  });

  const ok = saveWords(words);
  if (ok) newCategories.forEach(addCustomCategory);
  return { added: ok ? added : 0, duplicates, ok };
}
