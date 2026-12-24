/* How to Use: this app's own guide topics and tour steps. Shared topics (menu, Aa, backup, offline, install, updates) come from js/tour.js.
   Format and writing rules: app-howto-tour skill. Test after any change: python scripts/check_howto.py <app>. */
window.HOWTO = {
  prefix: 'ct:v1:',
  restore: ['last'],   // tours open pages: put the reader's own place back afterwards
  quick: ['around', 'chapters', 'cards', 'practice', 'tools', 'display', 'backup'],
  topics: [
    {
      id: 'chapters', title: 'Study a chapter', summary: 'High-yield points, notes, cards and quiz',
      body: [
        'Tap **Chapters** and pick one. There are 10 chapters from the book and 2 bonus chapters from other sources, which are labelled.',
        { list: ['**High-yield** points come first.', 'The notes follow, with book page numbers. Tap a word with a dotted line to see what it means.', '**Flashcards** and **Quiz** at the top cover that chapter only.', 'Model maps and tools from the chapter are linked at the bottom.'] },
        '**Jump to a section** takes you straight to one part of the notes. Tap **Mark as read** when you finish, so Chapters can show your progress.'
      ],
      tour: [
        { quick: true, home: true, target: ['.tabbar a[href="#/chapters"]', { sel: '#sidenav a[href="#/chapters"]', text: 'Notes for the 10 chapters of the book, plus 2 bonus chapters. Click to see the list.' }], title: 'Pick a chapter', text: 'Notes for the 10 chapters of the book, plus 2 bonus chapters.' },
        { quick: true, at: '#/chapter/1', target: 'main a[href="#/review/1"]', title: 'Read, then test yourself', text: 'The high-yield points and notes are on this page. These buttons give you cards and questions for this chapter only.' },
        { at: '#/chapter/1', target: ['#n-1 h2', '#n-1 h3', '#n-1'], title: 'Read the notes', text: 'Notes show the book page. Tap a word with a dotted line to see what it means.' },
        { at: '#/chapter/1', target: ['.jump summary', '.jumpnav'], title: 'Jump to a section', text: 'Go straight to the part you need instead of scrolling.' }   // keep after the notes step, which scrolls the sticky bar into view
      ]
    },
    {
      id: 'cards', title: 'Review with flashcards', summary: 'A few cards a day, spaced for you',
      body: [
        { steps: ['Tap **Cards**, then **All chapters** or one chapter.', 'Answer in your head, then tap **Show answer**.', 'Rate yourself **Again**, **Hard**, **Good** or **Easy**.'] },
        'Cards you know come back later, and cards you miss come back sooner. You get up to 20 new cards a day.'
      ],
      tour: [
        { quick: true, at: '#/review/all', target: ['#fc', '#fc-root', 'main h1'], title: 'Today’s cards', text: 'Answer in your head, tap Show answer, then rate yourself. Cards you miss come back sooner.' },
        { at: '#/review/all', target: ['#fc-flip', '#fc-root', 'main h1'], title: 'Check your answer', text: 'The answer opens on the card.', act: 'Tap Show answer.', try: true },
        { at: '#/review/all', target: ['main .rate', '#fc-root', 'main h1'], title: 'Rate how well you knew it', text: 'Again brings the card back soon. Good and Easy save it for later.' }
      ]
    },
    {
      id: 'practice', title: 'Practice the skills', summary: 'Drills for thoughts, beliefs and sessions',
      body: [
        'Tap **Practice** for drills that make you use the ideas:',
        { list: ['**Cognitive model sorter**: is it a situation, a thought, an emotion, a body response or a behavior?', '**Downward arrow trainer**: choose the next question until you reach the doubt label.', '**Doubt conceptualization builder**: build the model for a case, then compare it with the model answer.', '**Which tool?**: pick the intervention that fits what the client says.', '**Session structure sequencer**: put a session in order.'] }
      ],
      tour: [
        { quick: true, at: '#/practice', target: 'main a[href="#/drill/sorter"]', title: 'Practice, not just reading', text: 'Start with this short drill: sort situations, thoughts, emotions and behaviors.' },
        { at: '#/practice', target: 'main a[href="#/arrow"]', title: 'Downward arrow', text: 'Choose the next question to ask until you reach the doubt label.' },
        { at: '#/models', target: 'main a[href="#/model/cognitive-model"]', title: 'Model maps', text: 'Read a model step by step, then try to rebuild it from memory.' }
      ]
    },
    {
      id: 'tools', title: 'Find a tool or a question', summary: 'Tool library, Socratic questions, coping cards',
      body: [
        { list: ['**Tool library**: every intervention and worksheet the book names, with what it is for and how to run it.', '**Socratic questions**: grouped by what each one is for.', '**Coping cards**, **Safety plan** and **Compare models** are in the menu under Reference.'] },
        { note: 'The questions in **Sa Tagalog** are a draft and still need review.' }
      ],
      tour: [
        { quick: true, at: '#/tools', target: '#tq', title: 'Find a CBT tool', text: 'Type a word to find an intervention or worksheet, with when to use it and how to run it.' },
        { at: '#/socratic', target: '#sq', title: 'Find a question to ask', text: 'Search the Socratic questions by word, or pick a chapter above.' }
      ]
    },
    {
      id: 'forms', title: 'Fill in worksheets and ratings', summary: 'Worksheets, case write-up, session ratings',
      body: [
        '**Worksheets** has five forms to try yourself, such as the thought register and the fear hierarchy. **Case write-up coach** helps you draft a case in the book’s format, with a word count.',
        '**CTRS self-rater** lets you rate one of your own sessions and follow your totals. Use the full scale in the book when you rate.',
        { note: 'Never type a patient’s real name, record number or other identifying details.' }
      ],
      tour: [
        { at: '#/worksheets', target: 'main a[href="#/worksheet/thought"]', title: 'Try a worksheet', text: 'Do each one on yourself before you use it with a client.' },
        { at: '#/writeup', target: 'main h1', title: 'Draft a case write-up', text: 'Each section shows what belongs there and counts your words. Leave out anything that identifies the patient.' }
      ]
    }
  ]
};
