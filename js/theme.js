// theme.js - light, dark, or follow the device ("system")
import { getSettings, saveSettings } from "./storage.js";

const media = window.matchMedia("(prefers-color-scheme: dark)");

export function resolveTheme(theme) {
  return theme === "system" ? (media.matches ? "dark" : "light") : theme;
}

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", resolveTheme(theme));
}

export function initTheme() {
  applyTheme(getSettings().theme);

  // if the device switches to dark at night and the setting is "system", follow it
  media.addEventListener("change", () => {
    if (getSettings().theme === "system") applyTheme("system");
  });

  const button = document.querySelector("#theme-toggle");
  if (!button) return;
  button.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    applyTheme(next);
    saveSettings({ theme: next });
  });
}
