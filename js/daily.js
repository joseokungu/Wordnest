// daily.js - Word of the Day on the home page
import { fetchDefinition } from "./api.js";
import { addWord, isSaved } from "./storage.js";
import { playWord } from "./audio.js";
import { todayISO, daysBetween } from "./utils.js";

const DAILY_KEY = "wordnest_daily";
const EPOCH = "2026-01-01";
const FALLBACK_WORDS = ["resilient", "generous", "journey", "curious", "patient"];

async function loadStarterWords() {
  try {
    const response = await fetch("data/starter-words.json");
    if (!response.ok) throw new Error("Status " + response.status);
    const data = await response.json();
    return data.map((item) => item.word);
  } catch {
    return FALLBACK_WORDS;
  }
}

// Same word all day, a new one tomorrow
export function pickWord(words, today, offset = 0) {
  const n = daysBetween(EPOCH, today) + offset;
  return words[((n % words.length) + words.length) % words.length];
}

function readCache(today) {
  try {
    const cached = JSON.parse(localStorage.getItem(DAILY_KEY));
    return cached && cached.date === today ? cached.entry : null;
  } catch {
    return null;
  }
}

function writeCache(today, entry) {
  try {
    localStorage.setItem(DAILY_KEY, JSON.stringify({ date: today, entry }));
  } catch (error) {
    console.warn("Could not cache the word of the day:", error);
  }
}

export async function getWordOfTheDay() {
  const today = todayISO();
  const cached = readCache(today);
  if (cached) return cached;

  const words = await loadStarterWords();
  for (let attempt = 0; attempt < 3; attempt++) {
    // if the dictionary does not know a word, try the next one
    const entry = await fetchDefinition(pickWord(words, today, attempt));
    if (entry) {
      writeCache(today, entry);
      return entry;
    }
  }
  return null;
}

function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function renderEntry(box, entry) {
  const meaning = entry.meanings[0];
  const first = meaning?.definitions[0];

  const header = createElement("div", "word-header");
  header.append(createElement("h3", "daily-word", entry.word));
  if (entry.phonetic) header.append(createElement("span", "word-phonetic", entry.phonetic));

  box.replaceChildren(header);
  if (meaning) box.append(createElement("p", "meaning-pos", meaning.partOfSpeech));
  if (first) box.append(createElement("p", "", first.definition));
  if (first?.example) box.append(createElement("p", "definition-example", `"${first.example}"`));

  const actions = createElement("div", "actions");

  const listenBtn = createElement("button", "btn btn-secondary", "Listen");
  listenBtn.type = "button";
  listenBtn.addEventListener("click", () => playWord(entry.word, entry.audioUrl));

  const saveBtn = createElement("button", "btn btn-primary", isSaved(entry.word) ? "Saved ✓" : "Save word");
  saveBtn.type = "button";
  saveBtn.disabled = isSaved(entry.word);
  saveBtn.addEventListener("click", () => {
    if (addWord(entry).added) {
      saveBtn.textContent = "Saved ✓";
      saveBtn.disabled = true;
    }
  });

  const moreLink = createElement("a", "btn btn-secondary", "Full entry");
  moreLink.href = `word.html?word=${encodeURIComponent(entry.word)}`;

  actions.append(listenBtn, saveBtn, moreLink);
  box.append(actions);
}

export async function initWordOfTheDay() {
  const box = document.querySelector("#daily-word");
  if (!box) return; // not on the home page

  try {
    const entry = await getWordOfTheDay();
    if (!entry) throw new Error("No entry found");
    renderEntry(box, entry);
  } catch (error) {
    console.warn("Word of the day unavailable:", error);
    box.replaceChildren(createElement("p", "", "Today's word is not available right now. Check your connection and refresh."));
  }
}
