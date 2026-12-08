// WordNest entry point: theme toggle, search form, home stats
import { getWords, getSettings, getStats } from "./storage.js";
import { getDueWords } from "./srs.js";
import { computeStreaks } from "./stats.js";
import { initWordOfTheDay } from "./daily.js";
import { initAutocomplete } from "./search.js";

const SETTINGS_KEY = "wordnest_settings";

function loadTheme() {
  try {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    return settings.theme || "light";
  } catch {
    return "light";
  }
}

function saveTheme(theme) {
  try {
    const settings = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    settings.theme = theme;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("Could not save theme:", error);
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
}

function initThemeToggle() {
  const button = document.querySelector("#theme-toggle");
  applyTheme(loadTheme());
  button.addEventListener("click", () => {
    const next = loadTheme() === "light" ? "dark" : "light";
    applyTheme(next);
    saveTheme(next);
  });
}

function initSearchForm() {
  const form = document.querySelector("#search-form");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const word = form.elements["word"].value.trim();
    if (!word) return;
    window.location.href = `word.html?word=${encodeURIComponent(word)}`;
  });
}

function initHomeStats() {
  const saved = document.querySelector("#stat-saved");
  if (!saved) return; // not on the home page
  const words = getWords();
  const due = getDueWords(words);

  saved.textContent = words.length;
  document.querySelector("#stat-mastered").textContent = words.filter((w) => w.status === "mastered").length;
  document.querySelector("#stat-due").textContent = due.length;
  document.querySelector("#stat-streak").textContent = computeStreaks(getStats().dailyCounts).current;

  const reviewBtn = document.querySelector("#daily-review-btn");
  if (reviewBtn) {
    const count = Math.min(due.length, getSettings().dailyGoal);
    reviewBtn.textContent = count ? `Start daily review (${count})` : "Daily review: all done";
  }
}

initThemeToggle();
initSearchForm();
initAutocomplete();
initHomeStats();
initWordOfTheDay();
