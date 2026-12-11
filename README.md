# WordNest – Grow your words

WordNest is a web app that helps English learners **discover, save, practice and review** English words.
It uses real dictionary data (definitions, pronunciation, examples), a personal word bank, flashcards,
quizzes and spaced repetition. There is no account: everything is saved in the browser.

**Live site:** `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`  ← replace after deployment
**Course:** WDD 330 – Final Project · **Author:** José Okitandende Okungu

## Features

| # | Feature | Where |
|---|---------|-------|
| 1 | Word search with definitions, phonetics, examples, synonyms | `index.html`, `word.html` |
| 2 | Audio pronunciation (dictionary audio, browser voice as fallback) | `js/audio.js` |
| 3 | Personal word bank: save, note, delete | `wordbank.html` |
| 4 | Categories, status, filters and sorting | `wordbank.html`, `js/filters.js` |
| 5 | Flashcard study mode | `flashcards.html` |
| 6 | Quiz: definition→word, word→definition, fill in the blank | `quiz.html`, `js/questions.js` |
| 7 | Spaced repetition and Daily Review | `js/srs.js`, `quiz.html?mode=daily` |
| 8 | Word of the Day | `js/daily.js` |
| 9 | Progress: streak, 7-day chart, badges, quiz history | `progress.html` |
| 10 | Settings: theme, daily goal, backup/restore, reset | `settings.html` |
| 11 | Offline mode: works without internet after the first visit | `sw.js`, `js/pwa.js` |
| 12 | Optional translation notes (French or Swahili) | `js/translate.js`, Settings |
| 13 | Import a word list from a CSV file, export words to CSV | `js/csv.js`, `js/wordbank-tools.js` |
| 14 | Share a word list with a link | `js/share.js`, `share.html` |

## External data sources (no API key needed)

- **Free Dictionary API** – `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`
  Used for: word, phonetic, audio URL, part of speech, definitions, examples, synonyms.
- **MyMemory Translation API** (optional, off by default) – `https://api.mymemory.translated.net/get?q={word}&langpair=en|fr`
  Used for: translation suggestions (French or Swahili) that the learner can add to a word's note.
  When the option is on, the looked-up word is sent to this service. Suggestions can be wrong, so the learner always chooses.
- **Datamuse API** – `https://api.datamuse.com/sug`, `/words?sp=`
  Used for: search autocomplete, "Did you mean…?" spelling suggestions, look-alike words for quiz answers.

## Data saved in the browser (localStorage)

| Key | Content |
|-----|---------|
| `wordnest_words` | Saved words with level, status, category, note and next review date |
| `wordnest_categories` | Custom categories |
| `wordnest_stats` | Quiz history and cards answered per day (streak, chart) |
| `wordnest_settings` | Theme, daily goal, audio option |
| `wordnest_daily` | Today's Word of the Day (cache) |
| `wordnest_cache` | Last 50 dictionary lookups (offline lookups) |
| `wordnest_translations` | Last 100 translation suggestions |

Users can export all of this to a JSON file and restore it from **Settings**.

## Project structure

```
index.html  word.html  wordbank.html  flashcards.html  quiz.html  progress.html  settings.html  share.html
manifest.json  sw.js
css/   variables · base · layout · components · word · wordbank · flashcards · quiz · progress · settings
js/    main · theme · storage · api · search · word · wordbank · filters · categories
       flashcards · questions · quiz · srs · daily · stats · achievements · progress
       settings · backup · audio · pwa · utils
       translate · csv · wordlist · share · share-page · wordbank-tools
data/  categories.json · starter-words.json · achievements.json
images/ logo.svg · icon-192.png · icon-512.png · icon-maskable-512.png
docs/  TESTING.md
tools/ update-sw.mjs
```

JavaScript is written as ES modules. Modules that only calculate (`srs.js`, `stats.js`, `filters.js`,
`questions.js`, `backup.js`) do not touch the page, which makes them easy to test.

## Run it on your computer

ES modules and `fetch()` do not work when you double-click a file. Use a local server:

1. Open the folder in VS Code and install the **Live Server** extension, then click **Go Live**; or
2. In a terminal inside the folder: `python3 -m http.server 8000` and open `http://localhost:8000`.

Offline mode is switched off on `localhost` so that it does not hide your changes. To test it there, open `http://localhost:8000/index.html?sw`.

## Deploy to GitHub Pages

1. Create an empty repository on GitHub (for example `wordnest`).
2. In the project folder, first refresh the offline file list, then publish:
   ```
   node tools/update-sw.mjs
   git init
   git add .
   git commit -m "WordNest final project"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/wordnest.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Wait one or two minutes, then open `https://YOUR-USERNAME.github.io/wordnest/`.

All paths in the project are relative, so the site works from a sub-folder like `/wordnest/`.

## Accessibility

- Semantic HTML (header, nav, main), one `h1` per page, "Skip to main content" link.
- Every form field has a label; icon buttons have `aria-label`.
- Colours checked for WCAG AA contrast in light and dark mode. Correct/wrong answers use text and symbols, not colour alone.
- Everything works with the keyboard, with visible focus outlines. Animations stop when the user asks for reduced motion.
- Touch targets are at least 44 px.

## Known limits

- Searching a **new** word needs internet. Words searched before (last 50), saved words, flashcards, quizzes, progress and settings work offline.
- Data lives in one browser. Use Export/Import to move it to another device.
- Dictionary data is English only. Some words have no audio or no example sentence.

## CSV files and shared lists

**Import (Words page → "Import, export and share").** One word per row. Optional columns: `note`, `category`, `definition`
(header row optional; commas, semicolons and tabs are detected). Example:

```
word;note;category
resilient;résilient;School
borrow;emprunter;Daily Life
```

Up to 500 words, 1 MB. New words can be looked up in the dictionary while importing. Words already saved are skipped.
**Export** writes the same format (with a BOM so Excel shows accents; choose `;` for Excel in French).

**Share link.** The words shown in the word bank (use the filters to choose) become a link such as
`.../share.html#zq1YqU7...`. There is no server: the list is compressed and stored inside the link after the `#`,
so it is never sent to any server. The receiver sees the list and chooses to add it. Notes are optional, progress is never shared.
Imported and shared text is checked and cleaned before use (length limits, allowed characters, size limit on decompression).

## Offline mode

A service worker (`sw.js`) saves all app files in the browser on the first visit. After that WordNest opens
and works without internet, and the app shows a message when it is offline. When you publish a new version,
run `node tools/update-sw.mjs` first: it lists the files and changes the cache version. Visitors then see
"A new version of WordNest is ready" and can reload.

## Ideas for later

Translation notes in French and Swahili, importing word lists from CSV, sharing a word list by link.

## Credits

Definitions and audio: Free Dictionary API (dictionaryapi.dev). Word suggestions: Datamuse (datamuse.com).
Fonts: Poppins and Inter (Google Fonts).
