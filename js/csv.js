// csv.js - read and write CSV files (no DOM here)
import { cleanWord, cleanText } from "./wordlist.js";

export const MAX_WORDS = 500;

const ALIASES = {
  word: ["word", "words", "mot", "mots", "vocabulary", "vocab"],
  note: ["note", "notes", "translation", "traduction", "meaning"],
  category: ["category", "categories", "categorie", "catégorie"],
  definition: ["definition", "définition"],
};

// Excel in French uses ";" , other tools use "," or a tab: look at the first line
export function detectDelimiter(text) {
  const line = text.split(/\r?\n/).find((l) => l.trim()) || "";
  const counts = { ",": 0, ";": 0, "\t": 0 };
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch in counts) counts[ch] += 1;
  }
  const [best, count] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return count > 0 ? best : ",";
}

// text -> array of rows (each row = array of cells). Handles "quoted, cells" and "" quotes.
export function parseCSV(text) {
  const source = text.replace(/^\uFEFF/, "");
  const delimiter = detectDelimiter(source);
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (inQuotes) {
      if (ch === '"') {
        if (source[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"' && field === "") {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
}

// rows -> { items: [{ word, note, category, definition }], invalid, duplicates, truncated }
// With a header row (word, note, category, definition) the order does not matter.
// Without a header: column 1 = word, column 2 = note, column 3 = category.
export function rowsToWords(rows) {
  const result = { items: [], invalid: 0, duplicates: 0, truncated: false };
  if (!rows.length) return result;

  const header = rows[0].map((cell) => cell.trim().toLowerCase());
  const hasHeader = header.some((cell) => ALIASES.word.includes(cell));
  let index = { word: 0, note: 1, category: 2, definition: -1 };
  let dataRows = rows;

  if (hasHeader) {
    index = {};
    Object.keys(ALIASES).forEach((key) => {
      index[key] = header.findIndex((cell) => ALIASES[key].includes(cell));
    });
    dataRows = rows.slice(1);
  }

  const seen = new Set();
  for (const row of dataRows) {
    if (result.items.length >= MAX_WORDS) {
      result.truncated = true;
      break;
    }
    const word = cleanWord(row[index.word]);
    if (!word) { result.invalid += 1; continue; }
    if (seen.has(word)) { result.duplicates += 1; continue; }
    seen.add(word);

    const at = (key) => (index[key] >= 0 ? row[index[key]] : "");
    result.items.push({
      word,
      note: cleanText(at("note"), 400),
      category: cleanText(at("category"), 24),
      definition: cleanText(at("definition"), 600),
    });
  }
  return result;
}

// array of rows -> CSV text. Cells starting with = + - @ get a leading ' so Excel never runs them as formulas.
export function toCSV(rows, delimiter = ",") {
  const cell = (value) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    const needsQuotes = text.includes(delimiter) || /["\r\n]/.test(text) || text !== text.trim();
    return needsQuotes ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(delimiter)).join("\r\n") + "\r\n";
}
