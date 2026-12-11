// WordNest entry point: runs on every page
import { getWords, getSettings, getStats } from "./storage.js";
import { getDueWords } from "./srs.js";
import { computeStreaks } from "./stats.js";
import { initWordOfTheDay } from "./daily.js";
import { initAutocomplete } from "./search.js";
import { initTheme } from "./theme.js";
import { initPWA } from "./pwa.js";

function initSearchForm() {
  const form = document.querySelector("#search-form");
  if (!form) return; // some pages have no search bar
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

initTheme();
initSearchForm();
initAutocomplete();
initHomeStats();
initWordOfTheDay();
initPWA();
