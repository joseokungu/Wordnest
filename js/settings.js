// settings.js - Settings page: theme, goal, audio, backup, reset
import {
  getSettings, saveSettings, getWords,
  exportAllData, replaceAllData, clearAllData, getStorageSize,
} from "./storage.js";
import { applyTheme } from "./theme.js";
import { buildBackup, parseBackup, backupFileName } from "./backup.js";

const $ = (selector) => document.querySelector(selector);

const themeSelect = $("#theme-select");
const goalSelect = $("#goal-select");
const autoplayInput = $("#autoplay-input");
const translationSelect = $("#translation-select");
const exportBtn = $("#export-btn");
const importInput = $("#import-input");
const resetBtn = $("#reset-btn");
const messageEl = $("#data-message");
const storageInfoEl = $("#storage-info");
const settingsMessageEl = $("#settings-message");

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function loadControls() {
  const settings = getSettings();
  themeSelect.value = settings.theme;
  goalSelect.value = String(settings.dailyGoal);
  autoplayInput.checked = settings.autoplayAudio;
  translationSelect.value = ["off", "fr", "sw"].includes(settings.translationLang) ? settings.translationLang : "off";
}

function updateStorageInfo() {
  const words = getWords().length;
  const kb = Math.max(0.1, getStorageSize() / 1024).toFixed(1);
  storageInfoEl.textContent = `${words} ${words === 1 ? "word" : "words"} saved in this browser · ${kb} KB used`;
}

function saveAndConfirm(changes) {
  const ok = saveSettings(changes);
  showMessage(settingsMessageEl, ok ? "Settings saved." : "Could not save your settings.", !ok);
}

// ---------- settings ----------
themeSelect.addEventListener("change", () => {
  applyTheme(themeSelect.value);
  saveAndConfirm({ theme: themeSelect.value });
});
goalSelect.addEventListener("change", () => saveAndConfirm({ dailyGoal: Number(goalSelect.value) }));
autoplayInput.addEventListener("change", () => saveAndConfirm({ autoplayAudio: autoplayInput.checked }));
translationSelect.addEventListener("change", () => saveAndConfirm({ translationLang: translationSelect.value }));

// ---------- export ----------
function downloadJSON(object, filename) {
  const blob = new Blob([JSON.stringify(object, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

exportBtn.addEventListener("click", () => {
  downloadJSON(buildBackup(exportAllData()), backupFileName());
  showMessage(messageEl, "Backup downloaded. Keep the file in a safe place.");
});

// ---------- import ----------
importInput.addEventListener("change", async () => {
  const file = importInput.files[0];
  importInput.value = ""; // lets the user choose the same file again later
  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    showMessage(messageEl, "This file is too big for a WordNest backup (2 MB maximum).", true);
    return;
  }

  let content;
  try {
    content = await file.text();
  } catch {
    showMessage(messageEl, "Could not read this file.", true);
    return;
  }

  const result = parseBackup(content);
  if (!result.ok) {
    showMessage(messageEl, result.error, true);
    return;
  }

  const question = `Replace ALL your current data with this backup (${result.counts.words} words)? This cannot be undone.`;
  if (!window.confirm(question)) return;

  if (!replaceAllData(result.data)) {
    showMessage(messageEl, "Import failed because the browser storage is full. Your old data was kept.", true);
    return;
  }

  const skipped = result.counts.skipped ? ` ${result.counts.skipped} broken entries were skipped.` : "";
  showMessage(messageEl, `Backup restored: ${result.counts.words} words.${skipped}`);
  applyTheme(result.data.settings.theme);
  loadControls();
  updateStorageInfo();
});

// ---------- reset ----------
resetBtn.addEventListener("click", () => {
  const question = "Delete ALL your words, progress and settings from this browser? This cannot be undone. Did you export a backup?";
  if (!window.confirm(question)) return;
  clearAllData();
  applyTheme("light");
  loadControls();
  updateStorageInfo();
  showMessage(messageEl, "All data was deleted.");
});

loadControls();
updateStorageInfo();
