// sw.js - service worker: lets WordNest open and work without internet.
//
// HOW IT WORKS
//  1. On the first visit, every file of the app is saved in the browser cache ("precache").
//  2. After that, our own files always come from the cache (fast, works offline).
//  3. Dictionary/Datamuse requests are NOT touched: the app handles them itself (js/api.js).
//  4. Google Fonts are cached the first time they load.
//
// BEFORE EACH DEPLOY run:  node tools/update-sw.mjs
// It rewrites the block below and changes VERSION, so users get the new files.

// <GENERATED-START>
const VERSION = "64dfe18ae6";
const ASSETS = [
  "./",
  "css/base.css",
  "css/components.css",
  "css/flashcards.css",
  "css/layout.css",
  "css/progress.css",
  "css/quiz.css",
  "css/settings.css",
  "css/variables.css",
  "css/word.css",
  "css/wordbank.css",
  "data/achievements.json",
  "data/categories.json",
  "data/starter-words.json",
  "flashcards.html",
  "images/icon-192.png",
  "images/icon-512.png",
  "images/icon-maskable-512.png",
  "images/logo.svg",
  "index.html",
  "js/achievements.js",
  "js/api.js",
  "js/audio.js",
  "js/backup.js",
  "js/categories.js",
  "js/csv.js",
  "js/daily.js",
  "js/filters.js",
  "js/flashcards.js",
  "js/main.js",
  "js/progress.js",
  "js/pwa.js",
  "js/questions.js",
  "js/quiz.js",
  "js/search.js",
  "js/settings.js",
  "js/share-page.js",
  "js/share.js",
  "js/srs.js",
  "js/stats.js",
  "js/storage.js",
  "js/theme.js",
  "js/translate.js",
  "js/utils.js",
  "js/word.js",
  "js/wordbank-tools.js",
  "js/wordbank.js",
  "js/wordlist.js",
  "manifest.json",
  "progress.html",
  "quiz.html",
  "settings.html",
  "share.html",
  "word.html",
  "wordbank.html"
];
// <GENERATED-END>

const CACHE = `wordnest-${VERSION}`;
const FONT_CACHE = "wordnest-fonts";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)));
  // no skipWaiting here: the page asks the user before switching (see js/pwa.js)
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith("wordnest-") && name !== CACHE && name !== FONT_CACHE)
          .map((name) => caches.delete(name)) // remove old versions
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(cacheFirst(request));
  } else if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(staleWhileRevalidate(request));
  }
  // any other website (dictionary API, Datamuse, audio files): not our business
});

// Our own files: cache first. ignoreSearch makes word.html?word=hello use the cached word.html
async function cacheFirst(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    return await fetch(request);
  } catch (error) {
    if (request.mode === "navigate") {
      const home = await caches.match("index.html");
      if (home) return home;
    }
    throw error;
  }
}

// Fonts: show the saved copy now, refresh it in the background
async function staleWhileRevalidate(request) {
  const cache = await caches.open(FONT_CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok || response.type === "opaque") cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return cached || (await network) || Response.error();
}
