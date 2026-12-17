  /* ===================================================================================
     CBT TRAINER, THIRD RELEASE: sub-chapters for the long chapters, case walkthroughs,
     and "Can you do this?" skill checklists (data/deep.js)
     =================================================================================== */
  var DEEP = window.CBT_DEEP || { subs: {}, walks: [], checks: {} };
  function subsOf(n) { return DEEP.subs[n] || []; }
  function walksOf(n) { return (DEEP.walks || []).filter(function (w) { return w.ch === Number(n); }); }
  function checksOf(n) { return DEEP.checks[n] || []; }
  function skillsDone(n) { var s = store.get('skills', null) || {}, k = 0; checksOf(n).forEach(function (x, i) { if (s[n + ':' + i]) k++; }); return k; }
  ICONS.steps = '<path d="M4 19h5v-5h5V9h6"/><path d="M4 19V5"/>';
  CH.forEach(function (c) {
    subsOf(c.n).forEach(function (s) {
      SEARCH_INDEX.push({ title: s.title, text: s.summary + ' ' + s.sections.map(function (x) { return x.h + ' ' + x.points.join(' '); }).join(' ') + ' ' + (s.interventions || []).map(function (x) { return x.name + ' ' + x.steps.join(' '); }).join(' '), href: '#/chapter/' + c.n + '/' + s.id, kind: 'Chapter ' + c.n });
    });
  });
  (DEEP.walks || []).forEach(function (w) { SEARCH_INDEX.push({ title: w.title, text: w.kase + ' ' + w.steps.map(function (s) { return s.what; }).join(' ') + ' ' + w.lesson, href: '#/walk/' + w.id, kind: 'Case walkthrough' }); });

  function deepSubsHTML(c) {
    var subs = subsOf(c.n); if (!subs.length) return '';
    var rd = store.get('subread', null) || {};
    return '<h2>In depth: ' + plural(subs.length, 'part') + '</h2><div class="stack">' + subs.map(function (s, i) {
      return '<a class="row row--sm" href="#/chapter/' + c.n + '/' + esc(s.id) + '"><span class="row__n">' + (i + 1) + '</span><span><h3>' + esc(s.title) + '</h3><p>' + esc(s.summary) + '</p><p class="row__meta">pp. ' + esc(s.pages) + '</p></span>' + (rd[c.n + ':' + s.id] ? '<span class="badge badge--ok">Read</span>' : '<span></span>') + '</a>';
    }).join('') + '</div><h2>Chapter overview</h2>';
  }
  function deepWalksHTML(c) {
    var ws = walksOf(c.n); if (!ws.length) return '';
    var dn = doneMap('walk');
    return '<h2>How the book does it</h2><div class="stack">' + ws.map(function (w) { return '<a class="row row--sm" href="#/walk/' + esc(w.id) + '"><span class="row__ico">' + icon('steps') + '</span><span><h3>' + esc(w.title) + '</h3><p>' + esc(w.kase) + '</p></span>' + (dn[w.id] ? '<span class="badge badge--ok">Done</span>' : '<span></span>') + '</a>'; }).join('') + '</div>';
  }
  function deepChecksHTML(c) {
    var cs = checksOf(c.n); if (!cs.length) return '';
    var s = store.get('skills', null) || {};
    return '<h2>Can you do this?</h2><p class="muted">Tick a skill once you can do it without the notes. ' + '<span id="skill-count">' + skillsDone(c.n) + '</span> of ' + cs.length + ' ticked.</p><ul class="skills">' + cs.map(function (x, i) {
      var k = c.n + ':' + i, on = !!s[k];
      return '<li class="skill"><button type="button" class="skill__b" data-skill="' + k + '" aria-pressed="' + on + '" aria-label="' + esc(x.skill) + '">' + icon('check', 'skill__ico') + '</button><span class="skill__t">' + esc(x.skill) + pg(x.p) + (x.link ? ' <a class="skill__go" href="' + esc(x.link) + '">Practise</a>' : '') + '</span></li>';
    }).join('') + '</ul>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-skill]') : null; if (!b) return;
    var s = store.get('skills', null) || {}, k = b.getAttribute('data-skill');
    if (s[k]) delete s[k]; else s[k] = today();
    store.set('skills', s); b.setAttribute('aria-pressed', String(!!s[k]));
    var n = k.split(':')[0], el = document.getElementById('skill-count'); if (el) el.textContent = skillsDone(n);
  });
  function deepSub(c, id) {
    var subs = subsOf(c.n), at = -1; subs.forEach(function (s, i) { if (s.id === id) at = i; });
    if (at < 0) return missingView();
    var s = subs[at], rd = store.get('subread', null) || {}, m = s.model ? byId(MODELS, s.model) : null, k = c.n + ':' + s.id;
    return page(head(s.title, 'Chapter ' + c.n + ', part ' + (at + 1) + ' of ' + subs.length + ' · book pages ' + s.pages, ['#/chapter/' + c.n, 'Chapter ' + c.n + ': ' + c.title]) +
      '<p class="lead">' + defined(s.summary) + '</p>' +
      '<p class="actions">' + (m ? '<a class="btn" href="#/model/' + esc(m.id) + '">Model map</a> ' : '') + '<button type="button" class="btn" data-subread="' + esc(k) + '" aria-pressed="' + (!!rd[k]) + '">' + (rd[k] ? 'Marked as read' : 'Mark as read') + '</button></p>' +
      s.sections.map(function (x) { return '<section class="note"><h2>' + esc(x.h) + pg(x.p) + '</h2><ul class="prose">' + x.points.map(function (p) { return '<li>' + defined(p) + '</li>'; }).join('') + '</ul></section>'; }).join('') +
      ((s.interventions || []).length ? '<h2>Interventions, step by step</h2>' + s.interventions.map(function (x) { return '<details class="iv"><summary>' + esc(x.name) + pg(x.p) + '</summary><ol class="steps">' + x.steps.map(function (st) { return '<li>' + defined(st) + '</li>'; }).join('') + '</ol></details>'; }).join('') : '') +
      ((s.pitfalls || []).length ? '<div class="callout callout--caution"><p class="callout__title">Watch for</p><ul class="tight">' + s.pitfalls.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<p class="actions">' + (at > 0 ? '<a class="btn" href="#/chapter/' + c.n + '/' + esc(subs[at - 1].id) + '">‹ ' + esc(subs[at - 1].title) + '</a> ' : '') + (at < subs.length - 1 ? '<a class="btn btn--solid" href="#/chapter/' + c.n + '/' + esc(subs[at + 1].id) + '">' + esc(subs[at + 1].title) + ' ›</a>' : '<a class="btn btn--solid" href="#/chapter/' + c.n + '">Back to Chapter ' + c.n + '</a>') + '</p>');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-subread]') : null; if (!b) return;
    var r = store.get('subread', null) || {}, k = b.getAttribute('data-subread');
    if (r[k]) delete r[k]; else r[k] = today();
    store.set('subread', r); b.setAttribute('aria-pressed', String(!!r[k])); b.textContent = r[k] ? 'Marked as read' : 'Mark as read';
  });

  /* ---------- Case walkthroughs ---------- */
  TITLES.walk = 'Case walkthrough';
  var wk = null;
  VIEWS.walk = function (id) {
    var w = byId(DEEP.walks || [], id); if (!w) return missingView();
    wk = { w: w, n: 1 };
    return page(head(w.title, 'How the book does it · Chapter ' + w.ch + (w.p ? ' · book page ' + w.p : ''), ['#/chapter/' + w.ch, 'Chapter ' + w.ch]) +
      '<div class="card vign"><p class="card__k">The case</p><p>' + esc(w.kase) + '</p></div><div id="wk-root"></div>');
  };
  function wkRender(focus) {
    var root = $('#wk-root'); if (!root || !wk) return;
    var w = wk.w, all = wk.n >= w.steps.length;
    root.innerHTML = '<ol class="chain">' + w.steps.slice(0, wk.n).map(function (s, i) { return '<li class="chain__n' + (/question|intervention|clinician|homework/i.test(s.stage) ? ' chain__n--do' : '') + '"><span class="chain__k">' + (i + 1) + '. ' + esc(s.stage) + '</span>' + defined(s.what) + '</li>'; }).join('') + '</ol>' +
      (all ? '<div class="callout callout--good"><p class="callout__title">The lesson</p>' + esc(w.lesson) + '</div><p class="actions"><a class="btn btn--solid" href="#/chapter/' + w.ch + '">Back to Chapter ' + w.ch + '</a> <button type="button" class="btn" id="wk-again">Go through it again</button></p>'
        : '<p class="muted">Step ' + wk.n + ' of ' + w.steps.length + '. Before you go on: what would you expect next, or what would you do?</p><p class="actions"><button type="button" class="btn btn--solid" id="wk-next">Show the next step</button> <button type="button" class="link-btn" id="wk-all">Show all</button></p>');
    var nx = $('#wk-next'); if (nx) { nx.addEventListener('click', function () { wk.n++; wkRender(true); }); if (focus) nx.focus({ preventScroll: true }); }
    var al = $('#wk-all'); if (al) al.addEventListener('click', function () { wk.n = w.steps.length; wkRender(); });
    var ag = $('#wk-again'); if (ag) ag.addEventListener('click', function () { wk.n = 1; wkRender(); window.scrollTo(0, 0); });
    if (all) markDone('walk', w.id);
    if (focus) { var last = root.querySelector('.chain li:last-child'); if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest' }); }
  }
  AFTER.walk = function (id) { var w = byId(DEEP.walks || [], id); if (w) { wkRender(); noteVisit('#/walk/' + id, w.title, 'Case walkthrough'); } };
