// backup.js - build and check backup files (never trust an imported file!)
import { todayISO } from "./utils.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES = ["new", "learning", "mastered"];
const THEMES = ["light", "dark", "system"];
const GOALS = [5, 10, 15, 20];
const DEFAULT_CATEGORIES = ["General", "Daily Life", "Work", "School", "Travel", "Emotions"];

const text = (value, max = 500) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const goodDate = (value) => (typeof value === "string" && DATE_RE.test(value) ? value : null);

export function backupFileName(date = todayISO()) {
  return `wordnest-backup-${date}.json`;
}

export function buildBackup(data) {
  return { app: "WordNest", version: 1, exportedAt: new Date().toISOString(), data };
}

function cleanWords(list) {
  const usedIds = new Set();
  const words = [];
  list.forEach((raw, i) => {
    if (!raw || typeof raw !== "object" || !text(raw.word, 80)) return; // skip broken entries

    let id = text(String(raw.id ?? ""), 40);
    if (!id || usedIds.has(id)) id = `${Date.now()}${i}`;
    usedIds.add(id);

    const level = Number.isFinite(raw.level) ? Math.min(5, Math.max(0, Math.round(raw.level))) : 0;
    words.push({
      id,
      word: text(raw.word, 80),
      phonetic: text(raw.phonetic, 80),
      audioUrl: typeof raw.audioUrl === "string" && raw.audioUrl.startsWith("https://") ? raw.audioUrl.slice(0, 500) : "",
      partOfSpeech: text(raw.partOfSpeech, 40),
      definition: text(raw.definition, 600),
      example: text(raw.example, 400),
      note: text(raw.note, 400),
      category: text(raw.category, 24) || "General",
      status: STATUSES.includes(raw.status) ? raw.status : "new",
      level,
      nextReview: goodDate(raw.nextReview) || todayISO(),
      dateAdded: goodDate(raw.dateAdded) || todayISO(),
    });
  });
  return words;
}

function cleanCategories(list, words) {
  const names = new Set();
  const all = [...(Array.isArray(list) ? list : []), ...words.map((w) => w.category)];
  all.forEach((name) => {
    const clean = text(name, 24);
    if (clean && !DEFAULT_CATEGORIES.some((d) => d.toLowerCase() === clean.toLowerCase())) names.add(clean);
  });
  return [...names].slice(0, 50);
}

function cleanStats(stats) {
  const source = stats && typeof stats === "object" ? stats : {};
  const history = (Array.isArray(source.quizHistory) ? source.quizHistory : [])
    .filter((q) => q && goodDate(q.date) && Number.isFinite(q.score) && Number.isFinite(q.total) && q.total > 0 && q.score >= 0 && q.score <= q.total)
    .map((q) => ({ date: q.date, score: Math.round(q.score), total: Math.round(q.total) }))
    .slice(-50);

  const dailyCounts = {};
  Object.entries(source.dailyCounts && typeof source.dailyCounts === "object" ? source.dailyCounts : {}).forEach(([date, count]) => {
    if (goodDate(date) && Number.isFinite(count) && count > 0) dailyCounts[date] = Math.round(count);
  });
  return { quizHistory: history, dailyCounts };
}

function cleanSettings(settings) {
  const source = settings && typeof settings === "object" ? settings : {};
  return {
    theme: THEMES.includes(source.theme) ? source.theme : "light",
    dailyGoal: GOALS.includes(source.dailyGoal) ? source.dailyGoal : 10,
    autoplayAudio: source.autoplayAudio === true,
    translationLang: ["off", "fr", "sw"].includes(source.translationLang) ? source.translationLang : "off",
  };
}

// Returns { ok: true, data, counts } or { ok: false, error }
export function parseBackup(jsonText) {
  let backup;
  try {
    backup = JSON.parse(jsonText);
  } catch {
    return { ok: false, error: "This file is not valid JSON. Choose a WordNest backup file." };
  }
  if (!backup || backup.app !== "WordNest" || typeof backup.data !== "object" || backup.data === null) {
    return { ok: false, error: "This file is not a WordNest backup." };
  }
  if (!Array.isArray(backup.data.words)) {
    return { ok: false, error: "The backup has no list of words." };
  }

  const words = cleanWords(backup.data.words);
  const data = {
    words,
    categories: cleanCategories(backup.data.categories, words),
    stats: cleanStats(backup.data.stats),
    settings: cleanSettings(backup.data.settings),
  };
  return {
    ok: true,
    data,
    counts: { words: words.length, skipped: backup.data.words.length - words.length },
  };
}
