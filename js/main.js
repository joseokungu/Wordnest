// WordNest entry point: theme toggle, search form, home stats
import { getWords } from "./storage.js";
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
  const today = new Date().toISOString().slice(0, 10);
  saved.textContent = words.length;
  document.querySelector("#stat-mastered").textContent = words.filter((w) => w.status === "mastered").length;
  document.querySelector("#stat-due").textContent = words.filter((w) => w.nextReview <= today).length;
}

initThemeToggle();
initSearchForm();
initAutocomplete();
initHomeStats();
