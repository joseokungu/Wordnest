// progress.js - Progress page: streak, stats, 7-day chart, badges, quiz history
import { getWords, getStats } from "./storage.js";
import { computeStreaks, lastDays, quizAccuracy, computeMetrics } from "./stats.js";
import { loadAchievements, evaluateAchievements } from "./achievements.js";

const $ = (selector) => document.querySelector(selector);

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function renderStats(words, stats) {
  const streaks = computeStreaks(stats.dailyCounts);
  const accuracy = quizAccuracy(stats.quizHistory);

  $("#stat-current-streak").textContent = streaks.current;
  $("#stat-best-streak").textContent = streaks.best;
  $("#stat-saved").textContent = words.length;
  $("#stat-mastered").textContent = words.filter((w) => w.status === "mastered").length;
  $("#stat-accuracy").textContent = accuracy === null ? "–" : `${accuracy}%`;
}

function renderChart(stats) {
  const days = lastDays(stats.dailyCounts, 7);
  const max = Math.max(1, ...days.map((d) => d.count));
  const total = days.reduce((sum, d) => sum + d.count, 0);

  $("#chart-summary").textContent = total
    ? `${total} cards and questions answered in the last 7 days.`
    : "No study activity in the last 7 days. Try flashcards or a quiz!";

  $("#chart").replaceChildren(
    ...days.map((day) => {
      const item = createElement("li", "bar-item");
      item.append(createElement("span", "bar-value", day.count));

      const track = createElement("div", "bar-track");
      const fill = createElement("div", "bar-fill");
      fill.style.height = `${(day.count / max) * 100}%`;
      track.append(fill);
      item.append(track, createElement("span", "bar-label", day.label));
      return item;
    })
  );
}

function renderBadges(badges) {
  const unlocked = badges.filter((b) => b.unlocked).length;
  $("#badge-count").textContent = badges.length ? `${unlocked} of ${badges.length} unlocked` : "";

  if (!badges.length) {
    $("#badge-list").replaceChildren(createElement("p", "", "Badges are not available right now."));
    return;
  }

  $("#badge-list").replaceChildren(
    ...badges.map((badge) => {
      const card = createElement("li", `card badge ${badge.unlocked ? "is-unlocked" : "is-locked"}`);
      card.append(createElement("span", "badge-icon", badge.icon));
      card.append(createElement("h3", "badge-name", badge.name));
      card.append(createElement("p", "badge-description", badge.description));
      card.append(
        createElement(
          "p",
          "badge-status",
          badge.unlocked ? "✓ Unlocked" : `Locked · ${badge.value} / ${badge.target}`
        )
      );
      return card;
    })
  );
}

function renderHistory(stats) {
  const recent = stats.quizHistory.slice(-5).reverse();
  $("#history-empty").hidden = recent.length > 0;
  $("#history-list").replaceChildren(
    ...recent.map((quiz) => {
      const percent = Math.round((quiz.score / quiz.total) * 100);
      return createElement("li", "", `${quiz.date}: ${quiz.score} / ${quiz.total} (${percent}%)`);
    })
  );
}

async function init() {
  const words = getWords();
  const stats = getStats();

  renderStats(words, stats);
  renderChart(stats);
  renderHistory(stats);

  const badges = evaluateAchievements(await loadAchievements(), computeMetrics(words, stats));
  renderBadges(badges);
}

init();
