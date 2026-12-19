# CBT Trainer: handoff (19 Dec 2026, after v1.6.0)

## 1. Project and audience
Study app for Dr. Isabella Navarro (incoming first-year psychiatry resident, MMWGH) and fellow residents, built from ONE book: *The Comprehensive Clinician's Guide to Cognitive Behavioral Therapy* (Sokol & Fox, 2019, 10 chapters, 240 pages).
- Repo: https://github.com/isaymotion/CBT. `main` = the published site. `dev-tools` = build scripts, extracted data, tests (never published).
- Live: https://isaymotion.github.io/CBT/ (GitHub Pages, deploy from `main` / root). The session's shell cannot reach that host; ask her to confirm it updated.
- Claude project: "CBT". Project doc `claude/cbt-trainer-build-notes.md` has the release-by-release record.

## 2. Fixed rules
- Skills to load first: `isaymotion-study-app` and `isaymotion-app-design` (they own delivery, shell, QA). `usap-tayo-integration` for Tagalog.
- Content only from the book, paraphrased, with book page numbers (`p`). No runs of 12+ copied words. Never reproduce worksheets or scales item by item (CTRS shows item names + short gist only).
- Items not taken from the book's own examples are tagged `src: "practice"` and shown as "Practice item".
- Attribution, exact: `App created by Isabella Navarro, MD. Latest version <Month YYYY>. isaymotion@gmail.com`.
- Storage prefix `ct:v1:`; cache prefix `cbt-`; hue teal (185). Icon is her pixel-art image on dark slate `#33434F` (source `icon-src.png`).
- Bonus chapters are the one exception to "only the book": she may attach another source and ask for a bonus chapter. It is numbered from 11, labelled "Bonus 1", "Bonus 2", ... everywhere (never "Chapter 11"; the number is `n - 10`), carries no page numbers, and credits its source on the chapter page, in the footer disclaimer and in the README. Same paraphrase rule, checked against the source text.
- No patient data anywhere; worksheets and write-up carry de-identify notices.
- Tagalog wording is original, NOT from the book, marked draft until she reviews it.
- Her preference: use subagents (Sonnet) for extraction and other simple work; keep design, clinical decisions and final review yourself.
- Push straight to `main` when a release passes checks (she gave repo access for this). Commit as `Isabella Navarro <isaymotion@gmail.com>`.

## 3. Architecture and data
Plain HTML/CSS/JS, no build step for the site. `index.html`, `css/app.css`, `js/app.js` (shell + all screens in one IIFE), `js/skins.js`, `js/offline.js`, `sw.js`, `offline-files.json`, `data/*.js`.
Screens are `VIEWS.<key>` functions in `js/app.js`, routed by hash (`#/key/arg1/arg2`), with `AFTER.<key>` for events, `NAV` for menu and home tiles, `SEARCH_INDEX` for search. The source of each release's screens is kept in `src/views.js` .. `views4.js` (already spliced into `app.js`; edit `app.js` directly now and keep `src/` only as reference).

Data files (generated; do not hand-edit, rebuild instead):
| File | Global | Built by | Shape (tiny example) |
|---|---|---|---|
| `data/chapters.js` | `CBT_CHAPTERS` | build_data.py | `{n:5,title,pages,notes:[{h,p,points:[]}],hy:[]}`; a bonus chapter adds `bonus:true, source:{short,cite,url,license}` and has `pages:""` |
| `data/cards.js` | `CBT_CARDS` | build_data.py | `{id:"c5-12",ch:5,q,a,p}` (ids are index-based: only append) |
| `data/quiz.js` | `CBT_QUIZ` | build_data.py | `{id:"q5-3",ch,q,opts:[4],a:0,why,p}` |
| `data/glossary.js` | `CBT_GLOSSARY` | build_data.py | `{term,def,p,ch}` |
| `data/models.js` | `CBT_MODELS` | build_data.py | `{models:[{id,ch,title,p,intro,steps:[{label,detail}],notes}],tools:[{id:"5:pie-chart",ch,name,p,what,when,how:[]}]}` |
| `data/drills.js` | `CBT_DRILLS` | build_data.py | sorter, whichTool, errors, errorDefs, concepts, doubtLabels, compActions, arrows, session, sessionFlaws, goalDrill, ctrs |
| `data/extras.js` | `CBT_EXTRAS` | build_extras.py | socratic, copingCards, safetyPlan, writeup, writeupTips, distortions, goals, goalDrill, pdBeliefs, ctr, tagalog (list is INSIDE build_extras.py), ws (worksheet examples) |
| `data/deep.js` | `CBT_DEEP` | build_deep.py | `{subs:{6:[{id,title,pages,summary,model,sections,interventions,pitfalls}]},walks:[{id,ch,title,p,kase,steps:[{stage,what}],lesson}],checks:{6:[{skill,p,link}]}}` |

Inputs: `extract/bonusNN.json` (bonus chapters, same keys as a chapter file plus `bonus` and `source`, no `p`; build_data.py picks up every file and checks `n` is 11, 12, ...), `extract/chNN.json` (round one, spec `extract/SPEC.md`), `extract/deepNN.json` (round two, spec `extract/SPEC2.md`), `extract/_pass2.json` and `_deep_cq.json` (intermediate, regenerated).

## 4. Recipe for a content or feature unit
1. If new book content is needed: have her re-attach the PDF, run `pdftotext` + `split_book.py`, give a Sonnet subagent the relevant spec and chapter file, have it write JSON into `extract/`.
2. Rebuild data: `build_deep.py` then `build_data.py` (order matters: deep writes `_deep_cq.json`, which build_data appends to cards and quiz), then `build_extras.py`.
3. Add or change screens in `CBT/js/app.js` (insert before `/* ===== Router ===== */`), styles at the end of `css/app.css`, script tags in `index.html`, new data files in `sw.js` CORE.
4. Bump the version in THREE places: `data/app-meta.js`, `sw.js` (`PREFIX + 'x.y.z'`), and a new first entry in `data/changelog.js`. Update `README.md`.
5. Run `make_offline_list.py`, then the checks in section 5. Delete `_qa/`.
6. `git fetch origin main` and rebase first (other chats also release to `main`), then commit, push, update this file and the project build notes.

Bonus chapter recipe: `pdftotext -layout <source.pdf> book/bonusNN.txt`, write `extract/bonusNN.json`, rebuild, fix anything listed in `extract/_overlap.json` (12-word window for bonus sources), add its routes to `tests/smoke.py`. In `app.js` always label chapters through `chName(n)`, `chNum(c)`, `chBadge(c)` and `chSrc(c)`, never `'Chapter ' + n`.

## 5. Commands
```
# restore (work folder layout: ./CBT = main, tools beside it)
mkdir work && cd work
git clone https://github.com/isaymotion/CBT CBT            # main; add the repo to the session first (add_repo, push access)
git clone -b dev-tools https://github.com/isaymotion/CBT tools && cp -r tools/* . 
# optional book text (only when extracting new content or running the overlap check)
mkdir book && pdftotext -layout <book.pdf> book/full.txt && python3 -I split_book.py
# optional bonus source text (only for the copied-text check on bonus chapters; she re-attaches the StatPearls PDFs)
pdftotext -layout <person-centered.pdf> book/bonus01.txt ; pdftotext -layout <cbt.pdf> book/bonus02.txt
# rebuild data
python3 -I build_deep.py && python3 -I build_data.py && python3 -I build_extras.py
# checks (S = the isaymotion-app-design skill folder)
cd CBT && node --check js/app.js
python3 $S/scripts/make_offline_list.py . && python3 $S/scripts/check_sw.py . && python3 $S/scripts/check_design.py . --browser && rm -rf _qa
# flow tests: serve CBT on port 8765 first
(cd CBT && python3 -m http.server 8765 &) ; python3 tests/smoke.py ; python3 tests/inter.py ; python3 tests/inter2.py ; python3 tests/bk.py
```
`tests/shots.py` takes phone screenshots of the routes listed in it into `/tmp/s<N>.png` (edit the list; look at them before a release).
Passing: `PASS` from both check scripts; smoke prints `phone errors []` and `desk errors []` with no route lines; inter scripts end with `errors []`; bk prints `roundtrip missing []` and an offline h1.

## 6. Status
| Release | Contents | State |
|---|---|---|
| 1.0.0 | Shell, 10 chapters, flashcards, quiz, glossary, high-yield, conceptualization builder, downward arrow, sorter, Which tool?, error spotter, session sequencer, CTRS rater, model maps, tool library | pushed |
| 1.1.0 | Worksheets (5), write-up coach, Socratic bank, compare models, coping cards, safety plan, Sa Tagalog | pushed |
| 1.2.0 | Sub-chapters for Ch 5 (6), 6 (9), 9 (6); 34 walkthroughs; skill checklists; more cards and quiz | pushed |
| 1.3.0 | Problem list and goals + rewrite drill, PD belief table + drill, CT-R notes | pushed |
| 1.4.0 | Section list beside the text, Jump to a section bar, Aa > Section list (released from another chat; not in `src/`) | pushed |
| 1.5.0 | Bonus chapter 11: Person-centered therapy (Rogerian therapy), from Yao & Kabir, StatPearls 2023 (NBK589708): 11 note sections, 29 cards, 14 quiz, 13 glossary terms, 2 model maps, 2 tools | pushed |
| 1.6.0 | Bonus 2 (chapter 12): Cognitive behavior therapy overview, from Chand, Kuckel & Huecker, StatPearls 2023 (NBK470241): 9 note sections, 39 cards, 18 quiz, 16 glossary terms, 3 model maps, no tools. Bonus chapters renumbered Bonus 1 / Bonus 2 | pushed |
Counts: 535 cards, 276 quiz, 203 glossary terms, 38 models, 145 tools, 112 Socratic questions, 25 coping cards, 20 Tagalog drafts.

## 7. Next steps (do step 1 as soon as she sends her Tagalog edits; otherwise ask which of 2 to 4)
1. Her review of the 20 Tagalog drafts (edit the `tagalog` list in `build_extras.py`, rebuild). IN PROGRESS: she chose this step and was shown all 20 on 18 Dec; waiting for her edits (unmentioned numbers count as approved) and her answer on whether the "draft" label comes off. Claude flagged 1 (loses the "trigger" sense), 9 (adds "kung totoo po iyon" and "bilang tao"), 10 and 20 ("nababagabag", "takdang gawain" may be stiff) and 11 (long).
2. Usap Tayo (repo isaymotion/Tagalog): add a link or deep link to CBT Trainer's `#/tagalog`.
3. Write-up coach: load a PsychInterview case export (repo case-psychinterview; read its export format first).
4. Add CBT Trainer (`https://isaymotion.github.io/CBT/`) to `APP_LINKS` in the other apps, and to the cross-book Topic Review (skill `topic-review-cross-book`).
Next version: 1.6.1 for fixes (the Tagalog review) or 1.7.0 for a feature; cache name follows the version.
Known loose ends: about 25 wordy points in the Chapter 6 sub-chapters; not every quiz item was verified against the book (samples held).

## 8. Pitfalls learned
- Pushing needs the repo attached to the session (`add_repo` with push access); otherwise the git proxy returns 403. `gh` GraphQL and the Pages API are blocked: she must toggle Pages herself.
- Playwright: clicking inputs near the bottom gets intercepted by the tab bar, and `.seg` radios overlay their labels. Click via `page.evaluate(el.click())`.
- `tests/inter.py` hard-codes the Chapter 1 quiz length (19). Update it if Chapter 1 quiz grows.
- Card and quiz ids are positional. Append new items; never reorder or delete, or saved progress shifts.
- The scaffold put a literal `\'` in the footer disclaimer; fixed by hand in `index.html`.
- `mtRender` (model rebuild) is shared with the safety plan test via `mt.links`; keep that branch when editing.
- `main` can move under you: 1.4.0 was pushed from another chat while this one was working, so a push was rejected and the release had to be rebased and renumbered. Fetch before choosing a version number. After a rebase, check `data/changelog.js` by loading it in node; git merged the two top entries into one broken object.
- Glossary keeps the first definition of a term, so a bonus term that the book already defines is silently dropped ("intermediate beliefs"); also remove near-duplicates by hand ("core beliefs" vs the book's "core belief").
- Dropped on purpose: an assembled "suicidality" model (book gives none) and two "I feel that" sorter items (not in the book).

## 9. Files to re-attach
`The_Comprehensive_Clinicians_Guide_to_CBT.pdf`, and for the bonus chapter the StatPearls PDFs (Person-Centered Therapy, NBK589708; Cognitive Behavior Therapy, NBK470241). Needed only to extract new content or run the copied-text check; not needed for features, fixes, Tagalog edits or cross-app links.
