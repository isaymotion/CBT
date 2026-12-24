# CBT Trainer

Learn the cognitive model, practise conceptualization and technique choice, and rehearse session structure. It runs entirely in the browser, works offline after the first visit, and can be installed on phones and desktops.

**Live site:** https://isaymotion.github.io/CBT/ (after GitHub Pages is switched on; see below)

## Features

Study content is drawn from *The Comprehensive Clinician's Guide to Cognitive Behavioral Therapy* (Sokol & Fox, 2019), paraphrased, with book page numbers. The exception is the bonus chapters, which are labelled as such in the app and each credit their own source.

- **Chapters**: notes for all 10 chapters, high-yield points, tap-to-define glossary terms.
- **Bonus 2**: Cognitive behavior therapy overview, paraphrased from Chand SP, Kuckel DP, Huecker MR, *Cognitive Behavior Therapy*, StatPearls, 2023 (https://www.ncbi.nlm.nih.gov/books/NBK470241/). Notes, flashcards, quiz, glossary terms and three model maps; no book page numbers.
- **Bonus 1**: Person-centered therapy (Rogerian therapy), paraphrased from Yao L, Kabir R, *Person-Centered Therapy (Rogerian Therapy)*, StatPearls, 2023 (https://www.ncbi.nlm.nih.gov/books/NBK589708/). It has its own notes, flashcards, quiz, glossary terms and two model maps, and shows no book page numbers.
- **Flashcards** with spaced repetition (4 ratings, up to 20 new cards a day) and a **quiz** per chapter plus a mixed round.
- **Doubt conceptualization builder**: values, history, doubt label, assumptions, compensatory actions, then compare with the model answer.
- **Downward arrow trainer**: choose the next question until the doubt label appears.
- **Drills**: cognitive model sorter, Which tool?, anxiety error spotter.
- **Session structure sequencer** and a "What is missing?" round.
- **CTRS self-rater**: rate your own sessions on the 11 areas and track totals (item names and short reminders only; use the book for the full scale).
- **Model maps** for every cognitive model, with a rebuild-from-memory mode, and a **tool library** of every technique.
- **How to Use** (menu > How to Use): short guides to each part of the app, with a guided tour on the real screens. The words and steps are in `data/howto.js`; `js/tour.js` is the shared engine and is the same file in every app.
- **High-yield tools** (1.9.0): **Hide key facts** turns each bold fact into a blank to tap; **Create PDF** (`#/hy-pdf`) saves one chapter or all chapters as an answer key or fill-in worksheet, A4 or Letter. The key facts are the `**bold**` words in the high-yield points of `data/chapters.js`. `js/study-tools.js` holds both; `js/pdf.js` and `js/pdf-fonts.js` (from the Stahl app, no dependencies) write the file.
- **Present mode** (1.9.0): `#/c/<chapter>/present`, a chapter as slides in three lengths, with notes, a time limit, a presenter window and PowerPoint export. The engine (`js/present.js`, `css/present.css`, `js/present-pptx.js`, `js/pptxgen.js`) is shared with Stahl, Kaplan and DSM-5-TR; `talk()` in `js/app.js` turns the chapter data into what it reads, so slides always match the notes.
- **Listen** (1.9.0): reads a chapter or the high-yield points aloud with the device voice. The player is the shared [isabella-voice](https://github.com/isaymotion/isabella-voice) one; `js/listen.js` only turns this app's content into text. Without the player the app works as before, with no Listen buttons.
- High-yield page, glossary, search (press `/`), back and forward buttons, light/dark theme, text size, What's new, backup (export, import, undo) and an offline copy.
- No build step, no accounts, no tracking. Progress is saved in the browser on each device.

Added in 1.1.0: interactive worksheets (thought register, pie chart, continuum, activity schedule, fear hierarchy), case write-up coach, Socratic question bank, model compare, coping card deck, safety plan walkthrough, and a draft Tagalog question set (original wording, pending review).
Added in 1.2.0: in-depth sub-chapters for Chapters 5, 6 and 9, "How the book does it" case walkthroughs and a "Can you do this?" skill checklist for every chapter, plus more flashcards and quiz questions.
Added in 1.6.0: a second bonus chapter, an overview of cognitive behavior therapy from StatPearls (origins, cognitive distortions, core and intermediate beliefs, session order, use in anxiety, depression and ADHD). Bonus chapters are now numbered Bonus 1 and Bonus 2.

Added in 1.5.0: a bonus chapter on person-centered (Rogerian) therapy from StatPearls, with flashcards, a quiz, glossary terms and two model maps.

Added in 1.3.0: problem list and goals with a rewrite drill, personality disorder belief table with a drill, and CT-R notes for psychosis.

## Files to upload

Upload everything in this folder to the root of the repository, keeping the folder structure:

```
.nojekyll               (empty file; tells GitHub Pages not to run Jekyll)
README.md
index.html              App shell (top bar, sidebar menu, footer, bottom tabs)
css/app.css             Styles (light and dark themes)
js/app.js               Router, menu, views (VIEWS), navigation (NAV), search, theme, backup
data/app-meta.js        App name, version, attribution (window.APP_META), menu links (window.APP_LINKS)
                        and the commented MIGRATE_KEYS example
data/changelog.js       What's new entries (window.APP_CHANGELOG)
data/hospital.js        Hospital, program, posts and year levels (window.HOSPITAL), shared across apps
data/strings.js         Shell UI strings in English and Tagalog (window.STRINGS)
data/chapters.js        Chapter notes and high-yield points
data/cards.js           Flashcards
data/quiz.js            Quiz questions
data/glossary.js        Glossary
data/models.js          Model maps and tool library
data/drills.js          Practice drills, cases, session structure, CTRS item names
data/deep.js            Sub-chapters (Chapters 5, 6, 9), case walkthroughs, skill checklists
data/extras.js          Worksheet examples, Socratic questions, coping cards, safety plan, write-up format, Tagalog drafts
js/study-tools.js        High-yield tools and PDF pages
js/pdf.js, pdf-fonts.js  PDF writer and its fonts
js/listen.js             Text for the shared read-aloud player
js/present.js            Present mode engine (with present-pptx.js and pptxgen.js for PowerPoint)
css/present.css          Present mode styles
js/skins.js, js/offline.js   Shared colour themes and Offline copy panel
offline-files.json      File list for the Offline copy panel (regenerate on every publish)
icons/                  icon-192.png, icon-512.png, icon-maskable-512.png (required),
                        favicon-32.png, favicon-64.png, apple-touch-icon.png (recommended)
manifest.webmanifest    Install metadata
sw.js                   Offline cache
```

The header logo uses `icons/icon-192.png`.

## Publish on GitHub Pages

1. Create a new repository named `cbt` on GitHub and upload all files in this folder, keeping the folder structure.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.
4. After a minute the site is live at `https://isaymotion.github.io/CBT/`.
5. On a phone, open that link, then use **Add to Home Screen** (iPhone Safari) or **Install app** (Android Chrome).

There is no build step and no dependencies. To preview locally, run `python3 -m http.server` in this folder and visit `http://localhost:8000`.

## Adding a screen

1. In `js/app.js`, inside the `APP VIEWS` section, add `VIEWS.myscreen = function (arg) { return '<div class="wrap page">...</div>'; };` (use `esc()` on any data).
2. Add one entry to the `NAV` array: `{ label: 'My screen', href: '#/myscreen', icon: 'star', group: 'Screens' }`. That adds it to the sidebar, the drawer and the home tiles.
3. Optional: add rows to `SEARCH_INDEX` (`{title, text, href, kind}`) so the screen shows up in search.
4. Add an entry to the top of `data/changelog.js` and bump the version (below).

Reusable CSS classes are in `css/app.css`: `btn`, `btn--solid`, `link-btn`, `filters`/`filter`, `seg`, `card`, `row`, `callout`, `table-wrap`, `page`/`page__head`, `crumb`, `empty`, `badge`, `meter`. The `#/example` screen shows them. Flashcards, quizzes and spaced repetition are not included; copy them from the Stahl or DSMVapp repos if a study app needs them.

## Shared data, languages and other apps

- `data/hospital.js` defines `window.HOSPITAL` (hospital name, program, province, posts, year levels, form prefix). It is shared across the apps: edit it in one place and copy the file to the others instead of hardcoding these values.
- `data/strings.js` defines `window.STRINGS = { en, tl }` for the shell's own UI text. Use `t('key')` in `js/app.js`; it falls back to English, then to the key. The Tagalog values are a draft until Dr. Navarro reviews them. Add the same key to both languages when you add shell text.
- `window.APP_LINKS` (in `data/app-meta.js`) feeds the "Other apps" menu group. The entry matching this app's own repo slug is skipped, so the same list works in every app. These links never appear in the home tiles, search or tab bar.
- `window.MIGRATE_KEYS` (optional; a commented example is in `data/app-meta.js`) is for a restyled app whose storage prefix changed: at startup each saved key under an old prefix is copied under the new prefix and the old key removed, so saved progress survives.

## Version and What's new

- The app version is a semantic version string (for example `1.0.0`). It lives in `data/app-meta.js` (`version`), in the first entry of `data/changelog.js`, and in `sw.js` (`VERSION`).
- `data/changelog.js` is newest first. Each entry is `{version, date, title, items:[{type, text}]}` where `date` is ISO `YYYY-MM-DD` and `type` is `feature`, `update`, `correction` or `content`. Write plain sentences, sentence-case titles, no emoji, and start an item with the feature name and a colon.
- For every release: add the changelog entry at the top, update `version` in `data/app-meta.js`, set `VERSION` in `sw.js` to the same version (this makes returning users get the new files), and update "Latest version December 2026" in `index.html`, `data/app-meta.js` and this README.
- The unseen badge is keyed on the version string: visitors see a count of entries newer than the last version they opened on the What's new page.
- Storage keys start with `ct:v1:`, and cache names start with `cbt-`. All isaymotion apps share one origin (`isaymotion.github.io`), so keep both unique per app. Do not change them after release, or saved data will be lost.

## Attribution

App created by Isabella Navarro, MD. Latest version December 2026. isaymotion@gmail.com

An independent study aid for psychiatry residents built from The Comprehensive Clinician's Guide to Cognitive Behavioral Therapy (Sokol & Fox, 2019). Not affiliated with or endorsed by the author or publisher. The bonus chapters are not from the book: they are paraphrased from two StatPearls articles (2023), Person-Centered Therapy (Rogerian Therapy) by Yao & Kabir, and Cognitive Behavior Therapy by Chand, Kuckel & Huecker. Not a substitute for the source book or for clinical judgment.
