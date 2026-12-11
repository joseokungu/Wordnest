// wordbank-tools.js - "Import, export and share" box of the word bank page
import { getWords, addWords } from "./storage.js";
import { parseCSV, rowsToWords, toCSV, MAX_WORDS } from "./csv.js";
import { enrichWithDefinitions } from "./wordlist.js";
import { buildShareUrl, MAX_SHARE_WORDS } from "./share.js";
import { todayISO } from "./utils.js";

const $ = (selector) => document.querySelector(selector);

function showMessage(element, message, isError = false) {
  element.textContent = message;
  element.classList.toggle("is-error", isError);
}

function downloadFile(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---------- CSV import ----------
function initCsvImport(onImported) {
  const fileInput = $("#csv-file");
  const preview = $("#csv-preview");
  const summary = $("#csv-summary");
  const sample = $("#csv-sample");
  const lookup = $("#csv-lookup");
  const progress = $("#csv-progress");
  const importBtn = $("#csv-import-btn");
  const message = $("#csv-message");
  let pending = null;

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    pending = null;
    preview.hidden = true;

    if (file.size > 1024 * 1024) {
      showMessage(message, "This file is too big (1 MB maximum).", true);
      return;
    }
    let text;
    try {
      text = await file.text();
    } catch {
      showMessage(message, "Could not read this file.", true);
      return;
    }

    const parsed = rowsToWords(parseCSV(text));
    const saved = new Set(getWords().map((w) => w.word.toLowerCase()));
    const fresh = parsed.items.filter((item) => !saved.has(item.word));
    const already = parsed.items.length - fresh.length;

    if (!fresh.length) {
      showMessage(message, "No new words found in this file. Check that the first column contains English words.", true);
      return;
    }

    pending = fresh;
    const parts = [`${fresh.length} new ${fresh.length === 1 ? "word" : "words"} found.`];
    if (already) parts.push(`${already} already in your word bank.`);
    if (parsed.invalid) parts.push(`${parsed.invalid} rows skipped (not a word).`);
    if (parsed.duplicates) parts.push(`${parsed.duplicates} repeated in the file.`);
    if (parsed.truncated) parts.push(`Only the first ${MAX_WORDS} words are used.`);
    summary.textContent = parts.join(" ");

    sample.replaceChildren(
      ...fresh.slice(0, 5).map((item) => {
        const li = document.createElement("li");
        li.textContent = item.note ? `${item.word} — ${item.note}` : item.word;
        return li;
      })
    );
    showMessage(message, "");
    preview.hidden = false;
  });

  importBtn.addEventListener("click", async () => {
    if (!pending) return;
    importBtn.disabled = true;
    let stats = { notFound: 0, offline: false };

    try {
      if (lookup.checked) {
        progress.hidden = false;
        progress.value = 0;
        stats = await enrichWithDefinitions(pending, {
          onProgress: (done, total) => {
            progress.max = total;
            progress.value = done;
          },
        });
      }
      const result = addWords(pending);
      if (!result.ok) {
        showMessage(message, "Could not save: the browser storage is full. Nothing was imported.", true);
        return;
      }
      const parts = [`${result.added} words added.`];
      if (stats.notFound) parts.push(`${stats.notFound} were not found in the dictionary (added without a definition).`);
      if (stats.offline) parts.push("You went offline, so some definitions are missing.");
      showMessage(message, parts.join(" "));
      pending = null;
      preview.hidden = true;
      await onImported();
    } finally {
      progress.hidden = true;
      importBtn.disabled = false;
    }
  });

  $("#csv-template-btn").addEventListener("click", () => {
    const rows = [
      ["word", "note", "category"],
      ["resilient", "résilient", "School"],
      ["borrow", "emprunter", "Daily Life"],
      ["deadline", "date limite", "Work"],
    ];
    downloadFile("wordnest-template.csv", "\uFEFF" + toCSV(rows, $("#csv-delimiter").value), "text/csv;charset=utf-8");
  });
}

// ---------- CSV export ----------
function initCsvExport() {
  const delimiter = $("#csv-delimiter");
  // Excel in French expects ";" : choose it automatically for French browsers
  delimiter.value = (navigator.language || "").toLowerCase().startsWith("fr") ? ";" : ",";

  $("#csv-export-btn").addEventListener("click", () => {
    const rows = [
      ["word", "definition", "note", "category"],
      ...getWords().map((w) => [w.word, w.definition, w.note, w.category]),
    ];
    // the BOM makes Excel read accents (é, è) correctly
    downloadFile(`wordnest-words-${todayISO()}.csv`, "\uFEFF" + toCSV(rows, delimiter.value), "text/csv;charset=utf-8");
    showMessage($("#csv-message"), `${rows.length - 1} words exported.`);
  });
}

// ---------- share link ----------
function initShare(getVisibleWords) {
  const nameInput = $("#share-name");
  const notesInput = $("#share-notes");
  const output = $("#share-output");
  const linkInput = $("#share-link");
  const message = $("#share-message");
  const nativeBtn = $("#native-share-btn");

  $("#share-btn").addEventListener("click", async () => {
    const words = getVisibleWords();
    output.hidden = true;
    if (!words.length) {
      showMessage(message, "There are no words to share. Change the filters or save some words first.", true);
      return;
    }
    try {
      const url = await buildShareUrl(
        { title: nameInput.value, words, includeNotes: notesInput.checked },
        window.location.href
      );
      linkInput.value = url;
      output.hidden = false;
      linkInput.focus();
      linkInput.select();

      const count = Math.min(words.length, MAX_SHARE_WORDS);
      const extra = words.length > MAX_SHARE_WORDS ? ` Only the first ${MAX_SHARE_WORDS} words are included.` : "";
      showMessage(message, `Link created for ${count} ${count === 1 ? "word" : "words"}.${extra}`);
    } catch (error) {
      showMessage(message, error.message, true);
    }
  });

  $("#copy-link-btn").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(linkInput.value);
      showMessage(message, "Link copied.");
    } catch {
      linkInput.select();
      showMessage(message, "Press Ctrl+C (or long-press) to copy the selected link.");
    }
  });

  if (navigator.share) {
    nativeBtn.hidden = false;
    nativeBtn.addEventListener("click", async () => {
      try {
        await navigator.share({
          title: nameInput.value.trim() || "My WordNest list",
          text: "Learn these English words with WordNest",
          url: linkInput.value,
        });
      } catch {
        /* the user closed the share sheet */
      }
    });
  }
}

export function initTools({ getVisibleWords, onImported }) {
  if (!$("#csv-file")) return;
  initCsvImport(onImported);
  initCsvExport();
  initShare(getVisibleWords);
}
