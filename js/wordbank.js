// wordbank.js - show saved words with categories, filters and sorting
import { getWords, updateWord, removeWord, getSettings } from "./storage.js";
import { playWord } from "./audio.js";
import { loadCategories, createCategory } from "./categories.js";
import { filterWords, sortWords } from "./filters.js";
import { describeNextReview, MAX_LEVEL } from "./srs.js";
import { translateWord, mergeNote, LANGUAGES } from "./translate.js";
import { initTools } from "./wordbank-tools.js";

const listEl = document.querySelector("#word-list");
const emptyEl = document.querySelector("#empty-message");
const countEl = document.querySelector("#word-count");
const filterEl = document.querySelector("#filter-input");
const categoryFilterEl = document.querySelector("#category-filter");
const statusFilterEl = document.querySelector("#status-filter");
const sortEl = document.querySelector("#sort-select");
const newCategoryForm = document.querySelector("#new-category-form");
const newCategoryInput = document.querySelector("#new-category-input");
const categoryMessageEl = document.querySelector("#category-message");

const STATUSES = [
  { value: "new", label: "New" },
  { value: "learning", label: "Learning" },
  { value: "mastered", label: "Mastered" },
];

let categories = [];
let visibleWords = []; // what is shown now (used by "Share this list")

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function createSelect(options, selectedValue, label) {
  const select = createElement("select", "select");
  select.setAttribute("aria-label", label);
  options.forEach(({ value, text }) => {
    const option = createElement("option", "", text);
    option.value = value;
    option.selected = value === selectedValue;
    select.append(option);
  });
  return select;
}

function fillCategoryFilter() {
  const current = categoryFilterEl.value || "all";
  categoryFilterEl.replaceChildren();
  const all = createElement("option", "", "All categories");
  all.value = "all";
  categoryFilterEl.append(all);
  categories.forEach((c) => {
    const option = createElement("option", "", c.name);
    option.value = c.name;
    categoryFilterEl.append(option);
  });
  categoryFilterEl.value = categories.some((c) => c.name === current) ? current : "all";
}

function createWordCard(item) {
  const card = createElement("article", "card word-card");

  card.append(createElement("h2", "word-card-title", item.word));
  if (item.phonetic) card.append(createElement("span", "word-phonetic", item.phonetic));
  if (item.partOfSpeech) card.append(createElement("p", "meaning-pos", item.partOfSpeech));
  card.append(createElement("p", "", item.definition || "No definition yet."));
  if (item.example) card.append(createElement("p", "definition-example", `"${item.example}"`));

  card.append(
    createElement("p", "review-info", `Level ${item.level || 0}/${MAX_LEVEL} · Next review: ${describeNextReview(item.nextReview)}`)
  );

  // category + status
  const meta = createElement("div", "card-meta");
  const categorySelect = createSelect(
    categories.map((c) => ({ value: c.name, text: c.name })),
    item.category,
    `Category of ${item.word}`
  );
  categorySelect.addEventListener("change", () => {
    updateWord(item.id, { category: categorySelect.value });
    render();
  });

  const statusSelect = createSelect(
    STATUSES.map((s) => ({ value: s.value, text: s.label })),
    item.status,
    `Status of ${item.word}`
  );
  statusSelect.addEventListener("change", () => {
    updateWord(item.id, { status: statusSelect.value });
    render();
  });
  meta.append(categorySelect, statusSelect);
  card.append(meta);

  // note
  const noteLabel = createElement("label", "note-label", "My note (translation, memory trick...)");
  const noteInput = createElement("textarea", "note-input");
  noteInput.rows = 2;
  noteInput.value = item.note;
  noteInput.addEventListener("change", () => updateWord(item.id, { note: noteInput.value.trim() }));
  noteLabel.append(noteInput);
  card.append(noteLabel);

  // optional: translation suggestion (Settings -> Translation notes)
  const lang = getSettings().translationLang;
  if (LANGUAGES[lang]) {
    const suggestBtn = createElement("button", "btn btn-secondary btn-small", `Suggest ${LANGUAGES[lang]} translation`);
    suggestBtn.type = "button";
    const suggestMsg = createElement("p", "form-message");
    suggestMsg.setAttribute("role", "status");
    suggestBtn.addEventListener("click", async () => {
      suggestBtn.disabled = true;
      suggestMsg.classList.remove("is-error");
      suggestMsg.textContent = "Looking...";
      try {
        const suggestions = await translateWord(item.word, lang);
        if (!suggestions.length) {
          suggestMsg.textContent = "No translation found.";
        } else {
          noteInput.value = mergeNote(noteInput.value.trim(), suggestions[0]);
          updateWord(item.id, { note: noteInput.value });
          suggestMsg.textContent = `Added "${suggestions[0]}" to your note. Please check it.`;
        }
      } catch (error) {
        suggestMsg.textContent = error.message;
        suggestMsg.classList.add("is-error");
      } finally {
        suggestBtn.disabled = false;
      }
    });
    card.append(suggestBtn, suggestMsg);
  }

  // actions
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
  const all = getWords();
  const filtered = filterWords(all, {
    query: filterEl.value,
    category: categoryFilterEl.value,
    status: statusFilterEl.value,
  });
  const words = sortWords(filtered, sortEl.value);
  visibleWords = words;

  listEl.replaceChildren(...words.map(createWordCard));
  countEl.textContent = `${words.length} of ${all.length} words`;
  emptyEl.hidden = all.length > 0;
}

function handleNewCategory(event) {
  event.preventDefault();
  const result = createCategory(newCategoryInput.value, categories);
  categoryMessageEl.textContent = result.ok ? `Category "${result.name}" added.` : result.message;
  categoryMessageEl.classList.toggle("status-error", !result.ok);
  if (!result.ok) return;

  newCategoryInput.value = "";
  loadCategories().then((list) => {
    categories = list;
    fillCategoryFilter();
    render();
  });
}

async function init() {
  categories = await loadCategories();
  fillCategoryFilter();

  [filterEl, categoryFilterEl, statusFilterEl, sortEl].forEach((el) => {
    el.addEventListener("input", render);
  });
  newCategoryForm.addEventListener("submit", handleNewCategory);
  render();
  initTools({ getVisibleWords: () => visibleWords, onImported: refreshAll });
}

// after an import: new categories and new words must appear
async function refreshAll() {
  categories = await loadCategories();
  fillCategoryFilter();
  render();
}

init();
