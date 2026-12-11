// flashcards.js - study mode with flip cards
import { getWords, updateWord, recordActivity, getSettings } from "./storage.js";
import { loadCategories } from "./categories.js";
import { filterWords } from "./filters.js";
import { shuffle } from "./utils.js";
import { playWord } from "./audio.js";

const setupEl = document.querySelector("#setup");
const studyEl = document.querySelector("#study");
const summaryEl = document.querySelector("#summary");
const categorySelect = document.querySelector("#deck-category");
const shuffleCheckbox = document.querySelector("#deck-shuffle");
const deckCountEl = document.querySelector("#deck-count");
const setupMessageEl = document.querySelector("#setup-message");
const startBtn = document.querySelector("#start-btn");

const progressEl = document.querySelector("#progress-bar");
const progressTextEl = document.querySelector("#progress-text");
const cardBtn = document.querySelector("#flashcard");
const innerEl = document.querySelector("#flashcard-inner");
const frontEl = document.querySelector("#face-front");
const backEl = document.querySelector("#face-back");
const frontWordEl = document.querySelector("#front-word");
const frontPhoneticEl = document.querySelector("#front-phonetic");
const backDefinitionEl = document.querySelector("#back-definition");
const backExampleEl = document.querySelector("#back-example");
const backNoteEl = document.querySelector("#back-note");
const listenBtn = document.querySelector("#listen-btn");
const knewBtn = document.querySelector("#knew-btn");
const stillBtn = document.querySelector("#still-btn");

const knownCountEl = document.querySelector("#known-count");
const missedCountEl = document.querySelector("#missed-count");
const missedListEl = document.querySelector("#missed-list");
const studyMissedBtn = document.querySelector("#study-missed-btn");
const restartBtn = document.querySelector("#restart-btn");

let deck = [];
let index = 0;
let known = [];
let missed = [];

// ---------- setup ----------
function selectedWords() {
  const filtered = filterWords(getWords(), { category: categorySelect.value });
  return shuffleCheckbox.checked ? shuffle(filtered) : filtered;
}

function updateDeckCount() {
  const count = filterWords(getWords(), { category: categorySelect.value }).length;
  deckCountEl.textContent = `${count} ${count === 1 ? "word" : "words"} in this deck`;
  startBtn.disabled = count === 0;
}

async function initSetup() {
  const categories = await loadCategories();
  const all = document.createElement("option");
  all.value = "all";
  all.textContent = "All words";
  categorySelect.append(all);
  categories.forEach((c) => {
    const option = document.createElement("option");
    option.value = c.name;
    option.textContent = c.name;
    categorySelect.append(option);
  });

  setupMessageEl.hidden = getWords().length > 0;
  categorySelect.addEventListener("change", updateDeckCount);
  startBtn.addEventListener("click", () => startSession(selectedWords()));
  updateDeckCount();
}

// ---------- session ----------
function showOnly(section) {
  setupEl.hidden = section !== "setup";
  studyEl.hidden = section !== "study";
  summaryEl.hidden = section !== "summary";
}

function startSession(words) {
  deck = words;
  index = 0;
  known = [];
  missed = [];
  showOnly("study");
  showCard();
}

function setFlipped(flipped) {
  innerEl.classList.toggle("is-flipped", flipped);
  frontEl.setAttribute("aria-hidden", String(flipped));
  backEl.setAttribute("aria-hidden", String(!flipped));
  knewBtn.disabled = !flipped;
  stillBtn.disabled = !flipped;
}

function showCard() {
  const item = deck[index];

  // reset the flip WITHOUT animation, so the next answer is never visible
  innerEl.style.transition = "none";
  setFlipped(false);
  void innerEl.offsetWidth; // force the browser to apply the change
  innerEl.style.transition = "";

  frontWordEl.textContent = item.word;
  frontPhoneticEl.textContent = item.phonetic || "";
  backDefinitionEl.textContent = item.definition || "No definition yet.";
  backExampleEl.textContent = item.example ? `"${item.example}"` : "";
  backNoteEl.textContent = item.note ? `My note: ${item.note}` : "";

  progressEl.max = deck.length;
  progressEl.value = index;
  progressTextEl.textContent = `Card ${index + 1} of ${deck.length}`;
  cardBtn.focus();
}

function answer(knew) {
  const item = deck[index];
  (knew ? known : missed).push(item);
  recordActivity();
  if (item.status === "new") updateWord(item.id, { status: "learning" });

  index += 1;
  if (index < deck.length) {
    showCard();
  } else {
    showSummary();
  }
}

function showSummary() {
  knownCountEl.textContent = known.length;
  missedCountEl.textContent = missed.length;
  missedListEl.replaceChildren(
    ...missed.map((item) => {
      const li = document.createElement("li");
      li.textContent = item.word;
      return li;
    })
  );
  studyMissedBtn.hidden = missed.length === 0;
  showOnly("summary");
}

cardBtn.addEventListener("click", () => {
  const willFlip = !innerEl.classList.contains("is-flipped");
  setFlipped(willFlip);
  if (willFlip && getSettings().autoplayAudio) {
    playWord(deck[index].word, deck[index].audioUrl); // after a tap, browsers allow sound
  }
});
listenBtn.addEventListener("click", () => playWord(deck[index].word, deck[index].audioUrl));
knewBtn.addEventListener("click", () => answer(true));
stillBtn.addEventListener("click", () => answer(false));
studyMissedBtn.addEventListener("click", () => startSession([...missed]));
restartBtn.addEventListener("click", () => {
  showOnly("setup");
  updateDeckCount();
});

initSetup();
