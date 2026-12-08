// stats.js - streaks, chart data, accuracy, metrics (no DOM here)
import { addDays, daysBetween, todayISO } from "./utils.js";

// dailyCounts = { "2026-12-08": 12, ... }
// current streak: days in a row ending today (or yesterday, if you have not studied yet today)
// best streak: the longest run of days in a row, ever
export function computeStreaks(dailyCounts, today = todayISO()) {
  const days = Object.keys(dailyCounts)
    .filter((date) => dailyCounts[date] > 0)
    .sort();
  const studied = new Set(days);

  let best = 0;
  let run = 0;
  days.forEach((date, i) => {
    run = i > 0 && daysBetween(days[i - 1], date) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });

  let current = 0;
  let cursor = studied.has(today) ? today : addDays(today, -1);
  while (studied.has(cursor)) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, best };
}

// The last `n` days, oldest first: [{ date, label: "Mon", count }]
export function lastDays(dailyCounts, n = 7, today = todayISO()) {
  const result = [];
  for (let i = n - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const [year, month, day] = date.split("-").map(Number);
    result.push({
      date,
      label: new Date(year, month - 1, day).toLocaleDateString("en-US", { weekday: "short" }),
      count: dailyCounts[date] || 0,
    });
  }
  return result;
}

// Accuracy (%) over the last `limit` quizzes, or null if there is no quiz yet
export function quizAccuracy(history, limit = 10) {
  const recent = history.slice(-limit);
  const total = recent.reduce((sum, quiz) => sum + quiz.total, 0);
  if (!total) return null;
  const score = recent.reduce((sum, quiz) => sum + quiz.score, 0);
  return Math.round((score / total) * 100);
}

// Numbers used by the badges (see data/achievements.json -> "metric")
export function computeMetrics(words, stats, today = todayISO()) {
  const streaks = computeStreaks(stats.dailyCounts, today);
  return {
    saved: words.length,
    mastered: words.filter((w) => w.status === "mastered").length,
    bestStreak: streaks.best,
    quizzes: stats.quizHistory.length,
    perfectQuizzes: stats.quizHistory.filter((q) => q.total >= 5 && q.score === q.total).length,
    totalReviews: Object.values(stats.dailyCounts).reduce((sum, n) => sum + n, 0),
  };
}
