// srs.js - spaced repetition (no DOM here)
//
// Each word has a `level` from 0 to 5 and a `nextReview` date.
//   correct answer -> level + 1 (max 5)   -> review later
//   wrong answer   -> back to level 1     -> review tomorrow
// Days until the next review, by level:
//   1 -> 1 day | 2 -> 2 days | 3 -> 4 days | 4 -> 7 days | 5 -> 14 days
// Level 5 means "mastered".
import { todayISO, addDays, daysBetween } from "./utils.js";

export const MAX_LEVEL = 5;
const INTERVALS = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14 };

export function isDue(word, today = todayISO()) {
  return word.nextReview <= today;
}

// Due words first the most overdue, then the lowest level
export function getDueWords(words, today = todayISO()) {
  return words
    .filter((word) => isDue(word, today))
    .sort((a, b) => a.nextReview.localeCompare(b.nextReview) || (a.level || 0) - (b.level || 0));
}

// Returns the fields to save with updateWord(): { level, nextReview, status }
export function gradeWord(word, correct, today = todayISO()) {
  const current = word.level || 0;
  const level = correct ? Math.min(MAX_LEVEL, current + 1) : 1;
  return {
    level,
    nextReview: addDays(today, INTERVALS[level]),
    status: level >= MAX_LEVEL ? "mastered" : "learning",
  };
}

// "today", "tomorrow", "in 4 days"
export function describeNextReview(nextReview, today = todayISO()) {
  const days = daysBetween(today, nextReview);
  if (days <= 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}
