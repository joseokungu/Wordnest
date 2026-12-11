# WordNest – manual test checklist

Tick each line on **a phone** and **a computer**. Write the browser and the date at the top.

Device / browser: ______________________   Date: ______________

## Search and word page
- [ ] Search `resilient`: definition, phonetic, examples and synonyms appear
- [ ] Type `resil`: suggestions appear (only one request when typing fast)
- [ ] Search `asdfgh`: "could not find" message and no crash
- [ ] Search `resilent`: "Did you mean: resilient" works
- [ ] Switch the internet off, search a word: a friendly error appears
- [ ] Listen button plays a sound
- [ ] Save word → button becomes "Saved ✓"; saving twice is impossible

## Word bank
- [ ] Saved words appear after reloading the page
- [ ] Note is kept after reload
- [ ] Change category and status; filters and the 3 sort modes work
- [ ] Add a custom category; it stays after reload
- [ ] Delete asks for confirmation

## Study
- [ ] Flashcards: flip with tap and with the Space key; both answer buttons are blocked until the flip
- [ ] Flashcards: summary and "Study missed words"
- [ ] Quiz: the 3 question types; ✓ / ✗ marks; retry missed words
- [ ] Daily review from the home page; "Next review" message; "all caught up" when nothing is due

## Progress and settings
- [ ] Progress: streak, chart, badges and recent quizzes show real numbers
- [ ] Settings: theme (light / dark / device), daily goal, audio on flip
- [ ] Export backup → delete all data → import backup: everything is back
- [ ] Importing a wrong file shows an error and changes nothing

## Offline mode (test on the live https site, or localhost with `?sw`)
- [ ] Open the site once with internet, then reload once
- [ ] DevTools → Application → Service Workers: `sw.js` is "activated"
- [ ] Turn on airplane mode (or DevTools → Network → Offline) and reload: the app opens
- [ ] The "You are offline" message appears; saved words, flashcards, quiz and progress work
- [ ] Search a word you searched before: you see it with "saved copy" message
- [ ] Search a brand-new word offline: a friendly error, no crash
- [ ] Back online: the offline message disappears
- [ ] After a new deploy: "A new version is ready" appears and "Reload now" works

## Translation, CSV and sharing
- [ ] Settings → Translation notes → French. Search `resilient`: a translation card with suggestions appears
- [ ] Tap a suggestion before saving, then Save word: the note is filled. Tap one after saving: the note is updated
- [ ] Words page: "Suggest French translation" fills the note of a word
- [ ] Translation off (default): no translation card and no button
- [ ] Offline: the translation card says it needs internet; nothing crashes
- [ ] Download the CSV template, add 3 words, import it with "Look up definitions": words appear with definitions
- [ ] Import the same file again: "already in your word bank", nothing duplicated
- [ ] Import a file with a semicolon separator and accents, then one with a wrong first column: clear messages
- [ ] Export CSV and open it in Excel / Google Sheets: accents are correct
- [ ] Filter by a category, "Create link", open the link in a private window: the list appears; "Add to my word bank" works
- [ ] Open `share.html` without a list, and with a damaged link: friendly error
- [ ] Copy link works; on a phone the "Share…" button opens the share sheet

## Layout and accessibility
- [ ] 360 px wide (small phone): no sideways scrolling, bottom navigation visible
- [ ] 768 px and 1280 px: sidebar appears on wide screens
- [ ] Dark mode: all text readable on every page
- [ ] Tab key reaches everything in a logical order; focus outline is always visible
- [ ] Skip link appears on first Tab press
- [ ] Zoom to 200 %: nothing is cut off
- [ ] DevTools → Console: no red errors on any page

## Before you submit
- [ ] W3C HTML validator (validator.w3.org) on each page: no errors
- [ ] W3C CSS validator (jigsaw.w3.org/css-validator): no errors
- [ ] Lighthouse (Chrome DevTools) on the live site: Accessibility 90+
- [ ] README has the live site link
- [ ] Trello board shows all cards in "Done"
