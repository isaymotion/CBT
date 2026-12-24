/* What's new. Newest entry FIRST. version = semver string (also the key for the unseen badge),
   date = ISO YYYY-MM-DD. Item type: feature | update | correction | content.
   Optional per item: href (an in-app '#/...' link) shown as "Open". Add an entry for every release,
   then bump APP_META.version, VERSION in sw.js, and "Latest version" in the footer / README. */
window.APP_CHANGELOG = [
  {
    version: '1.9.0',
    date: '2026-12-25',
    title: 'PDFs, Listen and Present mode',
    items: [
      { type: 'feature', text: 'High-yield PDF: save one chapter or all chapters as a two-column PDF, as an answer key or a fill-in worksheet, on A4 or Letter.', href: '#/hy-pdf' },
      { type: 'feature', text: 'Hide key facts: on the High-yield page, turn each bold fact into a blank, say the answer, then tap to check.', href: '#/high-yield' },
      { type: 'feature', text: 'Present: every chapter can be shown as slides (Short, Standard or Full), with notes, a time limit, a presenter window on a computer, and Save as PowerPoint. Full includes the in-depth parts of Chapters 5, 6 and 9.', href: '#/chapters' },
      { type: 'feature', text: 'Listen: the app reads a chapter, an in-depth part or the high-yield points aloud with the voice built into your device.', href: '#/chapters' }
    ]
  },
  {
    version: '1.8.0',
    date: '2026-12-24',
    title: 'How to Use, with a guided tour',
    items: [
      { type: 'feature', text: 'New How to Use page in the menu: short guides to each part of the app. Tap Show me on a topic and the app points to the real buttons, one step at a time. New users are offered a short tour the first time they open the app.', href: '#/how-to-use' }
    ]
  },
  {
    version: '1.7.1',
    date: '2026-12-24',
    title: 'Small fixes in the worksheets and drills',
    items: [
      { type: 'correction', text: 'Thought register: the book\u2019s example showed \u201cDistress 7 \u2192 NaN\u201d and left the Relax box empty. The box now accepts a number or words, and the comparison appears only when both are numbers.', href: '#/worksheet/thought' },
      { type: 'correction', text: 'Downward arrow trainer: some choices were missing a word, such as \u201cI\u2019m loser.\u201d', href: '#/arrow' },
      { type: 'correction', text: 'Flashcards and Quiz: the two bonus chapters are now marked B1 and B2, as they are in Chapters.' }
    ]
  },
  {
    version: '1.7.0',
    date: '2026-12-23',
    title: 'Full screen from the sidebar button',
    items: [
      { type: 'feature', text: 'On computers and iPad landscape, press the sidebar button once to hide the menu and again for full screen: the top bar, menu and bottom tabs disappear and the page fills the screen. On iPad portrait one press does it. The round button in the top-right corner, or Esc, brings everything back.' }
    ]
  },
  {
    version: '1.6.2',
    date: '2026-12-23',
    title: 'Top bar moved back up',
    items: [
      { type: 'correction', text: 'The top bar on iPhone sat too low after the last update. The extra space above it is now half as tall.' }
    ]
  },
  {
    version: '1.6.1',
    date: '2026-12-22',
    title: 'Clear top bar on iPhone',
    items: [
      { type: 'correction', text: 'On newer iPhones the top bar looked blurred when the app was opened from the Home Screen. The bar now sits below the blurred area.' },
      { type: 'update', text: 'Optional: to remove the extra space above the bar, export a backup first, then delete the app from the Home Screen and add it again from Safari. Deleting it can erase your progress, so do not skip the backup.' }
    ]
  },
  {
    version: '1.6.0',
    date: '2026-12-18',
    title: 'Second bonus chapter: CBT overview',
    items: [
      { type: 'content', text: 'Bonus 2, an overview of cognitive behavior therapy: Beck\u2019s origins, eleven cognitive distortions, core and intermediate beliefs, how treatment and each session are run, and its use in anxiety, depression and ADHD. Paraphrased from Chand, Kuckel & Huecker, StatPearls (2023), not from the book.', href: '#/chapter/12' },
      { type: 'content', text: '39 flashcards, 18 quiz questions and 16 glossary terms for Bonus 2.', href: '#/review/12' },
      { type: 'feature', text: 'Three new model maps: the hallway example, levels of belief, and the order of a session.', href: '#/model/cbt-belief-levels' },
      { type: 'update', text: 'The bonus chapters are now labelled Bonus 1 (person-centered therapy) and Bonus 2.' }
    ]
  },
  {
    version: '1.5.0',
    date: '2026-12-18',
    title: 'Bonus chapter: person-centered therapy',
    items: [
      { type: 'content', text: 'Bonus chapter on person-centered (Rogerian) therapy: core conditions, Rogers\u2019 six conditions, criticisms, when it is used and the evidence against CBT. Paraphrased from Yao & Kabir, StatPearls (2023), not from the book.', href: '#/chapter/11' },
      { type: 'content', text: '29 flashcards, 14 quiz questions and 13 glossary terms for the bonus chapter.', href: '#/review/11' },
      { type: 'feature', text: 'Two new model maps: how change happens in person-centered therapy, and Rogers\u2019 six conditions. Try comparing one with a CBT model.', href: '#/model/person-centered' }
    ]
  },
  {
    version: '1.4.0',
    date: '2026-12-18',
    title: 'Jump to a section',
    items: [
      { type: 'feature', text: 'Chapter pages and their in-depth parts now have a list of sections: beside the text on tablets held sideways and computers, where it follows you as you read, and as a Jump to a section bar on phones and upright tablets.' },
      { type: 'feature', text: 'New choice under Aa: Section list. Choose Beside the text or Drop-down bar (the Jump to a section bar) on tablets held sideways and computers.' },
      { type: 'feature', text: 'On phones and upright tablets, the Jump to a section bar stays under the top bar, slides away while you read down and comes back when you scroll up a little.' }
    ]
  },
  {
    version: '1.3.0',
    date: '2026-12-18',
    title: 'Goals, personality disorder beliefs and CT-R',
    items: [
      { type: 'feature', text: 'Problem list and goals: the book\u2019s method, plus eight vague goals to rewrite and compare.', href: '#/goals' },
      { type: 'feature', text: 'Personality disorder belief table with a "Which personality disorder?" drill.', href: '#/pd-beliefs' },
      { type: 'content', text: 'Recovery-oriented cognitive therapy (CT-R) notes for psychosis.', href: '#/ctr' }
    ]
  },
  {
    version: '1.2.0',
    date: '2026-12-18',
    title: 'Deeper chapters',
    items: [
      { type: 'content', text: 'Chapters 5, 6 and 9 now have in-depth parts: one page per anxiety disorder, separate pages for behavioral activation and cognitive restructuring, and for personality disorders, self-harm and suicidality. Each lists the interventions step by step.', href: '#/chapter/6' },
      { type: 'feature', text: 'How the book does it: step through the book\u2019s own cases one move at a time, predicting what comes next.', href: '#/chapters' },
      { type: 'feature', text: 'Can you do this? A skill checklist at the end of every chapter, linked to the matching drill.', href: '#/chapters' },
      { type: 'content', text: 'More flashcards and quiz questions on the new material.', href: '#/review' }
    ]
  },
  {
    version: '1.1.0',
    date: '2026-12-18',
    title: 'Worksheets, question bank and write-up coach',
    items: [
      { type: 'feature', text: 'Interactive worksheets: thought register, responsibility pie chart, continuum analysis, activity schedule and fear hierarchy, with the book\u2019s worked examples.', href: '#/worksheets' },
      { type: 'feature', text: 'Case write-up coach in the Chapter 4 format, with a word count for each section.', href: '#/writeup' },
      { type: 'feature', text: 'Socratic question bank, grouped by what each question is for.', href: '#/socratic' },
      { type: 'feature', text: 'Compare two cognitive models side by side.', href: '#/compare' },
      { type: 'content', text: 'Coping card deck and a step-by-step safety plan walkthrough.', href: '#/coping' },
      { type: 'content', text: 'Sa Tagalog: key CBT questions in Filipino. Draft wording, pending review.', href: '#/tagalog' }
    ]
  },
  {
    version: '1.0.0',
    date: '2026-12-17',
    title: 'First release',
    items: [
      { type: 'content', text: 'All 10 chapters of The Comprehensive Clinician\u2019s Guide to Cognitive Behavioral Therapy as paraphrased study notes with book page numbers, high-yield points and a tap-to-define glossary.', href: '#/chapters' },
      { type: 'feature', text: 'Flashcards with spaced repetition and a quiz for every chapter.', href: '#/review' },
      { type: 'feature', text: 'Doubt conceptualization builder: work a case through values, history, doubt label, assumptions and compensatory actions, then compare with the model answer.', href: '#/concept' },
      { type: 'feature', text: 'Downward arrow trainer: choose the next question until you reach the doubt label.', href: '#/arrow' },
      { type: 'feature', text: 'Three quick drills: cognitive model sorter, Which tool?, and the anxiety error spotter.', href: '#/practice' },
      { type: 'feature', text: 'Session structure sequencer, with a "What is missing?" round.', href: '#/session' },
      { type: 'feature', text: 'CTRS self-rater to track your own session ratings over time.', href: '#/ctrs' },
      { type: 'feature', text: 'Model maps for every cognitive model in the book, with a rebuild-from-memory mode, and a tool library of every technique.', href: '#/models' }
    ]
  }
];
