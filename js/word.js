// word.js - logic of word.html: read the word, fetch it, show it
import { fetchDefinition, fetchSimilarSpelling } from "./api.js";
import { playWord } from "./audio.js";
import { addWord, isSaved, getWords, updateWord, getSettings } from "./storage.js";
import { translateWord, mergeNote, LANGUAGES } from "./translate.js";

const statusEl = document.querySelector("#status");
const resultEl = document.querySelector("#result");

function getWordFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return (params.get("word") || "").trim();
}

function showStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("status-error", isError);
  statusEl.hidden = !message;
}

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text; // textContent = safe (no HTML injection)
  return el;
}

// Optional card: suggestions from the translation service. onUse(text) returns a message.
function buildTranslationCard(word, lang, onUse) {
  const card = createElement("section", "card translation-card");
  card.append(createElement("h3", "", `${LANGUAGES[lang]} translation (suggestion)`));

  const status = createElement("p", "settings-help", "Looking for a translation...");
  status.setAttribute("role", "status");
  const choices = createElement("div", "actions");
  card.append(status, choices);

  translateWord(word, lang)
    .then((suggestions) => {
      if (!suggestions.length) {
        status.textContent = "No translation found for this word.";
        return;
      }
      status.textContent = "Suggestions can be wrong. Tap one to use it as your note.";
      suggestions.forEach((text) => {
        const button = createElement("button", "btn btn-secondary", text);
        button.type = "button";
        button.addEventListener("click", () => (status.textContent = onUse(text)));
        choices.append(button);
      });
    })
    .catch((error) => (status.textContent = error.message));

  return card;
}

function renderWord(entry) {
  resultEl.replaceChildren();
  let pendingNote = ""; // a translation chosen BEFORE saving the word

  const header = createElement("div", "word-header");
  header.append(createElement("h2", "word-title", entry.word));
  if (entry.phonetic) header.append(createElement("span", "word-phonetic", entry.phonetic));

  const audioBtn = createElement("button", "btn btn-secondary", "Listen");
  audioBtn.type = "button";
  audioBtn.setAttribute("aria-label", `Listen to the word ${entry.word}`);
  audioBtn.addEventListener("click", () => playWord(entry.word, entry.audioUrl));
  header.append(audioBtn);

  const saveBtn = createElement("button", "btn btn-primary", "Save word");
  saveBtn.type = "button";
  if (isSaved(entry.word)) {
    saveBtn.textContent = "Saved ✓";
    saveBtn.disabled = true;
  }
  saveBtn.addEventListener("click", () => {
    const result = addWord(entry, { note: pendingNote });
    if (result.added) {
      saveBtn.textContent = "Saved ✓";
      saveBtn.disabled = true;
    } else {
      showStatus("Could not save this word. Your browser storage may be full.", true);
    }
  });
  header.append(saveBtn);
  resultEl.append(header);

  const lang = getSettings().translationLang;
  if (LANGUAGES[lang]) {
    resultEl.append(
      buildTranslationCard(entry.word, lang, (text) => {
        const saved = getWords().find((w) => w.word.toLowerCase() === entry.word.toLowerCase());
        if (saved) {
          updateWord(saved.id, { note: mergeNote(saved.note, text) });
          return `Added to your note for "${entry.word}".`;
        }
        pendingNote = mergeNote(pendingNote, text);
        return "OK. It will be saved as your note when you save the word.";
      })
    );
  }

  entry.meanings.forEach((meaning) => {
    const card = createElement("section", "card meaning-card");
    card.append(createElement("h3", "meaning-pos", meaning.partOfSpeech));

    const list = createElement("ol", "definition-list");
    meaning.definitions.forEach((d) => {
      const item = createElement("li");
      item.append(createElement("p", "", d.definition));
      if (d.example) item.append(createElement("p", "definition-example", `"${d.example}"`));
      list.append(item);
    });
    card.append(list);

    if (meaning.synonyms.length) {
      card.append(createElement("p", "synonyms", `Synonyms: ${meaning.synonyms.join(", ")}`));
    }
    resultEl.append(card);
  });
}

async function showDidYouMean(word) {
  try {
    const suggestions = (await fetchSimilarSpelling(word)).filter((s) => s.toLowerCase() !== word.toLowerCase());
    if (!suggestions.length) return;

    const box = createElement("section", "card");
    box.append(createElement("h2", "", "Did you mean:"));
    const list = createElement("div", "actions");
    suggestions.forEach((s) => {
      const link = createElement("a", "btn btn-secondary", s);
      link.href = `word.html?word=${encodeURIComponent(s)}`;
      list.append(link);
    });
    box.append(list);
    resultEl.replaceChildren(box);
  } catch (error) {
    console.warn("No suggestions available:", error);
  }
}

async function init() {
  const word = getWordFromUrl();
  if (!word) {
    showStatus("Type a word in the search bar to begin.");
    return;
  }

  showStatus(`Searching for "${word}"...`);
  try {
    const entry = await fetchDefinition(word);
    if (!entry) {
      showStatus(`We could not find "${word}". Check the spelling and try again.`, true);
      showDidYouMean(word);
      return;
    }
    showStatus(entry.offline ? "You are offline. This is a saved copy from your last search." : "");
    renderWord(entry);
    document.title = `${entry.word} – WordNest`;
  } catch (error) {
    console.error(error);
    showStatus("Something went wrong. Check your internet connection and try again.", true);
  }
}

init();
