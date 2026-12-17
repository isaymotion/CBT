# Deep-content extraction spec (second round)

Private study app for a psychiatry resident. ONE source: *The Comprehensive Clinician's Guide to Cognitive Behavioral Therapy* (Sokol & Fox, 2019). Chapter text: `book/chNN.txt` with `===== BOOK PAGE n =====` markers. The first-round extraction for each chapter is at `extract/chNN.json` (read it so you do not repeat its flashcards and quiz questions, and so you can reuse its `models[].id` values).

## Hard rules (same as round one)
1. Only the book. Every clinical statement must be supported by the chapter text. No outside knowledge.
2. Paraphrase in your own words. Never copy more than 12 consecutive words. Do not reproduce worksheets, scales or handouts item by item; say what they are for and how they are used.
3. Every `p` is the BOOK PAGE where the support is.
4. Plain clinical English, the book's own terms, no markdown in strings, no em dashes.
5. Read the WHOLE chapter file first (Read tool, in chunks). Write valid UTF-8 JSON with the Write tool to `extract/deepNN.json`, then validate: `python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));print({k:(len(v) if isinstance(v,list) else v) for k,v in d.items()})" <file>`.
6. Do not touch any other file.

## Output: one file per chapter

```json
{
  "ch": 6,
  "subs": [
    { "id": "gad", "title": "Generalized anxiety disorder", "pages": "121-124",
      "summary": "2-3 sentences on what this part teaches",
      "model": "gad",
      "sections": [ { "h": "heading", "p": 121, "points": ["one idea per string, 12-35 words"] } ],
      "interventions": [ { "name": "Worry time", "p": 122, "steps": ["what the clinician does, in order"] } ],
      "pitfalls": ["things the book warns about for this topic"] }
  ],
  "walkthroughs": [
    { "id": "ch6-skyler", "title": "Skyler: contamination fear", "p": 143,
      "case": "1-2 sentence neutral description of the client and problem",
      "steps": [ { "stage": "Trigger", "what": "what happened or what the clinician did at this point, 1-2 sentences" } ],
      "lesson": "the teaching point the book draws from this case" }
  ],
  "checklist": [ { "skill": "I can ...", "p": 119, "link": "#/worksheet/hierarchy" } ],
  "cards": [ { "q": "", "a": "", "p": 0 } ],
  "quiz": [ { "q": "", "opts": ["","","",""], "a": 0, "why": "", "p": 0 } ]
}
```

- `subs`: ONLY for chapters 5, 6 and 9 (empty list for the others). Each sub-chapter is a fuller treatment than round one: 4-8 `sections` with 4-7 points each, covering in the book's order how the problem is understood (the cognitive model for it), assessment, each intervention and how it is run, and what to watch for. `model` is the matching id from round one's `models` for that chapter, or null. `interventions` lists every intervention the book gives for that sub-topic with ordered steps. `pitfalls` may be empty.
- `walkthroughs`: 1-3 per chapter (3-5 for chapters 5, 6, 9), using ONLY the book's own worked cases and clinician-client examples. 5-9 steps each, following the case from the trigger through the thoughts and reactions, to what the clinician did, to the outcome. `stage` is a short label such as Trigger, Automatic thought, Reaction, Doubt label, Clinician question, Intervention, New conclusion, Homework, Outcome. If the chapter has no worked case, use the best extended example it gives; if there is none, give an empty list.
- `checklist`: 5-8 skill statements per chapter, each starting "I can", naming something the resident should be able to DO after the chapter. `link` is the most relevant app screen from this list, or null: `#/drill/sorter` (cognitive model sorter), `#/arrow` (downward arrow trainer), `#/concept` (doubt conceptualization builder), `#/drill/tool` (which tool), `#/drill/errors` (anxiety error spotter), `#/session` (session sequencer), `#/drill/flaws` (what is missing in a session), `#/ctrs` (CTRS self-rater), `#/models` (model maps), `#/worksheet/thought`, `#/worksheet/pie`, `#/worksheet/continuum`, `#/worksheet/activity`, `#/worksheet/hierarchy`, `#/writeup` (case write-up coach), `#/socratic` (question bank), `#/coping` (coping cards), `#/safety-plan`, `#/compare` (compare models), `#/tools` (tool library).
- `cards` and `quiz`: NEW items only, testing the deeper material (interventions step order, the walkthrough cases, pitfalls). Do not repeat or reword round-one items. Chapters 5, 6, 9: 20-25 cards and 10-12 quiz. Other chapters: 6-8 cards and 4-5 quiz. Quiz has four options, one correct, `a` is the 0-based index, vary its position, distractors from the same chapter, no "all of the above".

## Final message
Files written, validation output, and anything you were unsure about or that the text did not support.
