// wordbank.js - show saved words, filter, edit note, delete
import { getWords, updateWord, removeWord } from "./storage.js";
import { playWord } from "./audio.js";

const listEl = document.querySelector("#word-list");
const emptyEl = document.querySelector("#empty-message");
const filterEl = document.querySelector("#filter-input");
const countEl = document.querySelector("#word-count");

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function createWordCard(item) {
  const card = createElement("article", "card word-card");

  const title = createElement("h2", "word-card-title", item.word);
  card.append(title);
  if (item.phonetic) card.append(createElement("span", "word-phonetic", item.phonetic));
  if (item.partOfSpeech) card.append(createElement("p", "meaning-pos", item.partOfSpeech));
  card.append(createElement("p", "", item.definition));
  if (item.example) card.append(createElement("p", "definition-example", `"${item.example}"`));

  const noteLabel = createElement("label", "note-label", "My note (translation, memory trick...)");
  const noteInput = createElement("textarea", "note-input");
  noteInput.rows = 2;
  noteInput.value = item.note;
  noteInput.addEventListener("change", () => updateWord(item.id, { note: noteInput.value.trim() }));
  noteLabel.append(noteInput);
  card.append(noteLabel);

  const actions = createElement("div", "actions");
  const listenBtn = createElement("button", "btn btn-secondary", "Listen");
  listenBtn.type = "button";
  listenBtn.addEventListener("click", () => playWord(item.word, item.audioUrl));

  const deleteBtn = createElement("button", "btn btn-danger", "Delete");
  deleteBtn.type = "button";
  deleteBtn.addEventListener("click", () => {
    if (window.confirm(`Delete "${item.word}" from your word bank?`)) {
      removeWord(item.id);
      render();
    }
  });
  actions.append(listenBtn, deleteBtn);
  card.append(actions);

  return card;
}

function render() {
  const query = filterEl.value.trim().toLowerCase();
  const all = getWords();
  const words = all
    .filter((w) => w.word.toLowerCase().includes(query))
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || b.id.localeCompare(a.id));

  listEl.replaceChildren(...words.map(createWordCard));
  countEl.textContent = `${words.length} of ${all.length} words`;
  emptyEl.hidden = all.length > 0;
}

filterEl.addEventListener("input", render);
render();
