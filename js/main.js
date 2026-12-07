// WordNest entry point (Step 1: theme toggle + search form wiring)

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
    // TODO (Step 2): call fetchDefinition(word) from api.js
    console.log("Search for:", word);
  });
}

initThemeToggle();
initSearchForm();
