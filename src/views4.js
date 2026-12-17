  /* ===================================================================================
     CBT TRAINER, FOURTH RELEASE: goal-setting drill, personality disorder beliefs, CT-R notes
     =================================================================================== */
  ICONS.flag = '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>';
  ICONS.grid = '<rect x="4" y="4" width="7" height="7" rx="1.500"/><rect x="13" y="4" width="7" height="7" rx="1.500"/><rect x="4" y="13" width="7" height="7" rx="1.500"/><rect x="13" y="13" width="7" height="7" rx="1.500"/>';
  [['Problem list and goals', 'treatment goals specific measurable realistic vague goal rewrite', '#/goals'], ['Personality disorder beliefs', 'core beliefs strategies cluster paranoid schizoid schizotypal borderline histrionic antisocial narcissistic dependent avoidant obsessive-compulsive', '#/pd-beliefs'],
   ['Recovery-oriented cognitive therapy (CT-R)', 'psychosis negative symptoms desired life aspirations', '#/ctr']].forEach(function (r) { SEARCH_INDEX.push({ title: r[0], text: r[1], href: r[2], kind: 'Reference' }); });

  /* ---------- Problem list and goals ---------- */
  TITLES.goals = 'Problem list and goals';
  VIEWS.goals = function () {
    var G = EX.goals || [], D = EX.goalDrill || [], st = store.get('goals', null) || {};
    return page(head('Problem list and goals', 'How the book builds a problem list and turns each problem into a workable treatment goal. Then rewrite eight vague goals yourself.', ['#/practice', 'Practice']) +
      G.map(function (g) { return '<section class="note"><h2>' + esc(g.h) + pg(33) + '</h2><ul class="prose">' + g.points.map(function (p) { return '<li>' + defined(p) + '</li>'; }).join('') + '</ul></section>'; }).join('') +
      '<h2>Rewrite the goal</h2><p class="muted">Type a better version, then compare. ' + Object.keys(st).filter(function (k) { return st[k].seen; }).length + ' of ' + D.length + ' compared.</p>' +
      D.map(function (x, i) {
        var s = st[i] || {};
        return '<div class="card gd" data-i="' + i + '"><p class="card__k">' + srcTag(x.src) + '</p><p class="gd__v">“' + esc(x.vague) + '”</p><label class="sr-only" for="gd-' + i + '">Your rewrite</label><textarea class="field" id="gd-' + i + '" rows="2" placeholder="A specific, realistic goal that is about the client"' + (s.seen ? ' readonly' : '') + '>' + esc(s.t || '') + '</textarea>' +
          (s.seen ? '<div class="why"><p class="card__k">The book’s direction</p><p>' + esc(x.better) + '</p><p class="muted">' + esc(x.why) + '</p></div>' : '<p class="actions"><button type="button" class="btn btn--solid" data-gd="' + i + '">Compare</button></p>') + '</div>';
      }).join('') +
      '<p class="actions"><button type="button" class="btn" id="gd-reset">Start the drill again</button> <a class="btn" href="#/chapter/3">Chapter 3 notes</a></p>');
  };
  AFTER.goals = function () {
    $all('[data-gd]').forEach(function (b) { b.addEventListener('click', function () { var i = b.getAttribute('data-gd'), st = store.get('goals', null) || {}; st[i] = { seen: 1, t: $('#gd-' + i).value }; store.set('goals', st); route({ keepScroll: true }); }); });
    var r = $('#gd-reset'); if (r) r.addEventListener('click', function () { if (window.confirm('Clear your rewrites?')) { store.set('goals', {}); route({ keepScroll: true }); } });
    noteVisit('#/goals', 'Problem list and goals', 'Practice');
  };

  /* ---------- Personality disorder beliefs ---------- */
  TITLES['pd-beliefs'] = 'Personality disorder beliefs';
  function pdClean(s) { return String(s).replace(/\s*\(p\.\s*\d+\)\s*$/, ''); }
  VIEWS['pd-beliefs'] = function () {
    var P = EX.pdBeliefs || [];
    return page(head('Personality disorder beliefs', 'The core beliefs and strategies the book links to each personality disorder in Chapter 9.', ['#/chapter/9', 'Chapter 9']) +
      '<p class="actions"><a class="btn btn--solid" href="#/drill/pd">Test yourself</a> <a class="btn" href="#/chapter/9/pd-model">Read the model in depth</a></p>' +
      '<div class="cc">' + P.map(function (x) { return '<div class="cc__c"><p class="cc__t">' + esc(x.disorder) + pg(x.p) + '</p><p class="card__k">Core beliefs</p><ul class="tight">' + x.beliefs.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul><p class="card__k">Strategies</p><ul class="tight">' + x.strategies.map(function (b) { return '<li>' + esc(pdClean(b)) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>' +
      '<p class="muted">Beliefs are from the book’s page 186 and the over- and underdeveloped strategies from its table on page 210.</p>');
  };
  var _drill0 = VIEWS.drill;
  VIEWS.drill = function (which) {
    if (which !== 'pd') return _drill0.apply(null, arguments);
    var P = EX.pdBeliefs || [], items = [];
    P.forEach(function (x, i) {
      function opts() { return shuffle([{ label: x.disorder, ok: true }].concat(shuffle(P.filter(function (y) { return y !== x; })).slice(0, 3).map(function (y) { return { label: y.disorder, ok: false }; }))); }
      items.push({ id: 'pb' + i, tag: 'Core beliefs', prompt: esc(x.beliefs.join(' · ')), opts: opts(), why: '<p>' + esc(x.disorder) + ': ' + esc(x.beliefs.join('; ')) + '.' + pg(x.p) + '</p>' });
      if (x.strategies[0]) items.push({ id: 'ps' + i, tag: 'Typical strategy', prompt: esc(pdClean(x.strategies[0])), opts: opts(), why: '<p>The book links this pattern to ' + esc(x.disorder.toLowerCase()) + ' personality disorder, driven by the beliefs: ' + esc(x.beliefs.join('; ')) + '.' + pg(x.p) + '</p>' });
    });
    return mcqPage('Which personality disorder?', 'Match the core beliefs or strategy to the disorder, as the book pairs them.', ['#/pd-beliefs', 'Personality disorder beliefs'], { key: 'pd', items: pickSession('pd', items, 10), back: ['#/pd-beliefs', 'Belief table'] });
  };

  /* ---------- CT-R notes ---------- */
  TITLES.ctr = 'CT-R for psychosis';
  VIEWS.ctr = function () {
    return page(head('Recovery-oriented cognitive therapy (CT-R)', 'The recovery-oriented principles the book describes for psychosis, gathered from across Chapter 10.', ['#/chapter/10', 'Chapter 10']) +
      (EX.ctr || []).map(function (g) { return '<section class="note"><h2>' + esc(g.h) + pg(g.p) + '</h2><ul class="prose">' + g.points.map(function (p) { return '<li>' + defined(p) + '</li>'; }).join('') + '</ul></section>'; }).join('') +
      '<div class="callout"><p class="callout__title">About this page</p>The book has no separate CT-R section. These points are collected from where the chapter describes the approach.</div>' +
      '<p class="actions"><a class="btn" href="#/model/psychosis">Model map: psychosis</a> <a class="btn" href="#/chapter/10">Chapter 10 notes</a></p>');
  };
