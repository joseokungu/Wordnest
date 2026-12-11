// share-page.js - opens a shared list (share.html#...) and lets the visitor add it
import { decodeShare } from "./share.js";
import { enrichWithDefinitions } from "./wordlist.js";
import { addWords, getWords } from "./storage.js";

const $ = (selector) => document.querySelector(selector);
const statusEl = $("#share-status");
const contentEl = $("#share-content");

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("status-error", isError);
  statusEl.hidden = !message;
}

async function init() {
  const token = window.location.hash.slice(1);
  if (!token) {
    showStatus("This page needs a shared list link. Ask your friend or teacher to send you the link again.", true);
    return;
  }

  showStatus("Opening the list...");
  const result = await decodeShare(token);
  if (!result.ok) {
    showStatus(result.error, true);
    return;
  }
  showStatus("");

  const { title, words, skipped } = result;
  $("#share-heading").textContent = title ? `Shared list: ${title}` : "Shared list";

  const saved = new Set(getWords().map((w) => w.word.toLowerCase()));
  const fresh = words.filter((w) => !saved.has(w.word));
  const parts = [`${words.length} ${words.length === 1 ? "word" : "words"} in this list.`];
  if (words.length - fresh.length) parts.push(`${words.length - fresh.length} already in your word bank.`);
  if (skipped) parts.push(`${skipped} invalid entries were ignored.`);
  $("#share-summary").textContent = parts.join(" ");

  $("#share-list").replaceChildren(
    ...words.map((w) => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = w.word;
      li.append(strong);
      if (w.note) li.append(document.createTextNode(` — ${w.note}`));
      if (saved.has(w.word)) li.append(document.createTextNode(" (already saved)"));
      return li;
    })
  );

  const addBtn = $("#share-add-btn");
  const progress = $("#share-progress");
  const message = $("#share-message");
  addBtn.disabled = fresh.length === 0;
  contentEl.hidden = false;

  addBtn.addEventListener("click", async () => {
    addBtn.disabled = true;
    let stats = { notFound: 0, offline: false };
    try {
      if ($("#share-lookup").checked) {
        progress.hidden = false;
        stats = await enrichWithDefinitions(fresh, {
          onProgress: (done, total) => {
            progress.max = total;
            progress.value = done;
          },
        });
      }
      const saveResult = addWords(fresh);
      if (!saveResult.ok) {
        message.textContent = "Could not save: the browser storage is full.";
        message.classList.add("is-error");
        addBtn.disabled = false;
        return;
      }
      const extra = stats.offline ? " You went offline, so some definitions are missing." : "";
      message.textContent = `${saveResult.added} words added to your word bank.${extra}`;
      message.classList.remove("is-error");
      $("#share-open-bank").hidden = false;
    } finally {
      progress.hidden = true;
    }
  });
}

init();
