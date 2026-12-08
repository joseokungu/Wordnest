// quiz.js - quiz screens and scoring
import { getWords, updateWord, addQuizResult } from "./storage.js";
import { loadCategories } from "./categories.js";
import { filterWords } from "./filters.js";
import { buildQuestions, QUESTION_TYPES } from "./questions.js";

const $ = (selector) => document.querySelector(selector);

const setupEl = $("#setup");
const quizEl = $("#quiz");
const summaryEl = $("#summary");
const categorySelect = $("#quiz-category");
const countSelect = $("#quiz-count");
const typeInputs = document.querySelectorAll('input[name="qtype"]');
const deckInfoEl = $("#deck-info");
const setupMessageEl = $("#setup-message");
const startBtn = $("#start-btn");

const progressEl = $("#progress-bar");
const progressTextEl = $("#progress-text");
const promptLabelEl = $("#prompt-label");
const promptEl = $("#prompt");
const hintEl = $("#hint");
const optionsEl = $("#options");
const typeForm = $("#type-form");
const typeInput = $("#type-input");
const feedbackEl = $("#feedback");
const nextBtn = $("#next-btn");

const scoreEl = $("#score");
const percentEl = $("#percent");
const wrongListEl = $("#wrong-list");
const wrongTitleEl = $("#wrong-title");
const retryBtn = $("#retry-btn");
const newQuizBtn = $("#new-quiz-btn");

let questions = [];
let index = 0;
let score = 0;
let wrong = [];
let answered = false;
let lastTypes = [];

// ---------- helpers ----------
function normalize(text) {
  return text.trim().toLowerCase();
}

function checkedTypes() {
  return [...typeInputs].filter((input) => input.checked).map((input) => input.value);
}

function showOnly(section) {
  setupEl.hidden = section !== "setup";
  quizEl.hidden = section !== "quiz";
  summaryEl.hidden = section !== "summary";
}

function showSetupMessage(message) {
  setupMessageEl.textContent = message;
  setupMessageEl.hidden = !message;
}

// ---------- setup ----------
function updateDeckInfo() {
  const available = filterWords(getWords(), { category: categorySelect.value }).length;
  const count = Math.min(available, Number(countSelect.value));
  deckInfoEl.textContent = available
    ? `${available} ${available === 1 ? "word" : "words"} available · ${count} ${count === 1 ? "question" : "questions"}`
    : "No words in this category yet.";
  startBtn.disabled = available === 0;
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

  if (getWords().length === 0) {
    showSetupMessage("You have no saved words yet. Search a word and save it first.");
  }
  categorySelect.addEventListener("change", updateDeckInfo);
  countSelect.addEventListener("change", updateDeckInfo);
  startBtn.addEventListener("click", handleStart);
  updateDeckInfo();
}

async function handleStart() {
  const types = checkedTypes();
  if (!types.length) {
    showSetupMessage("Choose at least one question type.");
    return;
  }
  showSetupMessage("");
  lastTypes = types;

  const allWords = getWords();
  const deck = filterWords(allWords, { category: categorySelect.value });

  startBtn.disabled = true;
  startBtn.textContent = "Preparing your quiz...";
  try {
    const built = await buildQuestions(allWords, deck, { count: Number(countSelect.value), types });
    if (!built.length) {
      showSetupMessage("We could not make questions from these words. Try other question types.");
      return;
    }
    beginQuiz(built);
  } catch (error) {
    console.error(error);
    showSetupMessage("Something went wrong while preparing the quiz. Please try again.");
  } finally {
    startBtn.textContent = "Start quiz";
    updateDeckInfo();
  }
}

// ---------- quiz ----------
function beginQuiz(built) {
  questions = built;
  index = 0;
  score = 0;
  wrong = [];
  showOnly("quiz");
  showQuestion();
}

function showQuestion() {
  const q = questions[index];
  answered = false;

  progressEl.max = questions.length;
  progressEl.value = index;
  progressTextEl.textContent = `Question ${index + 1} of ${questions.length}`;

  feedbackEl.hidden = true;
  feedbackEl.className = "feedback";
  nextBtn.hidden = true;
  optionsEl.replaceChildren();
  hintEl.textContent = "";

  if (q.type === QUESTION_TYPES.DEF_TO_WORD) {
    promptLabelEl.textContent = "Which word matches this definition?";
  } else if (q.type === QUESTION_TYPES.WORD_TO_DEF) {
    promptLabelEl.textContent = "What does this word mean?";
  } else {
    promptLabelEl.textContent = "Type the missing word:";
    hintEl.textContent = q.hint;
  }
  promptEl.textContent = q.prompt;

  const isTyping = q.type === QUESTION_TYPES.FILL_BLANK;
  typeForm.hidden = !isTyping;
  optionsEl.hidden = isTyping;

  if (isTyping) {
    typeInput.value = "";
    typeInput.disabled = false;
    typeForm.querySelector("button").disabled = false;
    typeInput.focus();
  } else {
    q.options.forEach((text) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "option";
      button.textContent = text;
      button.addEventListener("click", () => submitAnswer(text));
      optionsEl.append(button);
    });
  }
}

function submitAnswer(given) {
  if (answered) return;
  answered = true;

  const q = questions[index];
  const isTyping = q.type === QUESTION_TYPES.FILL_BLANK;
  const correct = isTyping ? normalize(given) === normalize(q.answer) : given === q.answer;

  if (correct) score += 1;
  else wrong.push({ question: q, given: given.trim() });

  // mark options with colour AND text (never colour alone)
  if (isTyping) {
    typeInput.disabled = true;
    typeForm.querySelector("button").disabled = true;
  } else {
    optionsEl.querySelectorAll(".option").forEach((button) => {
      button.disabled = true;
      const tag = document.createElement("span");
      tag.className = "option-tag";
      if (button.firstChild.textContent === q.answer) {
        button.classList.add("is-correct");
        tag.textContent = " ✓ Correct answer";
        button.append(tag);
      } else if (button.firstChild.textContent === given) {
        button.classList.add("is-wrong");
        tag.textContent = " ✗ Your answer";
        button.append(tag);
      }
    });
  }

  feedbackEl.hidden = false;
  feedbackEl.classList.add(correct ? "feedback-correct" : "feedback-wrong");
  feedbackEl.textContent = correct
    ? `Correct! ${q.word}: ${q.definition}`
    : `Not quite. The answer is "${q.answer}". ${q.word}: ${q.definition}`;

  // a studied word is no longer "new"
  const saved = getWords().find((w) => w.id === q.wordId);
  if (saved && saved.status === "new") updateWord(saved.id, { status: "learning" });
  if (saved && !correct && saved.status === "mastered") updateWord(saved.id, { status: "learning" });

  nextBtn.textContent = index === questions.length - 1 ? "See results" : "Next question";
  nextBtn.hidden = false;
  nextBtn.focus();
}

function nextQuestion() {
  index += 1;
  if (index < questions.length) showQuestion();
  else showSummary();
}

// ---------- summary ----------
function showSummary() {
  const total = questions.length;
  addQuizResult({ score, total });

  scoreEl.textContent = `${score} / ${total}`;
  percentEl.textContent = `${Math.round((score / total) * 100)}%`;

  wrongTitleEl.hidden = wrong.length === 0;
  wrongListEl.replaceChildren(
    ...wrong.map(({ question, given }) => {
      const li = document.createElement("li");
      const strong = document.createElement("strong");
      strong.textContent = question.word;
      li.append(strong, document.createTextNode(`: ${question.definition}`));
      if (given) {
        const small = document.createElement("small");
        small.textContent = ` (your answer: ${given})`;
        li.append(small);
      }
      return li;
    })
  );
  retryBtn.hidden = wrong.length === 0;
  showOnly("summary");
}

async function retryMissed() {
  const allWords = getWords();
  const ids = new Set(wrong.map((item) => item.question.wordId));
  const deck = allWords.filter((w) => ids.has(w.id));

  retryBtn.disabled = true;
  try {
    const built = await buildQuestions(allWords, deck, { count: deck.length, types: lastTypes });
    if (built.length) beginQuiz(built);
  } finally {
    retryBtn.disabled = false;
  }
}

// ---------- events ----------
typeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!typeInput.value.trim()) return;
  submitAnswer(typeInput.value);
});
nextBtn.addEventListener("click", nextQuestion);
retryBtn.addEventListener("click", retryMissed);
newQuizBtn.addEventListener("click", () => {
  showOnly("setup");
  updateDeckInfo();
});

initSetup();
