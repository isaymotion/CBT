# CBT Trainer dev tools (not published)

Build scripts, extracted study data and tests for https://github.com/isaymotion/CBT. Read `HANDOFF.md` first.

Layout expected at run time (one work folder):
```
work/
  CBT/            clone of the main branch (the site)
  build_data.py build_deep.py build_extras.py split_book.py icon-src.png
  extract/        chNN.json, deepNN.json, SPEC.md, SPEC2.md
  src/            reference copies of the screens already spliced into CBT/js/app.js
  tests/          smoke.py inter.py inter2.py bk.py  (serve CBT on port 8765 first)
  book/           NOT in git: book text from pdftotext (copyrighted), only for new extraction
```
Run every script from `work/`. The book PDF and its text are never committed.
