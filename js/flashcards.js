// flashcards.js - flip-card study sessions
import { getWords, updateWord } from "./storage.js";
import { loadCategories } from "./categories.js";
import { playWord } from "./audio.js";
import { shuffle } from "./utils.js";

const $ = (selector) => document.querySelector(selector);

const views = { setup: $("#fc-setup"), study: $("#fc-study"), summary: $("#fc-summary") };
const categorySelect = $("#fc-category");
const shuffleCheckbox = $("#fc-shuffle");
const setupMessage = $("#fc-message");

const cardEl = $("#fc-card");
const frontWord = $("#fc-front-word");
const frontPhonetic = $("#fc-front-phonetic");
const backFace = $("#fc-back");
const backPos = $("#fc-back-pos");
const backDefinition = $("#fc-back-definition");
const backExample = $("#fc-back-example");
const backNote = $("#fc-back-note");
const listenBtn = $("#fc-listen");
const knewBtn = $("#fc-knew");
const learningBtn = $("#fc-learning");
const progressBar = $("#fc-bar");
const progressText = $("#fc-progress-text");
const summaryText = $("#fc-summary-text");
const missedBtn = $("#fc-missed");

let session = null; // { cards, index, known, missed }
let flipped = false;

function showView(name) {
  Object.entries(views).forEach(([key, el]) => (el.hidden = key !== name));
}

function setText(el, text) {
  el.textContent = text || "";
  el.hidden = !text;
}

/* ---------- Setup ---------- */
async function initSetup() {
  const words = getWords();
  const categories = await loadCategories();

  categorySelect.replaceChildren();
  const all = new Option(`All words (${words.length})`, "all");
  categorySelect.append(all);
  categories.forEach((c) => {
    const count = words.filter((w) => w.category === c.name).length;
    if (count > 0) categorySelect.append(new Option(`${c.name} (${count})`, c.name));
  });

  if (words.length === 0) {
    setupMessage.textContent = "You have no saved words yet. Search a word and save it first.";
    $("#fc-start").disabled = true;
  }
  showView("setup");
}

function startFromSetup() {
  const category = categorySelect.value;
  let cards = getWords().filter((w) => category === "all" || w.category === category);
  if (cards.length === 0) {
    setupMessage.textContent = "No words in this category.";
    return;
  }
  if (shuffleCheckbox.checked) cards = shuffle(cards);
  startSession(cards);
}

/* ---------- Session ---------- */
function startSession(cards) {
  session = { cards, index: 0, known: [], missed: [] };
  showView("study");
  showCard();
}

function showCard() {
  const card = session.cards[session.index];
  flipped = false;
  cardEl.classList.remove("is-flipped");
  backFace.setAttribute("aria-hidden", "true");

  frontWord.textContent = card.word;
  setText(frontPhonetic, card.phonetic);
  setText(backPos, card.partOfSpeech);
  backDefinition.textContent = card.definition;
  setText(backExample, card.example ? `"${card.example}"` : "");
  setText(backNote, card.note ? `My note: ${card.note}` : "");

  knewBtn.disabled = true;
  learningBtn.disabled = true;

  progressBar.max = session.cards.length;
  progressBar.value = session.index;
  progressText.textContent = `Card ${session.index + 1} of ${session.cards.length}`;
}

function flipCard() {
  flipped = !flipped;
  cardEl.classList.toggle("is-flipped", flipped);
  backFace.setAttribute("aria-hidden", String(!flipped));
  if (flipped) {
    knewBtn.disabled = false;
    learningBtn.disabled = false;
  }
}

function answer(knew) {
  const card = session.cards[session.index];
  (knew ? session.known : session.missed).push(card);

  // First time studied: a "new" word becomes "learning" (levels come in Step 7)
  if (card.status === "new") updateWord(card.id, { status: "learning" });

  session.index += 1;
  if (session.index >= session.cards.length) {
    finishSession();
  } else {
    showCard();
  }
}

function finishSession() {
  progressBar.value = session.cards.length;
  summaryText.textContent = `You knew ${session.known.length} of ${session.cards.length} words.`;
  missedBtn.hidden = session.missed.length === 0;
  showView("summary");
}

/* ---------- Events ---------- */
$("#fc-start").addEventListener("click", startFromSetup);
cardEl.addEventListener("click", flipCard);
listenBtn.addEventListener("click", () => {
  const card = session.cards[session.index];
  playWord(card.word, card.audioUrl);
});
knewBtn.addEventListener("click", () => answer(true));
learningBtn.addEventListener("click", () => answer(false));
$("#fc-again").addEventListener("click", () => startSession(shuffleCheckbox.checked ? shuffle(session.cards) : [...session.cards]));
missedBtn.addEventListener("click", () => startSession([...session.missed]));
$("#fc-change").addEventListener("click", initSetup);

initSetup();
