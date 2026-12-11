// share.js - turn a word list into a link, and a link back into a word list.
// There is no server: the list travels INSIDE the link (after the #), compressed.
import { cleanWord, cleanText } from "./wordlist.js";

export const MAX_SHARE_WORDS = 200;
const MAX_LINK_LENGTH = 8000;
const MAX_JSON_BYTES = 200000; // protection against "zip bombs"

function toBase64Url(bytes) {
  let binary = "";
  bytes.forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text) {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function streamToBytes(stream, limit) {
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) throw new Error("Too big");
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  chunks.forEach((chunk) => { bytes.set(chunk, offset); offset += chunk.length; });
  return bytes;
}

async function transform(bytes, stream, limit) {
  const writer = stream.writable.getWriter();
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  return streamToBytes(stream.readable, limit);
}

// words = [{ word, note, category }]  ->  "z..." (compressed) or "p..." (plain)
export async function encodeShare({ title, words }) {
  const payload = { v: 1, t: title, w: words.map((w) => [w.word, w.note || "", w.category || ""]) };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));

  if (typeof CompressionStream === "function") {
    try {
      return "z" + toBase64Url(await transform(bytes, new CompressionStream("deflate-raw"), 1000000));
    } catch {
      /* fall back to plain */
    }
  }
  return "p" + toBase64Url(bytes);
}

const fail = (error) => ({ ok: false, error });

// token -> { ok: true, title, words: [{ word, note, category }], skipped } or { ok: false, error }
export async function decodeShare(token) {
  try {
    const kind = token[0];
    const body = token.slice(1);
    if (!body || body.length > 20000 || !/^[A-Za-z0-9_-]+$/.test(body)) return fail("This link is not valid.");

    let bytes = fromBase64Url(body);
    if (kind === "z") {
      if (typeof DecompressionStream !== "function") return fail("Your browser is too old to open this link.");
      bytes = await transform(bytes, new DecompressionStream("deflate-raw"), MAX_JSON_BYTES);
    } else if (kind !== "p") {
      return fail("This link is not valid.");
    }
    if (bytes.length > MAX_JSON_BYTES) return fail("This list is too big.");

    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || data.v !== 1 || !Array.isArray(data.w)) return fail("This link is not a WordNest list.");

    const words = [];
    const seen = new Set();
    let skipped = 0;
    data.w.slice(0, MAX_SHARE_WORDS).forEach((entry) => {
      const [rawWord, rawNote, rawCategory] = Array.isArray(entry) ? entry : [];
      const word = cleanWord(rawWord);
      if (!word || seen.has(word)) { skipped += 1; return; }
      seen.add(word);
      words.push({ word, note: cleanText(rawNote, 200), category: cleanText(rawCategory, 24) });
    });
    if (!words.length) return fail("This list has no valid words.");

    return { ok: true, title: cleanText(data.t, 60), words, skipped };
  } catch {
    return fail("This link is not valid or is damaged.");
  }
}

// Full link, for example https://name.github.io/wordnest/share.html#zXyz...
export async function buildShareUrl({ title, words, includeNotes = true }, baseUrl) {
  const token = await encodeShare({
    title: cleanText(title, 60),
    words: words.slice(0, MAX_SHARE_WORDS).map((w) => ({
      word: w.word,
      note: includeNotes ? cleanText(w.note, 200) : "",
      category: w.category,
    })),
  });
  const url = new URL("share.html", baseUrl);
  url.hash = token;
  if (url.href.length > MAX_LINK_LENGTH) {
    throw new Error("This list is too long for a link. Share fewer words, or export a CSV file.");
  }
  return url.href;
}
