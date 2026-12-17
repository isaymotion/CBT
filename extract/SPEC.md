# Extraction spec: CBT study app content

You are extracting study content for a psychiatry resident's private study app from ONE source book:
*The Comprehensive Clinician's Guide to Cognitive Behavioral Therapy* (Sokol & Fox, 2019).
The chapter text is in `book/chNN.txt`, with `===== BOOK PAGE n =====` markers.

## Hard rules
1. **Only the book.** Every clinical statement must be supported by the chapter text you were given. No outside knowledge, no other authors, no added techniques, no doses, no statistics that are not in the text.
2. **Paraphrase.** Write in your own words. Never copy a run of more than 12 consecutive words from the book. Short technical terms and worksheet names are fine. Do not reproduce worksheets or scales item by item; describe what they are for and how they are used.
3. **Page numbers.** Every item that has a `p` field gets the BOOK PAGE number where its support is found.
4. **`src` field** (only where the schema shows it): `"book"` when the example comes from the book, `"practice"` when you wrote a short new practice stem. A practice stem is allowed only when its correct answer follows unambiguously from the book's own definitions. Never invent clinical facts in a practice stem.
5. Plain, clear clinical English for a first-year psychiatry resident. Keep the book's terms (doubt label, automatic thought, compensatory action, etc.). No markdown inside strings. Use straight quotes escaped properly. No em dashes; use commas or periods.
6. Output is **valid JSON, UTF-8**, one file per chapter at `extract/chNN.json`. Before finishing, run `python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));print({k:(len(v) if isinstance(v,list) else v) for k,v in d.items()})" <file>` on each file and fix any error. Use the Write tool for the JSON (not shell heredocs).
7. Read the WHOLE chapter file before writing (use Read with offset/limit in chunks; the files are long). Do not skim.
8. Where a chapter has no material for an optional key, give an empty list. Do not pad.

## Keys for EVERY chapter file

```json
{
  "n": 5,
  "title": "Depression",
  "pages": "69-112",
  "notes": [ { "h": "Section heading", "p": 70, "points": ["one idea per string, 12-35 words", "..."] } ],
  "highYield": ["8-12 single-sentence must-know points for this chapter"],
  "glossary": [ { "term": "behavioral activation", "def": "one or two sentences", "p": 70 } ],
  "cards": [ { "q": "question", "a": "short answer, 1-3 sentences", "p": 70 } ],
  "quiz": [ { "q": "stem", "opts": ["A","B","C","D"], "a": 0, "why": "why the right answer is right, per the book", "p": 70 } ],
  "models": [ { "id": "depression", "title": "Cognitive model of depression", "p": 69, "intro": "1-2 sentences", "steps": [ { "label": "short node label", "detail": "1-2 sentences" } ], "notes": ["optional extra points"] } ],
  "tools": [ { "id": "activity-schedule", "name": "Activity schedule", "p": 71, "what": "what it is", "when": "when the book says to use it", "how": ["step", "step"] } ],
  "whichTool": [ { "stem": "short client statement or situation", "answer": "tool id from this chapter's tools", "distractors": ["tool id", "tool id", "tool id"], "why": "per the book", "p": 71, "src": "book" } ],
  "socratic": [ { "purpose": "e.g. Eliciting automatic thoughts", "q": "a question the book suggests the clinician ask", "p": 89 } ],
  "copingCards": [ { "title": "what the card is for", "lines": ["paraphrased line", "..."], "p": 100 } ]
}
```

Sizes: `notes` 5-10 sections with 3-7 points each (cover the whole chapter in order). `glossary` every term the chapter defines. `cards` 20-30 for chapters under 20 pages, 35-45 for chapters 5, 6 and 9. `quiz` 12-15 for short chapters, 20-25 for chapters 5, 6 and 9; four options, one correct, plausible distractors drawn from the same chapter, `a` is the 0-based index, vary the position of the correct answer. `models`: every cognitive model the chapter presents, as an ordered chain (trigger to outcome) of 4-8 steps; for chapter 6 one model per anxiety disorder plus the general anxiety model. `tools`: every named intervention or technique in the chapter; ids are lowercase-hyphenated and stable. `whichTool`: 8-15 per clinical chapter (5-10), 0-6 for chapters 1-4; distractors must be other tool ids from the SAME file. `socratic`: questions the book itself suggests (these are short; quoting a short question is fine). `copingCards`: only where the book gives coping cards; paraphrase, max 4 lines each.

## Extra keys by chapter

**Chapter 1** add:
- `"sorter"`: 40 items `{ "text": "...", "type": "situation|thought|emotion|body|behavior", "src": "book|practice" }`, evenly spread over the five parts of the cognitive model as the book defines them (situation/trigger, automatic thought, emotional reaction, physiological reaction, behavioral reaction). Include the classic traps the book warns about (e.g. a thought phrased as "I feel that...").

**Chapter 2** add:
- `"doubtLabels"`: `{ "undesirable": ["..."], "incompetent": ["..."] }` 10-12 example labels from each theme as the book groups them (sociotropic theme vs autonomous theme). Leave out slurs.
- `"compActions"`: `[ { "group": "Avoidance", "items": ["..."] } ]` as the book groups ineffective compensatory actions, plus `"effective": ["..."]` at top level for the effective strategies it lists.
- `"concepts"`: every worked case in the chapter (the sample doubt conceptualization model first) as `{ "id": "", "title": "short neutral title", "p": 0, "vignette": "3-5 sentence paraphrased case description that does NOT give away the answers", "values": "sociotropy|autonomy|both", "theme": "undesirable|incompetent|both", "history": ["life experiences"], "doubtLabels": ["..."], "assumptionsPos": ["If ..., then ..."], "assumptionsNeg": ["If ..., then ..."], "compensatory": ["..."], "src": "book" }`. Then add practice cases to reach 6 in total, built ONLY by recombining the book's own categories (values, doubt-label themes, assumption forms, the listed compensatory actions) around simple everyday situations of the kind the book uses; mark them `"src": "practice"`.
- `"arrows"`: downward arrow drills `{ "situation": "", "chain": [ { "thought": "automatic thought", "question": "downward arrow question asked next" } ], "label": "doubt label reached", "theme": "undesirable|incompetent", "p": 20, "src": "book|practice" }`. The book's two examples first, then practice chains to reach 10, each 2-3 steps, using only the book's downward arrow questions.
- `"arrowQuestions"`: the downward arrow questions the book lists, and `"arrowPitfalls"`: pitfalls or difficulties the book describes when eliciting doubt labels in this chapter.

**Chapter 3** add:
- `"session"`: the parts of a CBT session in the book's order: `{ "id": "", "name": "", "what": "what happens and why, 1-3 sentences", "p": 0 }`. Break "The Beginning" into its components exactly as the book does.
- `"sessionFlaws"`: 8 items `{ "desc": "3-4 sentence description of a session with ONE part left out or done wrongly", "missing": "session id", "why": "what the book says that part is for", "src": "practice" }`.
- `"goals"`: how the book says to build a problem list and turn problems into treatment goals: `[ { "h": "", "points": ["..."] } ]`, and `"goalDrill"`: 8 items `{ "vague": "a vague client goal", "better": "the same goal restated the way the book recommends", "why": "", "src": "book|practice" }`.
- `"ctrs"`: the Cognitive Therapy Rating Scale as the book presents it: `{ "about": "2-3 sentences: what it is, who wrote it, how it is scored, what score the book gives as the competency threshold", "p": 0, "items": [ { "n": 1, "name": "item name", "gist": "max 25 words in your own words on what a strong performance looks like" } ] }`. Item names only plus your own gist. Do NOT copy the scale's anchor descriptions.

**Chapter 4** add:
- `"writeup"`: the case write-up format in order: `[ { "section": "", "p": 0, "include": ["what belongs in this section"] } ]`, and `"writeupTips"`: scoring or quality points the book gives.
- `"concepts"`: the chapter's example case in the same shape as chapter 2's `concepts` (one item, `"src": "book"`).

**Chapter 5** add:
- `"distortions"`: only if the chapter lists thinking errors or distortions: `[ { "name": "", "def": "", "example": "", "p": 0 } ]`.
- `"baConcepts"`: the key concepts in behavioral activation as the book lists them `[ { "name": "", "detail": "", "p": 0 } ]`.

**Chapter 6** add:
- `"errors"`: 30 drill items for the three anxiety thinking errors the book names: `{ "thought": "anxious thought", "error": "probability|catastrophic|resource", "ask": "the kind of question the book uses to test that error", "src": "book|practice" }`, ten per error, plus `"errorDefs"`: `[ { "error": "", "def": "", "p": 0 } ]`.
- `"exposure"`: `{ "components": ["key components of exposure as the book lists them"], "pitfalls": ["..."], "p": 0 }`.

**Chapter 8** add:
- `"relapseChain"`: the cognitive model of relapse as an ordered list `[ { "label": "", "detail": "", "example": "", "p": 0 } ]` (this may repeat the item in `models`; keep both).

**Chapter 9** add:
- `"pdBeliefs"`: the table or list linking each personality disorder to its core beliefs and strategies, as the book gives it: `[ { "disorder": "", "selfView": "", "beliefs": ["..."], "strategies": ["..."], "p": 0 } ]`. Only what the book states.
- `"safetyPlan"`: the Safety Planning Intervention as the book presents it: `{ "about": "", "p": 0, "steps": [ { "n": 1, "name": "", "detail": "" } ] }`.

**Chapter 10** add:
- `"ctr"`: the recovery-oriented approach the book describes for psychosis: `[ { "h": "", "points": ["..."], "p": 0 } ]`.

## Final message
Reply with: the files written, the validation output for each, and a short list of anything you were unsure about or that the text did not support (so the reviewer can check it).
