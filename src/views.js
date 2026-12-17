  /* ===================================================================================
     CBT TRAINER SCREENS
     Content comes from data/chapters.js, cards.js, quiz.js, glossary.js, models.js, drills.js
     =================================================================================== */
  var CH = window.CBT_CHAPTERS || [], CARDS = window.CBT_CARDS || [], QUIZ = window.CBT_QUIZ || [], GLOSS = window.CBT_GLOSSARY || [];
  var MODELS = (window.CBT_MODELS || {}).models || [], TOOLS = (window.CBT_MODELS || {}).tools || [], DR = window.CBT_DRILLS || {};
  var BOOK = 'The Comprehensive Clinician’s Guide to Cognitive Behavioral Therapy';
  function chOf(n) { n = Number(n); for (var i = 0; i < CH.length; i++) if (CH[i].n === n) return CH[i]; return null; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i]; return null; }
  function pg(p) { return p ? ' <span class="pg">p.&nbsp;' + esc(p) + '</span>' : ''; }
  function head(title, sub, back) {
    return (back ? crumb(back[0], back[1]) : '') + '<header class="page__head"><h1>' + esc(title) + '</h1>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</header>';
  }
  function page(inner) { return '<div class="wrap page">' + inner + '</div>'; }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function bar(p) { return '<div class="meter__bar"><span style="width:' + Math.max(0, Math.min(100, p)) + '%"></span></div>'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  ICONS.cards = '<rect x="3.5" y="6" width="13" height="13" rx="2.5"/><path d="M8 3.5h10.5a2 2 0 0 1 2 2V16"/>';
  ICONS.quiz = '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8M12 17v.2"/>';
  ICONS.target = '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>';
  ICONS.flow = '<rect x="8" y="3" width="8" height="5" rx="1.5"/><rect x="8" y="16" width="8" height="5" rx="1.5"/><path d="M12 8v8M9.5 13.5L12 16l2.5-2.5"/>';
  ICONS.check = '<path d="M5 12.5l4.5 4.5L19 7.5"/>';
  ICONS.abc = '<path d="M4 18l4-11 4 11M5.5 14h5M15 7v11M15 12.5a3 3 0 1 1 0 5.5"/>';
  ICONS.gauge = '<path d="M4 16a8 8 0 1 1 16 0M12 16l4-5"/><path d="M4 19h16"/>';
  ICONS.tool = '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16v4h4l5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-1-1-2.5z"/>';
  ICONS.arrowdown = '<path d="M12 4v15M6 13l6 6 6-6"/>';
  ICONS.puzzle = '<path d="M4 8h4a2 2 0 1 1 4 0h4v4a2 2 0 1 0 0 4v4H4z"/>';
  ICONS.sort = '<path d="M4 6h10M4 12h7M4 18h4M17 5v14M13.5 15.5L17 19l3.5-3.5"/>';
  ICONS.alert = '<path d="M12 4l9 15H3z"/><path d="M12 10v4M12 16.8v.2"/>';

  /* ---------- progress helpers ---------- */
  function today() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }
  var SRS = store.get('srs', null) || {};
  function saveSRS() { store.set('srs', SRS); }
  function srsNext(s, g) {
    s = s || { i: 0, e: 2.5, r: 0, l: 0 };
    var e = s.e, i, r = s.r, l = s.l || 0;
    if (g === 1) { e = Math.max(1.3, e - 0.2); i = 0; r = 0; l++; }
    else if (g === 2) { e = Math.max(1.3, e - 0.15); i = r === 0 ? 1 : Math.max(s.i + 1, Math.round(s.i * 1.2)); r++; }
    else if (g === 3) { i = r === 0 ? 2 : r === 1 ? 5 : Math.max(s.i + 1, Math.round(s.i * e)); r++; }
    else { e = e + 0.15; i = r === 0 ? 4 : Math.max(s.i + 2, Math.round(s.i * e * 1.3)); r++; }
    return { i: i, e: Math.round(e * 100) / 100, r: r, l: l, d: today() + i };
  }
  function ivLabel(i) { return i === 0 ? 'Today' : i === 1 ? '1 day' : i < 30 ? i + ' days' : i < 365 ? Math.round(i / 30) + ' mo' : (i / 365).toFixed(1) + ' yr'; }
  function isDue(id) { var s = SRS[id]; return !!s && s.d <= today(); }
  var NEW_PER_DAY = 20;
  function newSeenToday() { var n = store.get('newToday', null); return n && n.day === today() ? n.n : 0; }
  function deckCards(scope) { return scope === 'all' ? CARDS : CARDS.filter(function (c) { return String(c.ch) === String(scope); }); }
  function deckCounts(scope) {
    var cs = deckCards(scope), due = 0, fresh = 0, seen = 0;
    cs.forEach(function (c) { if (!SRS[c.id]) fresh++; else { seen++; if (isDue(c.id)) due++; } });
    return { total: cs.length, due: due, fresh: fresh, seen: seen };
  }
  function stats(key) { return store.get('st:' + key, null) || {}; }
  function bump(key, id, right) { var s = stats(key); var v = s[id] || [0, 0]; v[right ? 0 : 1]++; s[id] = v; store.set('st:' + key, s); }
  function statLine(key, items) {
    var s = stats(key), done = 0;
    items.forEach(function (it) { if (s[it.id] && s[it.id][0] > 0) done++; });
    return done + ' of ' + items.length + ' answered correctly';
  }
  function doneMap(key) { return store.get('done:' + key, null) || {}; }
  function markDone(key, id, val) { var d = doneMap(key); d[id] = val === undefined ? today() : val; store.set('done:' + key, d); }
  function noteVisit(href, title, meta) { store.set('last', { href: href, title: title, meta: meta || '' }); }
  window.RESUME = function () { var l = store.get('last', null); return l && l.href ? l : null; };

  /* ---------- glossary: tap to define ---------- */
  var GL_SORTED = GLOSS.slice().sort(function (a, b) { return b.term.length - a.term.length; });
  var GL_RE = null, GL_MAP = {};
  (function () {
    var parts = [];
    GL_SORTED.forEach(function (g) { var k = g.term.toLowerCase(); if (k.length < 4) return; GL_MAP[k] = g; parts.push(escRe(esc(g.term))); });
    if (parts.length) GL_RE = new RegExp('(^|[^A-Za-z0-9>])(' + parts.join('|') + ')(?![A-Za-z0-9])', 'gi');
  })();
  function defined(text) {   // returns escaped HTML with the first use of each glossary term made tappable
    var h = esc(text);
    if (!GL_RE) return h;
    var used = {};
    return h.replace(GL_RE, function (m, pre, term) {
      var k = term.toLowerCase().replace(/&#39;/g, "'").replace(/&amp;/g, '&');
      if (!GL_MAP[k] || used[k]) return m;
      used[k] = 1;
      return pre + '<button type="button" class="term" data-term="' + esc(k) + '">' + term + '</button>';
    });
  }
  function showDef(k) {
    var g = GL_MAP[k]; if (!g) return;
    var box = document.getElementById('defpop');
    if (!box) { box = document.createElement('div'); box.id = 'defpop'; box.className = 'defpop'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Definition'); document.body.appendChild(box); }
    box.innerHTML = '<div class="defpop__in"><p class="defpop__t">' + esc(g.term) + pg(g.p) + '</p><p class="defpop__d">' + esc(g.def) + '</p><p class="defpop__a"><a href="#/glossary">Glossary</a><button type="button" class="btn" data-defclose>Close</button></p></div>';
    box.hidden = false;
    var b = box.querySelector('[data-defclose]'); if (b) b.focus();
  }
  function hideDef() { var box = document.getElementById('defpop'); if (box) box.hidden = true; }
  document.addEventListener('click', function (e) {
    var tb = e.target.closest ? e.target.closest('.term[data-term]') : null;
    if (tb) { showDef(tb.getAttribute('data-term')); return; }
    if (e.target.closest && e.target.closest('[data-defclose]')) { hideDef(); return; }
    var box = document.getElementById('defpop');
    if (box && !box.hidden && !(e.target.closest && e.target.closest('#defpop'))) hideDef();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideDef(); });
  window.addEventListener('hashchange', hideDef);

  /* ---------- NAV ---------- */
  NAV.splice(1, 1,
    { label: 'Chapters', href: '#/chapters', icon: 'book', group: 'Study', meta: function () { var r = store.get('read', null) || {}; return Object.keys(r).length + ' of ' + CH.length + ' read'; } },
    { label: 'Flashcards', href: '#/review', icon: 'cards', group: 'Study', meta: function () { var c = deckCounts('all'); return c.due ? c.due + ' due today' : c.seen + ' of ' + c.total + ' started'; } },
    { label: 'Quiz', href: '#/quiz', icon: 'quiz', group: 'Study', meta: function () { return QUIZ.length + ' questions'; } },
    { label: 'High-yield', href: '#/high-yield', icon: 'star', group: 'Study', meta: 'Must-know points' },
    { label: 'Glossary', href: '#/glossary', icon: 'abc', group: 'Study', meta: function () { return GLOSS.length + ' terms'; } },
    { label: 'Practice', href: '#/practice', icon: 'target', group: 'Practice', meta: '7 skill drills' },
    { label: 'Model maps', href: '#/models', icon: 'flow', group: 'Practice', meta: function () { return MODELS.length + ' cognitive models'; } },
    { label: 'Tool library', href: '#/tools', icon: 'tool', group: 'Practice', meta: function () { return TOOLS.length + ' techniques'; } },
    { label: 'CTRS self-rater', href: '#/ctrs', icon: 'gauge', group: 'Practice', meta: function () { var h = store.get('ctrs', null) || []; return h.length ? plural(h.length, 'rating') + ' saved' : 'Rate a session'; } }
  );

  /* ---------- search index ---------- */
  CH.forEach(function (c) {
    c.notes.forEach(function (s) { SEARCH_INDEX.push({ title: s.h, text: s.points.join(' '), href: '#/chapter/' + c.n, kind: 'Chapter ' + c.n }); });
    SEARCH_INDEX.push({ title: 'Chapter ' + c.n + ': ' + c.title, text: c.hy.join(' '), href: '#/chapter/' + c.n, kind: 'Chapter ' + c.n });
  });
  GLOSS.forEach(function (g) { SEARCH_INDEX.push({ title: g.term, text: g.def, href: '#/glossary/' + encodeURIComponent(g.term.toLowerCase()), kind: 'Glossary' }); });
  MODELS.forEach(function (m) { SEARCH_INDEX.push({ title: m.title, text: m.intro + ' ' + m.steps.map(function (s) { return s.label + ' ' + s.detail; }).join(' '), href: '#/model/' + m.id, kind: 'Model map' }); });
  TOOLS.forEach(function (t0) { SEARCH_INDEX.push({ title: t0.name, text: t0.what + ' ' + t0.when + ' ' + t0.how.join(' '), href: '#/tool/' + encodeURIComponent(t0.id), kind: 'Tool' }); });
  [['Cognitive model sorter', 'situation automatic thought emotion body behavior', '#/drill/sorter'], ['Which tool?', 'choose the intervention technique', '#/drill/tool'],
   ['Anxiety error spotter', 'probability catastrophic resource error', '#/drill/errors'], ['Downward arrow trainer', 'doubt label personal meaning', '#/arrow'],
   ['Doubt conceptualization builder', 'case formulation values sociotropy autonomy assumptions compensatory actions', '#/concept'],
   ['Session structure sequencer', 'agenda mood check homework summaries', '#/session'], ['CTRS self-rater', 'Cognitive Therapy Rating Scale competency', '#/ctrs']
  ].forEach(function (r) { SEARCH_INDEX.push({ title: r[0], text: r[1], href: r[2], kind: 'Practice' }); });

  /* ---------- Home ---------- */
  var DAILY = [['Cognitive model sorter', '#/drill/sorter'], ['Downward arrow trainer', '#/arrow'], ['Which tool?', '#/drill/tool'], ['Anxiety error spotter', '#/drill/errors'], ['Session structure', '#/session'], ['Model maps', '#/models'], ['Conceptualization builder', '#/concept']];
  VIEWS.home = function () {
    var tiles = NAV.filter(function (n) { return n.tile !== false && n.href !== '#/'; });
    var latest = CHANGELOG[0], unseen = unseenNews().length, resume = window.RESUME(), c = deckCounts('all');
    var newLeft = Math.max(0, Math.min(c.fresh, NEW_PER_DAY - newSeenToday())), d = DAILY[today() % DAILY.length];
    function meta(n) { var m = typeof n.meta === 'function' ? n.meta() : n.meta; return m ? '<span class="hub__m">' + esc(m) + '</span>' : ''; }
    return '<div class="wrap home2">' +
      '<div class="home2__head"><p class="home2__eyebrow">Sokol &amp; Fox · Comprehensive Clinician’s Guide to CBT</p><h1 class="home2__h">Learn the cognitive model, then practise using it.</h1></div>' +
      '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      (resume ? '<a class="resume" href="' + esc(resume.href) + '"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">Continue</span><span class="resume__t">' + esc(resume.title) + '</span>' + (resume.meta ? '<span class="resume__m">' + esc(resume.meta) + '</span>' : '') + '</span>' + icon('chevron', 'resume__go') + '</a>'
        : '<a class="resume" href="#/chapter/1"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">Start here</span><span class="resume__t">Chapter 1: The Cognitive Model</span><span class="resume__m">Read the notes, then try the sorter drill</span></span>' + icon('chevron', 'resume__go') + '</a>') +
      '<div class="duo"><a class="mini" href="#/review/all"><span class="mini__k">Today’s review</span><span class="mini__t">' + (c.due + newLeft ? plural(c.due, 'card') + ' due · ' + newLeft + ' new' : 'All caught up') + '</span></a>' +
      '<a class="mini" href="' + d[1] + '"><span class="mini__k">Daily drill</span><span class="mini__t">' + esc(d[0]) + '</span></a></div>' +
      '<div class="hubs">' + tiles.map(function (n) { return '<a class="hub" href="' + esc(n.href) + '">' + icon(n.icon, 'hub__ico') + '<span class="hub__t">' + esc(navLabel(n)) + '</span>' + meta(n) + '</a>'; }).join('') + '</div>' +
      (latest ? '<a class="home2__news" href="#/whats-new">' + (unseen ? '<span class="home2__dot" aria-hidden="true"></span>' : '') + '<span>' + esc(tf('home.newIn', { version: latest.version, title: latest.title })) + '</span><span class="home2__see">' + esc(t('home.see')) + '</span></a>' : '') +
    '</div>';
  };

  /* ---------- Chapters ---------- */
  TITLES.chapters = 'Chapters'; TITLES.chapter = 'Chapter';
  VIEWS.chapters = function () {
    var read = store.get('read', null) || {}, best = store.get('quizBest', null) || {};
    return page(head('Chapters', BOOK + ' (Sokol & Fox, 2019). Paraphrased study notes with book page numbers.') +
      '<div class="stack">' + CH.map(function (c) {
        var k = deckCounts(c.n);
        return '<a class="row row--ch" href="#/chapter/' + c.n + '"><span class="row__num">' + c.n + '</span><span><h3>' + esc(c.title) + '</h3><p>pp. ' + esc(c.pages) + ' · ' + k.seen + '/' + k.total + ' cards started' + (best[c.n] !== undefined ? ' · quiz best ' + best[c.n] + '%' : '') + '</p></span>' + (read[c.n] ? '<span class="badge badge--ok">Read</span>' : '<span></span>') + '</a>';
      }).join('') + '</div>' +
      '<h2>How to study a chapter</h2><div class="card"><ol class="steps"><li>Read the notes. Tap any underlined term for its definition.</li><li>Open the chapter’s model map and test yourself on the chain.</li><li>Do the chapter flashcards, then the quiz.</li><li>Finish with a practice drill, so the idea becomes a skill.</li></ol></div>');
  };
  VIEWS.chapter = function (n) {
    var c = chOf(n); if (!c) return missingView();
    var read = store.get('read', null) || {}, k = deckCounts(c.n);
    var ms = MODELS.filter(function (m) { return m.ch === c.n; }), ts = TOOLS.filter(function (x) { return x.ch === c.n; });
    var qn = QUIZ.filter(function (q) { return q.ch === c.n; }).length;
    noteVisit('#/chapter/' + c.n, 'Chapter ' + c.n + ': ' + c.title, 'pp. ' + c.pages);
    return page(head('Chapter ' + c.n + ': ' + c.title, 'Book pages ' + c.pages, ['#/chapters', 'Chapters']) +
      '<p class="actions"><a class="btn btn--solid" href="#/review/' + c.n + '">Flashcards (' + k.total + ')</a> <a class="btn" href="#/quiz/' + c.n + '">Quiz (' + qn + ')</a> <button type="button" class="btn" data-read="' + c.n + '" aria-pressed="' + (!!read[c.n]) + '">' + (read[c.n] ? 'Marked as read' : 'Mark as read') + '</button></p>' +
      '<div class="callout"><p class="callout__title">High-yield</p><ul class="tight">' + c.hy.map(function (h) { return '<li>' + defined(h) + '</li>'; }).join('') + '</ul></div>' +
      c.notes.map(function (s) { return '<section class="note"><h2>' + esc(s.h) + pg(s.p) + '</h2><ul class="prose">' + s.points.map(function (p) { return '<li>' + defined(p) + '</li>'; }).join('') + '</ul></section>'; }).join('') +
      (ms.length ? '<h2>Model maps in this chapter</h2><div class="chips">' + ms.map(function (m) { return '<a class="chip" href="#/model/' + esc(m.id) + '">' + esc(m.title) + '</a>'; }).join('') + '</div>' : '') +
      (ts.length ? '<h2>Tools in this chapter</h2><div class="chips">' + ts.map(function (x) { return '<a class="chip" href="#/tool/' + encodeURIComponent(x.id) + '">' + esc(x.name) + '</a>'; }).join('') + '</div>' : '') +
      '<p class="actions">' + (chOf(c.n - 1) ? '<a class="btn" href="#/chapter/' + (c.n - 1) + '">‹ Chapter ' + (c.n - 1) + '</a> ' : '') + (chOf(c.n + 1) ? '<a class="btn" href="#/chapter/' + (c.n + 1) + '">Chapter ' + (c.n + 1) + ' ›</a>' : '') + '</p>');
  };
  AFTER.chapter = function (n) {
    var b = $('[data-read]'); if (!b) return;
    b.addEventListener('click', function () {
      var r = store.get('read', null) || {}; if (r[n]) delete r[n]; else r[n] = today();
      store.set('read', r); route({ keepScroll: true });
    });
  };

  /* ---------- High-yield + glossary ---------- */
  TITLES['high-yield'] = 'High-yield'; TITLES.glossary = 'Glossary';
  VIEWS['high-yield'] = function () {
    return page(head('High-yield', 'The must-know points of each chapter.') + CH.map(function (c) {
      return '<section class="note"><h2><a href="#/chapter/' + c.n + '">' + c.n + '. ' + esc(c.title) + '</a></h2><ul class="prose">' + c.hy.map(function (h) { return '<li>' + defined(h) + '</li>'; }).join('') + '</ul></section>';
    }).join(''));
  };
  VIEWS.glossary = function (focus) {
    return page(head('Glossary', plural(GLOSS.length, 'term') + ' defined in the book. Type to filter.') +
      '<p><label class="sr-only" for="gq">Filter terms</label><input class="field" id="gq" type="search" placeholder="Filter terms" autocomplete="off" value="' + esc(focus || '') + '"></p>' +
      '<dl class="gloss" id="gl">' + GLOSS.map(function (g) { return '<div class="gloss__i" data-k="' + esc((g.term + ' ' + g.def).toLowerCase()) + '"><dt>' + esc(g.term) + '</dt><dd>' + esc(g.def) + ' <a class="pg" href="#/chapter/' + g.ch + '">Ch. ' + g.ch + (g.p ? ', p. ' + esc(g.p) : '') + '</a></dd></div>'; }).join('') + '</dl><p class="muted" id="gl-none" hidden>No terms match.</p>');
  };
  AFTER.glossary = function () {
    var q = $('#gq'); if (!q) return;
    function run() { var v = q.value.trim().toLowerCase(), n = 0; $all('.gloss__i').forEach(function (el) { var on = !v || el.getAttribute('data-k').indexOf(v) > -1; el.hidden = !on; if (on) n++; }); $('#gl-none').hidden = n > 0; }
    q.addEventListener('input', run); run();
  };

  /* ---------- Flashcards (spaced repetition) ---------- */
  TITLES.review = 'Flashcards';
  var fc = null;   // { scope, queue, i, flipped, done, again }
  function buildQueue(scope) {
    var cs = deckCards(scope), due = cs.filter(function (c) { return isDue(c.id); }), fresh = cs.filter(function (c) { return !SRS[c.id]; });
    var cap = Math.max(0, NEW_PER_DAY - newSeenToday());
    return shuffle(due).concat(fresh.slice(0, cap));
  }
  VIEWS.review = function (scope) {
    if (!scope) {
      var all = deckCounts('all');
      return page(head('Flashcards', 'Spaced repetition: cards you know come back later, cards you miss come back sooner. Up to ' + NEW_PER_DAY + ' new cards a day.') +
        '<a class="row" href="#/review/all"><span class="row__ico">' + icon('cards') + '</span><span><h3>All chapters</h3><p>' + all.due + ' due · ' + all.fresh + ' new · ' + all.total + ' cards</p></span><span class="badge"' + (all.due ? '' : ' hidden') + '>' + all.due + '</span></a>' +
        '<h2>By chapter</h2><div class="stack">' + CH.map(function (c) {
          var k = deckCounts(c.n);
          return '<a class="row row--sm" href="#/review/' + c.n + '"><span class="row__n">' + c.n + '</span><span><h3>' + esc(c.title) + '</h3><p>' + k.due + ' due · ' + k.fresh + ' new</p>' + bar(pct(k.seen, k.total)) + '</span><span class="badge"' + (k.due ? '' : ' hidden') + '>' + k.due + '</span></a>';
        }).join('') + '</div>');
    }
    if (scope !== 'all' && !chOf(scope)) return missingView();
    fc = { scope: scope, queue: buildQueue(scope), i: 0, flipped: false, done: 0 };
    return page(head(scope === 'all' ? 'Flashcards: all chapters' : 'Flashcards: Chapter ' + scope, scope === 'all' ? '' : chOf(scope).title, ['#/review', 'Flashcards']) + '<div id="fc-root"></div>');
  };
  function fcRender() {
    var root = $('#fc-root'); if (!root || !fc) return;
    if (fc.i >= fc.queue.length) {
      var k = deckCounts(fc.scope), more = k.fresh > 0 && newSeenToday() >= NEW_PER_DAY;
      root.innerHTML = '<div class="empty"><h2>' + (fc.done ? 'Session done' : 'Nothing due right now') + '</h2><p>' + (fc.done ? plural(fc.done, 'card') + ' reviewed. ' : '') + (more ? 'You have reached today’s limit of new cards. ' : '') + 'Cards return when they are due.</p><p>' +
        (k.fresh > 0 ? '<button type="button" class="btn" id="fc-more">Study ' + Math.min(10, k.fresh) + ' more new cards</button> ' : '') + '<a class="btn btn--solid" href="#/review">Choose another deck</a></p></div>';
      var m = $('#fc-more'); if (m) m.addEventListener('click', function () { var fresh = deckCards(fc.scope).filter(function (c) { return !SRS[c.id]; }).slice(0, 10); fc.queue = fresh; fc.i = 0; fc.flipped = false; fcRender(); });
      return;
    }
    var c = fc.queue[fc.i], s = SRS[c.id];
    root.innerHTML = '<div class="tally"><span>Card ' + (fc.i + 1) + ' of ' + fc.queue.length + '</span><div class="tally__bar"><span class="tally__known" style="width:' + pct(fc.i, fc.queue.length) + '%"></span></div></div>' +
      '<div class="fcard' + (fc.flipped ? ' is-flipped' : '') + '" id="fc" tabindex="0" role="button" aria-label="' + (fc.flipped ? 'Answer side' : 'Question side, activate to show the answer') + '">' +
        '<div class="fcard__top"><span class="fcard__tag">Chapter ' + c.ch + '</span><span>' + (s ? (s.i >= 21 ? 'Mastered' : 'Learning') : 'New') + '</span></div>' +
        '<p class="fcard__q">' + esc(c.q) + '</p>' +
        (fc.flipped ? '<div class="fcard__a"><p>' + esc(c.a) + '</p><p class="muted">' + BOOK.slice(0, 0) + 'Book' + pg(c.p) + '</p></div>' : '<p class="fcard__hint">Say the answer to yourself, then tap the card or press Space.</p>') +
      '</div>' +
      (fc.flipped
        ? '<div class="rate" role="group" aria-label="How well did you know this?">' + [[1, 'Again'], [2, 'Hard'], [3, 'Good'], [4, 'Easy']].map(function (r) { return '<button type="button" class="btn rate__b rate__b--' + r[0] + '" data-rate="' + r[0] + '"><span>' + r[1] + '</span><small>' + ivLabel(srsNext(s, r[0]).i) + '</small></button>'; }).join('') + '</div>'
        : '<p class="actions"><button type="button" class="btn btn--solid" id="fc-flip">Show answer</button></p>') +
      '<p class="kbd-help">Keys: <kbd>Space</kbd> show answer, <kbd>1</kbd> to <kbd>4</kbd> rate.</p>';
    var el = $('#fc');
    function flip() { if (!fc.flipped) { fc.flipped = true; fcRender(); var f = $('#fc'); if (f) f.focus({ preventScroll: true }); } }
    el.addEventListener('click', flip);
    var fb = $('#fc-flip'); if (fb) fb.addEventListener('click', flip);
    $all('[data-rate]', root).forEach(function (b) { b.addEventListener('click', function () { fcRate(Number(b.getAttribute('data-rate'))); }); });
  }
  function fcRate(g) {
    if (!fc || !fc.flipped) return;
    var c = fc.queue[fc.i], wasNew = !SRS[c.id];
    SRS[c.id] = srsNext(SRS[c.id], g); saveSRS();
    if (wasNew) store.set('newToday', { day: today(), n: newSeenToday() + 1 });
    if (g === 1) fc.queue.push(c);   // see it again this session
    fc.i++; fc.done++; fc.flipped = false; fcRender();
  }
  AFTER.review = function (scope) { if (scope) { fcRender(); noteVisit('#/review/' + scope, 'Flashcards: ' + (scope === 'all' ? 'all chapters' : 'Chapter ' + scope), ''); } };
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (currentKey() === 'review' && fc && $('#fc')) {
      if ((e.key === ' ' || e.key === 'Enter') && !fc.flipped && tag !== 'button' && tag !== 'a') { e.preventDefault(); fc.flipped = true; fcRender(); }
      else if (fc.flipped && /^[1-4]$/.test(e.key)) { e.preventDefault(); fcRate(Number(e.key)); }
    } else if (mcq && $('#mcq-root')) {
      if (/^[1-9]$/.test(e.key)) { var bs = $all('#mcq-root .opt'); var b = bs[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } }
      else if (e.key === 'Enter' && tag !== 'button' && tag !== 'a') { var nx = $('#mcq-next'); if (nx) { e.preventDefault(); nx.click(); } }
    }
  });

  /* ---------- Multiple-choice runner (quiz and drills) ---------- */
  var mcq = null;
  /* cfg: { key, items:[{id, tag, prompt, opts:[{label, ok}], why(html), ctx(html)}], back:[href,label], again:href, grid:bool, bestKey } */
  function pickSession(key, items, n) {
    var s = stats(key);
    var scored = shuffle(items).map(function (it) { var v = s[it.id] || [0, 0]; return { it: it, sc: (v[0] + v[1] === 0 ? 2 : 0) + (v[1] > v[0] ? 3 : 0) + Math.random() }; });
    scored.sort(function (a, b) { return b.sc - a.sc; });
    return shuffle(scored.slice(0, Math.min(n, scored.length)).map(function (x) { return x.it; }));
  }
  function mcqStart(cfg) { mcq = { cfg: cfg, i: 0, right: 0, picked: null, missed: [] }; }
  function mcqRender() {
    var root = $('#mcq-root'); if (!root || !mcq) return;
    var cfg = mcq.cfg, items = cfg.items;
    if (mcq.i >= items.length) {
      var p = pct(mcq.right, items.length);
      if (cfg.bestKey) { var best = store.get('quizBest', null) || {}; if (best[cfg.bestKey] === undefined || p > best[cfg.bestKey]) { best[cfg.bestKey] = p; store.set('quizBest', best); } }
      root.innerHTML = '<div class="result-card"><p class="verdict ' + (p >= 80 ? 'is-right' : '') + '">' + mcq.right + ' of ' + items.length + ' correct (' + p + '%)</p>' +
        (mcq.missed.length ? '<p>Worth another look:</p><ul class="tight">' + mcq.missed.map(function (m) { return '<li>' + m + '</li>'; }).join('') + '</ul>' : '<p>Clean round. Items you have not seen yet come first next time.</p>') +
        '<p class="actions"><button type="button" class="btn btn--solid" id="mcq-again">Another round</button> <a class="btn" href="' + cfg.back[0] + '">' + esc(cfg.back[1]) + '</a></p></div>';
      $('#mcq-again').addEventListener('click', function () { route({ keepScroll: false }); });
      return;
    }
    var it = items[mcq.i], done = mcq.picked !== null;
    root.innerHTML = '<div class="tally"><span>' + (mcq.i + 1) + ' of ' + items.length + '</span><div class="tally__bar"><span class="tally__known" style="width:' + pct(mcq.i, items.length) + '%"></span></div><span>' + mcq.right + ' right</span></div>' +
      '<div class="q-card">' + (it.tag ? '<p class="q-card__tag">' + esc(it.tag) + '</p>' : '') + (it.ctx || '') + '<p class="q-card__q">' + it.prompt + '</p>' +
      '<div class="opts' + (cfg.grid ? ' opts--grid' : '') + '" role="group" aria-label="Answers">' + it.opts.map(function (o, j) {
        var cls = 'opt' + (done ? (o.ok ? ' is-correct' : (mcq.picked === j ? ' is-wrong' : ' is-dim')) : '');
        return '<button type="button" class="' + cls + '" data-j="' + j + '"' + (done ? ' disabled' : '') + '><span class="opt__k">' + (j + 1) + '</span><span>' + esc(o.label) + '</span></button>';
      }).join('') + '</div>' +
      (done ? '<div class="why" role="status"><p class="verdict ' + (it.opts[mcq.picked].ok ? 'is-right' : 'is-wrong') + '">' + (it.opts[mcq.picked].ok ? 'Correct' : 'Not quite') + '</p>' + it.why + '</div><p class="actions"><button type="button" class="btn btn--solid" id="mcq-next">' + (mcq.i + 1 < items.length ? 'Next' : 'See result') + '</button></p>' : '') +
      '</div>';
    $all('.opt', root).forEach(function (b) {
      b.addEventListener('click', function () {
        if (mcq.picked !== null) return;
        var j = Number(b.getAttribute('data-j')), ok = !!it.opts[j].ok;
        mcq.picked = j; if (ok) mcq.right++; else mcq.missed.push(it.prompt);
        bump(cfg.key, it.id, ok); mcqRender();
        var nx = $('#mcq-next'); if (nx) nx.focus({ preventScroll: true });
      });
    });
    var nx = $('#mcq-next'); if (nx) nx.addEventListener('click', function () { mcq.i++; mcq.picked = null; mcqRender(); window.scrollTo(0, 0); });
  }
  function mcqPage(title, sub, back, cfg) { mcqStart(cfg); return page(head(title, sub, back) + '<div id="mcq-root"></div>'); }

  /* ---------- Quiz ---------- */
  TITLES.quiz = 'Quiz';
  function quizItems(list) {
    return list.map(function (q) {
      var opts = shuffle(q.opts.map(function (o, j) { return { label: o, ok: j === q.a }; }));
      return { id: q.id, tag: 'Chapter ' + q.ch, prompt: esc(q.q), opts: opts, why: '<p>' + esc(q.why) + pg(q.p) + '</p>' };
    });
  }
  VIEWS.quiz = function (scope) {
    var best = store.get('quizBest', null) || {};
    if (!scope) {
      return page(head('Quiz', 'Multiple-choice questions written from the book. Each answer comes with the reason and the book page.') +
        '<a class="row" href="#/quiz/mix"><span class="row__ico">' + icon('quiz') + '</span><span><h3>Mixed round</h3><p>10 questions from all chapters, weakest first</p></span><span></span></a>' +
        '<h2>By chapter</h2><div class="stack">' + CH.map(function (c) {
          var n = QUIZ.filter(function (q) { return q.ch === c.n; }).length;
          return '<a class="row row--sm" href="#/quiz/' + c.n + '"><span class="row__n">' + c.n + '</span><span><h3>' + esc(c.title) + '</h3><p>' + plural(n, 'question') + (best[c.n] !== undefined ? ' · best ' + best[c.n] + '%' : '') + '</p></span><span></span></a>';
        }).join('') + '</div>');
    }
    if (scope === 'mix') return mcqPage('Quiz: mixed round', '', ['#/quiz', 'Quiz'], { key: 'quiz', items: quizItems(pickSession('quiz', QUIZ, 10)), back: ['#/quiz', 'All quizzes'] });
    var c = chOf(scope); if (!c) return missingView();
    return mcqPage('Quiz: Chapter ' + c.n, c.title, ['#/quiz', 'Quiz'], { key: 'quiz', items: quizItems(shuffle(QUIZ.filter(function (q) { return q.ch === c.n; }))), back: ['#/chapter/' + c.n, 'Back to chapter'], bestKey: c.n });
  };
  AFTER.quiz = function (scope) { if (scope) { mcqRender(); noteVisit('#/quiz/' + scope, 'Quiz: ' + (scope === 'mix' ? 'mixed round' : 'Chapter ' + scope), ''); } };

  /* ---------- Practice hub ---------- */
  TITLES.practice = 'Practice'; TITLES.drill = 'Practice';
  function toolById(id) { return byId(TOOLS, id); }
  VIEWS.practice = function () {
    var conceptDone = Object.keys(doneMap('concept')).length, arrowDone = Object.keys(doneMap('arrow')).length;
    var rows = [
      ['#/drill/sorter', 'sort', 'Cognitive model sorter', 'Is it a situation, a thought, an emotion, a body response or a behavior?', statLine('sorter', DR.sorter || [])],
      ['#/arrow', 'arrowdown', 'Downward arrow trainer', 'Choose the next question until you reach the doubt label.', arrowDone + ' of ' + (DR.arrows || []).length + ' chains completed'],
      ['#/concept', 'puzzle', 'Doubt conceptualization builder', 'Build the Chapter 2 model for a case, then compare with the model answer.', conceptDone + ' of ' + (DR.concepts || []).length + ' cases completed'],
      ['#/drill/tool', 'tool', 'Which tool?', 'A client says something. Pick the intervention the book would use.', statLine('tool', DR.whichTool || [])],
      ['#/drill/errors', 'alert', 'Anxiety error spotter', 'Probability, catastrophic or resource error?', statLine('errors', DR.errors || [])],
      ['#/session', 'list', 'Session structure sequencer', 'Put a CBT session in order, then spot what a session left out.', (store.get('done:session', null) ? 'Sequence completed' : 'Not tried yet') + ' · ' + statLine('flaws', DR.sessionFlaws || [])],
      ['#/models', 'flow', 'Model maps', 'Rebuild each disorder’s cognitive model step by step.', Object.keys(doneMap('model')).length + ' of ' + MODELS.length + ' rebuilt']
    ];
    return page(head('Practice', 'CBT is a skill. These drills make you use the book’s ideas, not just recall them.') +
      '<div class="stack">' + rows.map(function (r) { return '<a class="row" href="' + r[0] + '"><span class="row__ico">' + icon(r[1]) + '</span><span><h3>' + r[2] + '</h3><p>' + r[3] + '</p><p class="row__meta">' + esc(r[4]) + '</p></span><span></span></a>'; }).join('') + '</div>' +
      '<div class="callout"><p class="callout__title">About the practice items</p>Items marked “from the book” use the book’s own examples. Items marked “practice item” are short new stems built from the book’s definitions, so the right answer still follows from the text.</div>');
  };
  function srcTag(src) { return src === 'practice' ? 'Practice item' : 'From the book'; }
  var SORT_OPTS = [['situation', 'Situation'], ['thought', 'Automatic thought'], ['emotion', 'Emotion'], ['body', 'Body response'], ['behavior', 'Behavior']];
  var SORT_WHY = { situation: 'A situation or trigger is the event itself, external or internal, before any interpretation.', thought: 'An automatic thought is the interpretation of the situation. It is what goes through the person’s mind.', emotion: 'An emotion is the feeling that follows the thought, usually one word.', body: 'A physiological response is what happens in the body.', behavior: 'A behavioral reaction is what the person does.' };
  var ERR_OPTS = [['probability', 'Probability error'], ['catastrophic', 'Catastrophic error'], ['resource', 'Resource error']];
  VIEWS.drill = function (which) {
    var back = ['#/practice', 'Practice'], cfg, items;
    if (which === 'sorter') {
      items = pickSession('sorter', DR.sorter || [], 12).map(function (s) {
        return { id: s.id, tag: srcTag(s.src), prompt: '“' + esc(s.t) + '”', opts: SORT_OPTS.map(function (o) { return { label: o[1], ok: o[0] === s.a }; }), why: '<p>' + esc(SORT_WHY[s.a]) + pg(1) + '</p>' };
      });
      return mcqPage('Cognitive model sorter', 'Which part of the cognitive model is this?', back, { key: 'sorter', items: items, back: back, grid: true });
    }
    if (which === 'errors') {
      var defs = {}; (DR.errorDefs || []).forEach(function (d) { defs[d.error] = d; });
      items = pickSession('errors', DR.errors || [], 10).map(function (e) {
        var d = defs[e.a] || {};
        return { id: e.id, tag: srcTag(e.src), prompt: '“' + esc(e.t) + '”', opts: ERR_OPTS.map(function (o) { return { label: o[1], ok: o[0] === e.a }; }), why: '<p>' + esc(d.def || '') + pg(d.p) + '</p><p><strong>You could ask:</strong> ' + esc(e.ask) + '</p>' };
      });
      return mcqPage('Anxiety error spotter', 'Which thinking error is driving this anxious thought?', back, { key: 'errors', items: items, back: back });
    }
    if (which === 'tool') {
      items = pickSession('tool', DR.whichTool || [], 10).map(function (w) {
        var a = toolById(w.a), opts = [{ label: a ? a.name : w.a, ok: true }].concat(w.d.map(function (id) { var x = toolById(id); return { label: x ? x.name : id, ok: false }; }));
        return { id: w.id, tag: 'Chapter ' + w.ch + ' · ' + srcTag(w.src), prompt: esc(w.stem), opts: shuffle(opts), why: '<p>' + esc(w.why) + pg(w.p) + '</p>' + (a ? '<p><a href="#/tool/' + encodeURIComponent(a.id) + '">Open “' + esc(a.name) + '” in the tool library</a></p>' : '') };
      });
      return mcqPage('Which tool?', 'Pick the intervention the book would reach for.', back, { key: 'tool', items: items, back: back });
    }
    if (which === 'flaws') {
      var parts0 = DR.session || [];
      items = shuffle(DR.sessionFlaws || []).map(function (f) {
        var m = byId(parts0, f.missing) || {};
        return { id: f.id, tag: 'Practice item', prompt: esc(f.desc), opts: parts0.map(function (s) { return { label: s.name.replace(/\s*\(the beginning\)/i, ''), ok: s.id === f.missing }; }), why: '<p>' + esc(f.why) + pg(m.p) + '</p>' };
      });
      return mcqPage('What is missing?', 'Which part of the session was left out or done poorly?', ['#/session', 'Session structure'], { key: 'flaws', items: items, back: ['#/session', 'Session structure'] });
    }
    return missingView();
  };
  AFTER.drill = function (which) { mcqRender(); var names = { sorter: 'Cognitive model sorter', errors: 'Anxiety error spotter', tool: 'Which tool?', flaws: 'What is missing?' }; if (names[which]) noteVisit('#/drill/' + which, names[which], 'Practice'); };

  /* ---------- Downward arrow trainer ---------- */
  TITLES.arrow = 'Downward arrow trainer';
  var ARROW_WRONG = ['What is the evidence that this thought is true?', 'I am sure that is not the case.', 'What could you do to fix the situation?', 'How likely is that, from 0 to 100 percent?', 'Let’s set that aside and move to the next item.', 'Have you considered another way to look at it?'];
  var ar = null;
  VIEWS.arrow = function (id) {
    var list = DR.arrows || [], done = doneMap('arrow');
    if (!id) {
      return page(head('Downward arrow trainer', 'The downward arrow asks for the personal meaning of a thought, again and again, until the doubt label appears.', ['#/practice', 'Practice']) +
        '<div class="card"><p class="card__k">The book’s downward arrow questions' + pg(20) + '</p><ul class="tight">' + (DR.arrowQuestions || []).map(function (q) { return '<li>“' + esc(q) + '”</li>'; }).join('') + '</ul></div>' +
        '<h2>Chains</h2><div class="stack">' + list.map(function (a, i) { return '<a class="row row--sm" href="#/arrow/' + a.id + '"><span class="row__n">' + (i + 1) + '</span><span><h3>' + esc(a.situation) + '</h3><p>' + srcTag(a.src) + ' · ' + plural(a.chain.length, 'step') + '</p></span>' + (done[a.id] ? '<span class="badge badge--ok">Done</span>' : '<span></span>') + '</a>'; }).join('') + '</div>' +
        '<h2>When the label is hard to reach</h2><div class="card"><ul class="tight">' + (DR.arrowPitfalls || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>');
    }
    var a = byId(list, id); if (!a) return missingView();
    ar = { a: a, step: 0, phase: 'q', wrong: 0, opts: null, msg: '' };
    return page(head('Downward arrow', a.situation, ['#/arrow', 'Downward arrow trainer']) + '<div id="ar-root"></div>');
  };
  function arOpts() {
    var a = ar.a, o;
    if (ar.phase === 'q') o = [{ label: a.chain[ar.step].question, ok: true }].concat(shuffle(ARROW_WRONG).slice(0, 3).map(function (x) { return { label: x, ok: false }; }));
    else if (ar.phase === 'label') {
      var other = (DR.doubtLabels || {})[a.theme === 'undesirable' ? 'incompetent' : 'undesirable'] || [];
      o = [{ label: a.label, ok: true }].concat(shuffle(other).slice(0, 3).map(function (x) { return { label: 'I’m ' + x.toLowerCase() + '.', ok: false }; }));
    } else o = [{ label: 'Undesirable (social, sociotropic theme)', ok: a.theme === 'undesirable' }, { label: 'Incapable (achievement, autonomous theme)', ok: a.theme === 'incompetent' }];
    return ar.phase === 'theme' ? o : shuffle(o);
  }
  function arRender() {
    var root = $('#ar-root'); if (!root || !ar) return;
    var a = ar.a, shown = a.chain.slice(0, ar.phase === 'q' ? ar.step + 1 : a.chain.length), html = '<ol class="chain">';
    shown.forEach(function (c, i) {
      html += '<li class="chain__n"><span class="chain__k">Automatic thought</span>“' + esc(c.thought) + '”</li>';
      if (i < ar.step || ar.phase !== 'q') html += '<li class="chain__q"><span class="chain__k">You asked</span>“' + esc(c.question) + '”</li>';
    });
    if (ar.phase === 'theme' || ar.phase === 'end') html += '<li class="chain__n chain__n--label"><span class="chain__k">Doubt label</span>“' + esc(a.label) + '”</li>';
    html += '</ol>';
    if (ar.phase === 'end') {
      html += '<div class="callout callout--good"><p class="callout__title">Chain complete</p>' + (ar.wrong ? plural(ar.wrong, 'slip') + ' along the way. ' : 'No slips. ') + 'The label sits in the ' + (a.theme === 'undesirable' ? 'undesirable (sociotropic)' : 'incapable (autonomous)') + ' theme.' + pg(a.p) + '</div>' +
        '<p class="actions"><a class="btn btn--solid" href="#/arrow">More chains</a> <button type="button" class="btn" id="ar-redo">Repeat</button></p>';
      root.innerHTML = html; $('#ar-redo').addEventListener('click', function () { route(); }); return;
    }
    if (!ar.opts) ar.opts = arOpts();
    var ask = ar.phase === 'q' ? 'What do you ask next?' : ar.phase === 'label' ? 'Which doubt label has the client reached?' : 'Which theme does this label belong to?';
    html += '<div class="q-card"><p class="q-card__q">' + ask + '</p><div class="opts">' + ar.opts.map(function (o, j) { return '<button type="button" class="opt' + (o.tried ? ' is-wrong' : '') + '" data-j="' + j + '"' + (o.tried ? ' disabled' : '') + '><span class="opt__k">' + (j + 1) + '</span><span>' + esc(o.label) + '</span></button>'; }).join('') + '</div>' +
      (ar.msg ? '<div class="why" role="status"><p class="verdict is-wrong">Not quite</p><p>' + esc(ar.msg) + '</p></div>' : '') + '</div>';
    root.innerHTML = html;
    $all('.opt', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = ar.opts[Number(b.getAttribute('data-j'))];
        if (!o.ok) { o.tried = true; ar.wrong++; ar.msg = ar.phase === 'q' ? 'That evaluates, reassures or problem-solves. The downward arrow only asks what the thought means about the client.' : ar.phase === 'label' ? 'That label belongs to the other theme. Follow the meaning the client gave.' : 'Look at whether the label is about being accepted by others or about being capable.'; arRender(); return; }
        ar.msg = ''; ar.opts = null;
        if (ar.phase === 'q') { if (ar.step + 1 < ar.a.chain.length) ar.step++; else ar.phase = 'label'; }
        else if (ar.phase === 'label') ar.phase = 'theme';
        else { ar.phase = 'end'; markDone('arrow', ar.a.id); }
        arRender();
      });
    });
  }
  AFTER.arrow = function (id) { if (id) { arRender(); noteVisit('#/arrow', 'Downward arrow trainer', 'Practice'); } };

  /* ---------- Doubt conceptualization builder ---------- */
  TITLES.concept = 'Conceptualization builder';
  var VAL_OPTS = [['sociotropy', 'Sociotropy', 'Values connection, acceptance and close relationships'], ['autonomy', 'Autonomy', 'Values achievement, independence and control'], ['both', 'Both', 'High value on both domains']];
  var THEME_OPTS = [['undesirable', 'Undesirable', 'Doubt about being loved or accepted'], ['incompetent', 'Incapable', 'Doubt about competence or strength'], ['both', 'Both', 'Doubt in both domains']];
  function conceptSteps(c) {
    var s = [];
    if (c.values) s.push({ k: 'values', type: 'choice', q: 'What does this client value most?', opts: VAL_OPTS, ans: c.values, p: 11 });
    s.push({ k: 'history', type: 'text', q: 'Which life experiences shaped this client’s view of themselves?', hint: 'List the experiences and the messages the client took from them.', model: c.history, p: 20 });
    s.push({ k: 'label', type: 'text', q: 'What is the doubt label?', hint: 'The name the client calls themselves when distressed. Start with “I am…”.', model: c.doubtLabels, p: 18 });
    s.push({ k: 'theme', type: 'choice', q: 'Which theme does the doubt label belong to?', opts: THEME_OPTS, ans: c.theme, p: 18 });
    s.push({ k: 'pos', type: 'text', q: 'Write the positive assumptions.', hint: '“If I (behavior), then (good outcome for the doubt).”', model: c.assumptionsPos, p: 24 });
    s.push({ k: 'neg', type: 'text', q: 'Write the negative assumptions.', hint: '“If I do not (behavior), then (feared outcome).”', model: c.assumptionsNeg, p: 24 });
    s.push({ k: 'comp', type: 'text', q: 'Which ineffective compensatory actions follow?', hint: 'What the client does to protect against the doubt. Think avoidance, ineffective communication, perfectionism, self-harm.', model: c.compensatory, p: 23 });
    return s;
  }
  function conceptDraft(id) { return (store.get('concept', null) || {})[id] || { ans: {}, seen: {}, rate: {} }; }
  function saveDraft(id, d) { var all = store.get('concept', null) || {}; all[id] = d; store.set('concept', all); }
  VIEWS.concept = function (id) {
    var list = DR.concepts || [], done = doneMap('concept');
    if (!id) {
      return page(head('Doubt conceptualization builder', 'Work through the book’s doubt conceptualization model for a case: values, history, doubt label, assumptions, compensatory actions. Write your own answer first, then compare.', ['#/practice', 'Practice']) +
        '<div class="stack">' + list.map(function (c, i) { var d = conceptDraft(c.id), started = Object.keys(d.seen).length; return '<a class="row row--sm" href="#/concept/' + esc(c.id) + '"><span class="row__n">' + (i + 1) + '</span><span><h3>' + esc(c.title) + '</h3><p>' + (c.src === 'book' ? 'Case from the book' + (c.p ? ', p. ' + c.p : '') : 'Practice case built from the book’s categories') + '</p></span>' + (done[c.id] ? '<span class="badge badge--ok">Done</span>' : started ? '<span class="badge badge--soft">In progress</span>' : '<span></span>') + '</a>'; }).join('') + '</div>' +
        '<h2>The pieces of the model' + pg(26) + '</h2><div class="card"><ol class="steps"><li><strong>Values.</strong> Sociotropy, autonomy or both tell you which situations will hurt.</li><li><strong>History.</strong> Life experiences and the messages the client took from them.</li><li><strong>Doubt label.</strong> The core negative name the client gives themselves.</li><li><strong>Assumptions.</strong> Positive and negative “if, then” rules that link the label to behavior.</li><li><strong>Ineffective compensatory actions.</strong> What the client does to protect against the doubt.</li></ol></div>' +
        '<div class="callout"><p class="callout__title">Keep it de-identified</p>Use these teaching cases only. Do not type real patient details into the app.</div>');
    }
    var c = byId(list, id); if (!c) return missingView();
    return page(head(c.title, c.src === 'book' ? 'Case from the book' : 'Practice case', ['#/concept', 'Conceptualization builder']) +
      '<div class="card vign"><p class="card__k">The case</p><p>' + esc(c.vignette) + '</p></div><div id="cb-root"></div>');
  };
  function cbRender(id) {
    var root = $('#cb-root'), c = byId(DR.concepts || [], id); if (!root || !c) return;
    var steps = conceptSteps(c), d = conceptDraft(id), html = '', allSeen = true;
    steps.forEach(function (s, i) {
      var seen = !!d.seen[s.k], prev = i === 0 || !!d.seen[steps[i - 1].k];
      if (!seen) allSeen = false;
      if (!prev) return;
      html += '<section class="cb" data-k="' + s.k + '"><h2><span class="cb__n">' + (i + 1) + '</span>' + esc(s.q) + pg(s.p) + '</h2>';
      if (s.type === 'choice') {
        html += '<div class="opts">' + s.opts.map(function (o) {
          var cls = 'opt' + (seen ? (o[0] === s.ans ? ' is-correct' : (d.ans[s.k] === o[0] ? ' is-wrong' : ' is-dim')) : '');
          return '<button type="button" class="' + cls + '" data-choice="' + o[0] + '"' + (seen ? ' disabled' : '') + '><span><strong>' + o[1] + '</strong><br><small>' + o[2] + '</small></span></button>';
        }).join('') + '</div>' + (seen ? '<p class="verdict ' + (d.ans[s.k] === s.ans ? 'is-right' : 'is-wrong') + '">' + (d.ans[s.k] === s.ans ? 'Correct' : 'The model answer is highlighted') + '</p>' : '');
      } else {
        html += '<p class="muted">' + esc(s.hint) + '</p><label class="sr-only" for="cb-' + s.k + '">Your answer</label><textarea class="field" id="cb-' + s.k + '" rows="3" placeholder="Your answer"' + (seen ? ' readonly' : '') + '>' + esc(d.ans[s.k] || '') + '</textarea>';
        if (!seen) html += '<p class="actions"><button type="button" class="btn btn--solid" data-reveal="' + s.k + '">Compare with the model answer</button></p>';
        else html += '<div class="why"><p class="card__k">Model answer</p><ul class="tight">' + s.model.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' +
          '<div class="selfrate" role="group" aria-label="How close were you?">' + [['got', 'Got it'], ['part', 'Partly'], ['miss', 'Missed it']].map(function (r) { return '<button type="button" class="filter" data-rate-k="' + s.k + '" data-rate-v="' + r[0] + '" aria-pressed="' + (d.rate[s.k] === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</div></div>';
      }
      html += '</section>';
    });
    if (allSeen) {
      var got = 0, tot = 0;
      steps.forEach(function (s) { tot++; if (s.type === 'choice' ? d.ans[s.k] === s.ans : d.rate[s.k] === 'got') got++; });
      html += '<h2>The finished conceptualization' + pg(c.p) + '</h2><div class="model">' +
        [['Life experiences', c.history], ['Doubt label', c.doubtLabels], ['Assumptions', c.assumptionsPos.concat(c.assumptionsNeg)], ['Ineffective compensatory actions', c.compensatory]].map(function (b) { return '<div class="model__n"><p class="model__l">' + b[0] + '</p><ul class="tight">' + b[1].map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>'; }).join('<div class="model__a" aria-hidden="true">↓</div>') + '</div>' +
        '<p class="muted">' + got + ' of ' + tot + ' steps on target by your own rating.</p><p class="actions"><a class="btn btn--solid" href="#/concept">More cases</a> <button type="button" class="btn" id="cb-reset">Start this case again</button></p>';
      if (!doneMap('concept')[id]) markDone('concept', id);
    }
    root.innerHTML = html;
    $all('textarea', root).forEach(function (ta) { ta.addEventListener('input', function () { var dd = conceptDraft(id); dd.ans[ta.id.slice(3)] = ta.value; saveDraft(id, dd); }); });
    $all('[data-choice]', root).forEach(function (b) { b.addEventListener('click', function () { var k = b.closest('.cb').getAttribute('data-k'), dd = conceptDraft(id); dd.ans[k] = b.getAttribute('data-choice'); dd.seen[k] = 1; saveDraft(id, dd); cbRender(id); }); });
    $all('[data-reveal]', root).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-reveal'), dd = conceptDraft(id), ta = $('#cb-' + k); dd.ans[k] = ta ? ta.value : ''; dd.seen[k] = 1; saveDraft(id, dd); cbRender(id); }); });
    $all('[data-rate-k]', root).forEach(function (b) { b.addEventListener('click', function () { var dd = conceptDraft(id); dd.rate[b.getAttribute('data-rate-k')] = b.getAttribute('data-rate-v'); saveDraft(id, dd); cbRender(id); }); });
    var rs = $('#cb-reset'); if (rs) rs.addEventListener('click', function () { if (window.confirm('Clear your answers for this case?')) { saveDraft(id, { ans: {}, seen: {}, rate: {} }); cbRender(id); window.scrollTo(0, 0); } });
  }
  AFTER.concept = function (id) { if (id) { cbRender(id); var c = byId(DR.concepts || [], id); if (c) noteVisit('#/concept/' + id, 'Conceptualization: ' + c.title, 'Practice'); } };

  /* ---------- Session structure sequencer ---------- */
  TITLES.session = 'Session structure';
  var seq = null;
  VIEWS.session = function () {
    var parts0 = DR.session || [];
    seq = { order: shuffle(parts0.map(function (s) { return s.id; })), checked: false };
    if (seq.order.join() === parts0.map(function (s) { return s.id; }).join()) seq.order.reverse();
    return page(head('Session structure sequencer', 'Put the parts of a CBT session in the order the book teaches. Use the arrows to move each part.', ['#/practice', 'Practice']) +
      '<div id="seq-root"></div><h2>Next</h2><a class="row" href="#/drill/flaws"><span class="row__ico">' + icon('alert') + '</span><span><h3>What is missing?</h3><p>Read a short session and name the part that was skipped or done poorly.</p><p class="row__meta">' + esc(statLine('flaws', DR.sessionFlaws || [])) + '</p></span><span></span></a>');
  };
  function seqRender(focusId, dir) {
    var root = $('#seq-root'), parts0 = DR.session || []; if (!root || !seq) return;
    var right = parts0.map(function (s) { return s.id; }), allOk = seq.order.join() === right.join();
    root.innerHTML = '<ol class="seq">' + seq.order.map(function (id, i) {
      var s = byId(parts0, id), ok = right[i] === id;
      return '<li class="seq__i' + (seq.checked ? (ok ? ' is-ok' : ' is-off') : '') + '"><span class="seq__n">' + (i + 1) + '</span><span class="seq__t">' + esc(s.name.replace(/\s*\(the beginning\)/i, '')) + (seq.checked && allOk ? '<small>' + esc(s.what) + pg(s.p) + '</small>' : '') + '</span>' +
        (allOk && seq.checked ? '' : '<span class="seq__b"><button type="button" class="hist-btn seq__btn" data-mv="-1" data-id="' + id + '" aria-label="Move ' + esc(s.name) + ' up"' + (i === 0 ? ' disabled' : '') + '>' + icon('chevron', 'seq__ico seq__ico--up') + '</button><button type="button" class="hist-btn seq__btn" data-mv="1" data-id="' + id + '" aria-label="Move ' + esc(s.name) + ' down"' + (i === seq.order.length - 1 ? ' disabled' : '') + '>' + icon('chevron', 'seq__ico seq__ico--down') + '</button></span>') + '</li>';
    }).join('') + '</ol>' +
      (seq.checked && allOk ? '<div class="callout callout--good"><p class="callout__title">In order</p>The first three parts together make up the beginning of the session. Each agenda item then gets its own what, how, summary and homework.</div><p class="actions"><button type="button" class="btn" id="seq-again">Shuffle again</button></p>'
        : '<p class="actions"><button type="button" class="btn btn--solid" id="seq-check">Check the order</button>' + (seq.checked ? ' <span class="muted">Parts marked in red are out of place. Move them and check again.</span>' : '') + '</p>');
    $all('[data-mv]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-id'), d = Number(b.getAttribute('data-mv')), i = seq.order.indexOf(id), j = i + d;
        if (j < 0 || j >= seq.order.length) return;
        seq.order.splice(i, 1); seq.order.splice(j, 0, id); seq.checked = false; seqRender(id, d);
      });
    });
    var ck = $('#seq-check'); if (ck) ck.addEventListener('click', function () { seq.checked = true; if (seq.order.join() === right.join()) store.set('done:session', today()); seqRender(); });
    var ag = $('#seq-again'); if (ag) ag.addEventListener('click', function () { route(); });
    if (focusId) { var fb = $('[data-id="' + focusId + '"][data-mv="' + dir + '"]', root); if (fb && !fb.disabled) fb.focus({ preventScroll: true }); else { fb = $('[data-id="' + focusId + '"]:not([disabled])', root); if (fb) fb.focus({ preventScroll: true }); } }
  }
  AFTER.session = function () { seqRender(); noteVisit('#/session', 'Session structure sequencer', 'Practice'); };

  /* ---------- CTRS self-rater ---------- */
  TITLES.ctrs = 'CTRS self-rater';
  VIEWS.ctrs = function () {
    var C = DR.ctrs || { items: [] }, h = store.get('ctrs', null) || [];
    return page(head('CTRS self-rater', 'Rate one of your own sessions on the 11 areas of the Cognitive Therapy Rating Scale, and watch your totals over time.', ['#/practice', 'Practice']) +
      '<div class="callout"><p class="callout__title">About the scale' + pg(C.p) + '</p>' + esc(C.about || '') + ' This screen lists the item names with a short reminder only. Use the full scale and its anchor descriptions in the book when you rate.</div>' +
      '<form id="ctrs-form" class="card"><p><label class="lbl" for="ctrs-label">Session label (no patient names)</label><input class="field" id="ctrs-label" type="text" maxlength="60" placeholder="e.g. OPD session 3, supervision tape"></p>' +
      C.items.map(function (it) {
        return '<fieldset class="setting ctrs__i"><legend>' + it.n + '. ' + esc(it.name) + '</legend><p class="muted">' + esc(it.gist) + '</p><div class="seg seg--7">' + [0, 1, 2, 3, 4, 5, 6].map(function (v) { return '<label><input type="radio" name="ctrs' + it.n + '" value="' + v + '"><span>' + v + '</span></label>'; }).join('') + '</div></fieldset>';
      }).join('') +
      '<p><label class="lbl" for="ctrs-note">What will you work on next?</label><textarea class="field" id="ctrs-note" rows="2"></textarea></p>' +
      '<p class="ctrs__total" id="ctrs-total" role="status">Total: 0 of 66 · 0 of 11 rated</p><p class="actions"><button type="submit" class="btn btn--solid">Save this rating</button></p></form>' +
      '<h2>Your ratings</h2>' + (h.length
        ? '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Session</th><th>Total</th><th>Lowest areas</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' + h.slice().reverse().map(function (e) {
            var low = C.items.slice().sort(function (a, b) { return e.s[a.n] - e.s[b.n]; }).slice(0, 2).map(function (it) { return it.name + ' (' + e.s[it.n] + ')'; }).join(', ');
            return '<tr><td>' + esc(fmtDate(e.d)) + '</td><td>' + esc(e.l || '') + (e.note ? '<br><small class="muted">' + esc(e.note) + '</small>' : '') + '</td><td><strong>' + e.t + '</strong>' + (e.t >= 40 ? ' <span class="badge badge--ok">40+</span>' : '') + '</td><td>' + esc(low) + '</td><td><button type="button" class="link-btn" data-del="' + e.id + '">Remove</button></td></tr>';
          }).join('') + '</tbody></table></div><div class="trend" aria-hidden="true">' + h.slice(-12).map(function (e) { return '<span class="trend__b' + (e.t >= 40 ? ' is-ok' : '') + '" style="height:' + Math.max(4, Math.round(e.t / 66 * 100)) + '%" title="' + e.t + '"></span>'; }).join('') + '</div><p class="muted">Bars show your last ratings out of 66. The book gives a total of 40 or more as the competency mark.</p>'
        : '<div class="empty"><p>No ratings saved yet. They stay on this device and are included in your backup.</p></div>'));
  };
  AFTER.ctrs = function () {
    var f = $('#ctrs-form'), C = DR.ctrs || { items: [] }; if (!f) return;
    function read() { var s = {}, n = 0, tot = 0; C.items.forEach(function (it) { var r = f.querySelector('input[name="ctrs' + it.n + '"]:checked'); if (r) { s[it.n] = Number(r.value); n++; tot += Number(r.value); } }); return { s: s, n: n, t: tot }; }
    f.addEventListener('change', function () { var r = read(); $('#ctrs-total').textContent = 'Total: ' + r.t + ' of 66 · ' + r.n + ' of 11 rated'; });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var r = read();
      if (r.n < C.items.length) { $('#ctrs-total').textContent = 'Rate all 11 areas before saving. ' + r.n + ' of 11 rated so far.'; $('#ctrs-total').classList.add('is-warn'); return; }
      var h = store.get('ctrs', null) || [], d = new Date();
      h.push({ id: Date.now(), d: d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()), l: $('#ctrs-label').value.trim(), note: $('#ctrs-note').value.trim(), s: r.s, t: r.t });
      store.set('ctrs', h); route();
    });
    $all('[data-del]').forEach(function (b) { b.addEventListener('click', function () { if (!window.confirm('Remove this rating?')) return; var id = Number(b.getAttribute('data-del')); store.set('ctrs', (store.get('ctrs', null) || []).filter(function (e) { return e.id !== id; })); route({ keepScroll: true }); }); });
    noteVisit('#/ctrs', 'CTRS self-rater', 'Practice');
  };

  /* ---------- Model maps ---------- */
  TITLES.models = 'Model maps'; TITLES.model = 'Model map';
  var mt = null;
  VIEWS.models = function () {
    var done = doneMap('model');
    return page(head('Model maps', 'Each cognitive model as a chain from trigger to outcome. Read the map, then rebuild it from memory.') +
      CH.map(function (c) {
        var ms = MODELS.filter(function (m) { return m.ch === c.n; }); if (!ms.length) return '';
        return '<h2>' + c.n + '. ' + esc(c.title) + '</h2><div class="stack">' + ms.map(function (m) { return '<a class="row row--sm" href="#/model/' + esc(m.id) + '"><span class="row__ico">' + icon('flow') + '</span><span><h3>' + esc(m.title) + '</h3><p>' + plural(m.steps.length, 'step') + (m.p ? ' · p. ' + m.p : '') + '</p></span>' + (done[m.id] ? '<span class="badge badge--ok">Rebuilt</span>' : '<span></span>') + '</a>'; }).join('') + '</div>';
      }).join('') +
      '<div class="callout"><p class="callout__title">About these maps</p>Where the book prints a diagram, the map follows it. Where the book describes a model in prose, the chain is assembled from that description. The page number takes you to the source.</div>');
  };
  VIEWS.model = function (id, mode) {
    var m = byId(MODELS, id); if (!m) return missingView();
    if (mode === 'test') { mt = { m: m, i: 0, wrong: 0, msg: '' }; return page(head('Rebuild: ' + m.title, 'Choose each step in order.', ['#/model/' + m.id, 'Model map']) + '<div id="mt-root"></div>'); }
    return page(head(m.title, 'Chapter ' + m.ch + (m.p ? ' · book page ' + m.p : ''), ['#/models', 'Model maps']) +
      (m.intro ? '<p class="lead">' + defined(m.intro) + '</p>' : '') +
      '<div class="model">' + m.steps.map(function (s, i) { return '<div class="model__n"><p class="model__l"><span class="model__k">' + (i + 1) + '</span>' + esc(s.label) + '</p><p class="model__d">' + defined(s.detail) + '</p></div>'; }).join('<div class="model__a" aria-hidden="true">↓</div>') + '</div>' +
      (m.notes && m.notes.length ? '<h2>Notes</h2><ul class="prose">' + m.notes.map(function (n) { return '<li>' + defined(n) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="actions"><a class="btn btn--solid" href="#/model/' + esc(m.id) + '/test">Rebuild it from memory</a> <a class="btn" href="#/chapter/' + m.ch + '">Chapter ' + m.ch + ' notes</a></p>');
  };
  function mtRender() {
    var root = $('#mt-root'); if (!root || !mt) return;
    var m = mt.m, html = '<div class="model">' + m.steps.slice(0, mt.i).map(function (s, i) { return '<div class="model__n"><p class="model__l"><span class="model__k">' + (i + 1) + '</span>' + esc(s.label) + '</p></div>'; }).join('<div class="model__a" aria-hidden="true">↓</div>') + '</div>';
    if (mt.i >= m.steps.length) {
      markDone('model', m.id);
      root.innerHTML = html + '<div class="callout callout--good"><p class="callout__title">Model rebuilt</p>' + (mt.wrong ? plural(mt.wrong, 'wrong turn') + '. Try once more tomorrow.' : 'No wrong turns.') + '</div><p class="actions"><a class="btn btn--solid" href="#/models">More models</a> <a class="btn" href="#/model/' + esc(m.id) + '">See the full map</a></p>';
      return;
    }
    if (!mt.opts) mt.opts = shuffle(m.steps.slice(mt.i).map(function (s, k) { return { label: s.label, ok: k === 0 }; }));
    root.innerHTML = html + '<div class="q-card"><p class="q-card__q">' + (mt.i === 0 ? 'Where does the chain start?' : 'What comes next?') + ' <span class="muted">Step ' + (mt.i + 1) + ' of ' + m.steps.length + '</span></p><div class="opts">' + mt.opts.map(function (o, j) { return '<button type="button" class="opt' + (o.tried ? ' is-wrong' : '') + '" data-j="' + j + '"' + (o.tried ? ' disabled' : '') + '><span class="opt__k">' + (j + 1) + '</span><span>' + esc(o.label) + '</span></button>'; }).join('') + '</div>' + (mt.msg ? '<div class="why" role="status"><p class="verdict is-wrong">Not yet</p><p>' + esc(mt.msg) + '</p></div>' : '') + '</div>';
    $all('.opt', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var o = mt.opts[Number(b.getAttribute('data-j'))];
        if (!o.ok) { o.tried = true; mt.wrong++; mt.msg = 'That step comes later in the chain.'; mtRender(); return; }
        mt.i++; mt.opts = null; mt.msg = ''; mtRender();
      });
    });
  }
  AFTER.model = function (id, mode) { var m = byId(MODELS, id); if (!m) return; if (mode === 'test') mtRender(); noteVisit('#/model/' + id, m.title, 'Model map'); };

  /* ---------- Tool library ---------- */
  TITLES.tools = 'Tool library'; TITLES.tool = 'Tool';
  VIEWS.tools = function () {
    return page(head('Tool library', 'Every intervention and worksheet the book names, with what it is for and how to run it.') +
      '<p><label class="sr-only" for="tq">Filter tools</label><input class="field" id="tq" type="search" placeholder="Filter tools" autocomplete="off"></p>' +
      CH.map(function (c) {
        var ts = TOOLS.filter(function (x) { return x.ch === c.n; }); if (!ts.length) return '';
        return '<section class="tl"><h2>' + c.n + '. ' + esc(c.title) + '</h2><div class="stack">' + ts.map(function (x) { return '<a class="row row--sm tl__i" data-k="' + esc((x.name + ' ' + x.what).toLowerCase()) + '" href="#/tool/' + encodeURIComponent(x.id) + '"><span class="row__ico">' + icon('tool') + '</span><span><h3>' + esc(x.name) + '</h3><p>' + esc(x.what) + '</p></span><span></span></a>'; }).join('') + '</div></section>';
      }).join(''));
  };
  AFTER.tools = function () {
    var q = $('#tq'); if (!q) return;
    q.addEventListener('input', function () { var v = q.value.trim().toLowerCase(); $all('.tl').forEach(function (sec) { var n = 0; $all('.tl__i', sec).forEach(function (el) { var on = !v || el.getAttribute('data-k').indexOf(v) > -1; el.hidden = !on; if (on) n++; }); sec.hidden = n === 0; }); });
  };
  VIEWS.tool = function (id) {
    var x = toolById(id); if (!x) return missingView();
    return page(head(x.name, 'Chapter ' + x.ch + (x.p ? ' · book page ' + x.p : ''), ['#/tools', 'Tool library']) +
      '<div class="card"><p class="card__k">What it is</p><p>' + defined(x.what) + '</p>' + (x.when ? '<p class="card__k">When to use it</p><p>' + defined(x.when) + '</p>' : '') + '</div>' +
      (x.how && x.how.length ? '<h2>How to run it</h2><ol class="steps prose">' + x.how.map(function (s) { return '<li>' + defined(s) + '</li>'; }).join('') + '</ol>' : '') +
      '<p class="actions"><a class="btn" href="#/chapter/' + x.ch + '">Chapter ' + x.ch + ' notes</a> <a class="btn" href="#/drill/tool">Practise: Which tool?</a></p>');
  };
