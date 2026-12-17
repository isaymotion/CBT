  /* ===================================================================================
     CBT TRAINER, SECOND RELEASE: worksheets, Socratic bank, write-up coach, model compare,
     coping cards, safety plan walkthrough, Tagalog question set (data/extras.js)
     =================================================================================== */
  var EX = window.CBT_EXTRAS || {};
  ICONS.sheet = '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>';
  ICONS.chat = '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-4 4v-4H6a2 2 0 0 1-2-2z"/>';
  ICONS.pen = '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>';
  ICONS.columns = '<rect x="3.5" y="4.5" width="7" height="15" rx="1.5"/><rect x="13.5" y="4.5" width="7" height="15" rx="1.5"/>';
  ICONS.heart = '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 8a4 4 0 0 1 7 2.4C19 15.600 12 20 12 20z"/>';
  ICONS.shield = '<path d="M12 3.500l7 2.500v5.500c0 4.500-3 7.500-7 9-4-1.500-7-4.500-7-9V6z"/><path d="M9 12l2.200 2.200L15 10.500"/>';
  ICONS.globe = '<circle cx="12" cy="12" r="8.500"/><path d="M3.500 12h17M12 3.500c2.500 2.300 2.500 14.700 0 17M12 3.500c-2.500 2.300-2.500 14.700 0 17"/>';
  (function () {
    var at = 0; for (var i = 0; i < NAV.length; i++) if (NAV[i].href === '#/ctrs') at = i + 1;
    NAV.splice(at, 0,
      { label: 'Worksheets', href: '#/worksheets', icon: 'sheet', group: 'Practice', meta: '5 fillable tools' },
      { label: 'Case write-up coach', href: '#/writeup', icon: 'pen', group: 'Practice', meta: 'Chapter 4 format' },
      { label: 'Socratic questions', href: '#/socratic', icon: 'chat', group: 'Reference', meta: function () { return (EX.socratic || []).length + ' questions'; } },
      { label: 'Coping cards', href: '#/coping', icon: 'heart', group: 'Reference', meta: function () { return (EX.copingCards || []).length + ' cards'; } },
      { label: 'Compare models', href: '#/compare', icon: 'columns', group: 'Reference', meta: 'Side by side' },
      { label: 'Safety plan', href: '#/safety-plan', icon: 'shield', group: 'Reference', meta: 'Step-by-step walkthrough' },
      { label: 'Sa Tagalog', href: '#/tagalog', icon: 'globe', group: 'Reference', meta: 'Draft questions' }
    );
  })();
  (EX.socratic || []).forEach(function (s) { SEARCH_INDEX.push({ title: s.q, text: s.purpose, href: '#/socratic/' + s.ch, kind: 'Socratic question' }); });
  (EX.copingCards || []).forEach(function (c) { SEARCH_INDEX.push({ title: 'Coping card: ' + c.title, text: c.lines.join(' '), href: '#/coping', kind: 'Coping card' }); });
  [['Worksheets', 'thought register pie chart continuum activity schedule fear hierarchy', '#/worksheets'], ['Case write-up coach', 'case history formulation treatment plan course of treatment', '#/writeup'],
   ['Compare models', 'side by side differences between disorders', '#/compare'], ['Safety plan walkthrough', 'safety planning intervention suicide crisis warning signs', '#/safety-plan'],
   ['Sa Tagalog', 'tagalog filipino questions downward arrow', '#/tagalog']].forEach(function (r) { SEARCH_INDEX.push({ title: r[0], text: r[1], href: r[2], kind: 'Practice' }); });

  /* ---------- Worksheets ---------- */
  TITLES.worksheets = 'Worksheets'; TITLES.worksheet = 'Worksheet';
  var ERR_NAMES = (EX.distortions || []).map(function (d) { return d.name; });
  var HOURS = ['6–7 a.m.', '7–8 a.m.', '8–9 a.m.', '9–10 a.m.', '10–11 a.m.', '11–12 p.m.', '12–1 p.m.', '1–2 p.m.', '2–3 p.m.', '3–4 p.m.', '4–5 p.m.', '5–6 p.m.', '6–7 p.m.', '7–8 p.m.', '8–9 p.m.', '9–10 p.m.', '10–11 p.m.', '11–12 a.m.', '12–6 a.m.'];
  var WS = {
    thought: { name: 'Thought register', p: 94, tool: '5:thought-register', what: 'Collect, evaluate and restructure one upsetting thought, ending with rethink, relax, respond.',
      fields: [
        { k: 'situation', label: 'Activating situation', hint: 'The external or internal trigger.', type: 'area' },
        { k: 'body', label: 'Body response', type: 'text' },
        { k: 'thoughts', label: 'Automatic thoughts', type: 'area' },
        { k: 'emotions', label: 'Emotions', type: 'text' },
        { k: 'intensity', label: 'Intensity now (0 = no distress, 10 = highest)', type: 'num', max: 10 },
        { k: 'errors', label: 'Thinking errors', type: 'checks', opts: ERR_NAMES },
        { k: 'label', label: 'Doubt label', hint: 'Use the downward arrow to reach it.', type: 'text' },
        { k: 'facts', label: 'Facts', hint: 'What do guided questions turn up? Only the data.', type: 'area' },
        { k: 'rethink', label: 'Go time. Rethink: the new, objective conclusion', type: 'area' },
        { k: 'relax', label: 'Relax: re-rate the emotion (0 to 10)', type: 'num', max: 10 },
        { k: 'respond', label: 'Respond: the effective action you will take', type: 'area' }
      ], example: 'amy', exName: 'Amy’s thought register from the book (p. 95)' },
    pie: { name: 'Responsibility pie chart', p: 98, tool: '5:pie-chart', what: 'List every factor behind an outcome and give each a share, so one person is not holding 100 percent.',
      fields: [
        { k: 'event', label: 'Event or situation', type: 'area' },
        { k: 'rows', label: 'Factors that could be contributing', type: 'rows', cols: [{ k: 'f', label: 'Factor', type: 'text' }, { k: 'pc', label: '%', type: 'num', max: 100 }], min: 4, add: 'Add a factor' },
        { k: 'reason', label: 'A more reasonable percentage for your own part', type: 'num', max: 100 }
      ], example: 'pie', exName: 'The book’s example: a child misbehaving at school (p. 98). You assign the percentages.' },
    continuum: { name: 'Cognitive continuum analysis', p: 100, tool: '5:continuum-analysis', what: 'Place a worst-case conclusion on a line from worst to best, one dimension at a time.',
      fields: [
        { k: 'event', label: 'The label or event', hint: 'The worst-case conclusion, in the client’s words.', type: 'text' },
        { k: 'rows', label: 'Dimensions', type: 'rows', cols: [{ k: 'd', label: 'Dimension', type: 'text' }, { k: 'w', label: 'Worst end', type: 'text' }, { k: 'b', label: 'Best end', type: 'text' }, { k: 'at', label: 'Where it really falls', type: 'range' }], min: 3, add: 'Add a dimension', stack: true },
        { k: 'conclusion', label: 'State your new conclusion', type: 'area' }
      ], example: 'continuum', exName: 'The book’s dinner party example (p. 103). The slider positions are for illustration.' },
    activity: { name: 'Activity schedule', p: 71, tool: '5:activity-schedule', what: 'Record what you did each hour and your mood then, to see which activities lift or sink mood.',
      fields: [
        { k: 'rows', label: 'One day, hour by hour', type: 'rows', cols: [{ k: 'h', label: 'Hour', type: 'select', opts: HOURS }, { k: 'a', label: 'What you were doing', type: 'text' }, { k: 'm', label: 'Mood 0 to 10', type: 'num', max: 10 }], min: 6, add: 'Add an hour', stack: true },
        { k: 'learn', label: 'What do you conclude?', hint: 'Which activities go with better mood? What needs more room: pleasure, mastery, social contact?', type: 'area' }
      ] },
    hierarchy: { name: 'Fear hierarchy', p: 119, tool: null, what: 'Rank feared situations from least to most distressing, then plan exposures from the bottom up.',
      fields: [
        { k: 'fear', label: 'The fear hypothesis to test', hint: 'What exactly does the client predict will happen?', type: 'area' },
        { k: 'rows', label: 'Feared situations', type: 'rows', cols: [{ k: 's', label: 'Situation', type: 'text' }, { k: 'u', label: 'Distress 0 to 100', type: 'num', max: 100 }], min: 5, add: 'Add a situation' },
        { k: 'safety', label: 'Safety behaviors to drop during exposure', type: 'area' }
      ] }
  };
  function wsGet(id) { return store.get('ws:' + id, null) || {}; }
  function wsSet(id, d) { store.set('ws:' + id, d); }
  VIEWS.worksheets = function () {
    return page(head('Worksheets', 'The book’s main tools as fillable practice forms. The book advises doing each one on yourself before you use it with a client.', ['#/practice', 'Practice']) +
      '<div class="stack">' + Object.keys(WS).map(function (id) { var w = WS[id], has = Object.keys(wsGet(id)).length; return '<a class="row" href="#/worksheet/' + id + '"><span class="row__ico">' + icon('sheet') + '</span><span><h3>' + esc(w.name) + '</h3><p>' + esc(w.what) + '</p><p class="row__meta">Book page ' + w.p + '</p></span>' + (has ? '<span class="badge badge--soft">Draft saved</span>' : '<span></span>') + '</a>'; }).join('') + '</div>' +
      '<div class="callout"><p class="callout__title">Practice only</p>Use your own everyday situations or the book’s examples. Do not enter patient names or details. Drafts stay on this device.</div>');
  };
  function wsField(f, d, id) {
    var v = d[f.k], h = '<div class="wsf">';
    if (f.type !== 'rows' && f.type !== 'checks') h += '<label class="lbl" for="ws-' + f.k + '">' + esc(f.label) + '</label>';
    else h += '<p class="lbl">' + esc(f.label) + '</p>';
    if (f.hint) h += '<p class="muted wsf__h">' + esc(f.hint) + '</p>';
    if (f.type === 'area') h += '<textarea class="field" id="ws-' + f.k + '" data-k="' + f.k + '" rows="3">' + esc(v || '') + '</textarea>';
    else if (f.type === 'text') h += '<input class="field" id="ws-' + f.k + '" data-k="' + f.k + '" type="text" value="' + esc(v || '') + '">';
    else if (f.type === 'num') h += '<input class="field field--num" id="ws-' + f.k + '" data-k="' + f.k + '" type="number" inputmode="numeric" min="0" max="' + f.max + '" value="' + esc(v === undefined ? '' : v) + '">';
    else if (f.type === 'checks') h += '<div class="filters">' + f.opts.map(function (o) { var on = (v || []).indexOf(o) > -1; return '<button type="button" class="filter" data-check="' + f.k + '" data-v="' + esc(o) + '" aria-pressed="' + on + '">' + esc(o) + '</button>'; }).join('') + '</div>';
    else if (f.type === 'rows') {
      var rows = (v || []).slice(); while (rows.length < f.min) rows.push([]);
      h += '<div class="wsr' + (f.stack ? ' wsr--stack' : '') + '" style="--cols:' + f.cols.length + '">' + rows.map(function (r, i) {
        return '<div class="wsr__r">' + f.cols.map(function (c, j) {
          var val = r[j] === undefined ? '' : r[j], lab = '<span class="wsr__l">' + esc(c.label) + '</span>', at = ' data-row="' + f.k + '" data-i="' + i + '" data-j="' + j + '" aria-label="' + esc(c.label + ', row ' + (i + 1)) + '"';
          if (c.type === 'num') return '<label class="wsr__c wsr__c--num">' + lab + '<input class="field" type="number" inputmode="numeric" min="0" max="' + c.max + '" value="' + esc(val) + '"' + at + '></label>';
          if (c.type === 'range') return '<label class="wsr__c wsr__c--range">' + lab + '<input type="range" min="0" max="100" step="5" value="' + esc(val === '' ? 50 : val) + '"' + at + '><span class="wsr__ends"><span>Worst</span><span>Best</span></span></label>';
          if (c.type === 'select') return '<label class="wsr__c">' + lab + '<select class="field"' + at + '><option value=""></option>' + c.opts.map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>';
          return '<label class="wsr__c wsr__c--text">' + lab + '<input class="field" type="text" value="' + esc(val) + '"' + at + '></label>';
        }).join('') + '</div>';
      }).join('') + '</div><p><button type="button" class="link-btn" data-addrow="' + f.k + '">+ ' + esc(f.add) + '</button></p>';
    }
    return h + '</div>';
  }
  function wsSummary(id, d) {
    var rows = (d.rows || []).filter(function (r) { return r && r[0]; }), h = '';
    if (id === 'pie') {
      var parts0 = rows.map(function (r) { return { n: r[0], v: Math.max(0, Number(r[1]) || 0) }; }).filter(function (x) { return x.v > 0; }), tot = parts0.reduce(function (a, x) { return a + x.v; }, 0);
      if (!parts0.length) return '<p class="muted">Give the factors a percentage to draw the pie.</p>';
      var a0 = -Math.PI / 2, cols = ['var(--accent)', 'var(--good)', 'var(--ink-3)', 'var(--focus)', 'var(--bad)', 'var(--ink)', 'var(--rule)'];
      var svg = parts0.length === 1 ? '<circle cx="60" cy="60" r="56" fill="' + cols[0] + '"/>' : parts0.map(function (x, i) {
        var a1 = a0 + 2 * Math.PI * x.v / tot, big = a1 - a0 > Math.PI ? 1 : 0, p = 'M60 60L' + (60 + 56 * Math.cos(a0)).toFixed(2) + ' ' + (60 + 56 * Math.sin(a0)).toFixed(2) + 'A56 56 0 ' + big + ' 1 ' + (60 + 56 * Math.cos(a1)).toFixed(2) + ' ' + (60 + 56 * Math.sin(a1)).toFixed(2) + 'Z';
        a0 = a1; return '<path d="' + p + '" fill="' + cols[i % cols.length] + '" stroke="var(--surface)" stroke-width="1.5"/>';
      }).join('');
      h = '<div class="pie"><svg viewBox="0 0 120 120" role="img" aria-label="Pie chart of the factors">' + svg + '</svg><ul class="pie__k">' + parts0.map(function (x, i) { return '<li><span class="pie__sw" style="background:' + cols[i % cols.length] + '"></span>' + esc(x.n) + ' <strong>' + x.v + '%</strong></li>'; }).join('') + '</ul></div>' +
        '<p class="' + (tot === 100 ? 'muted' : 'verdict is-wrong') + '">Total: ' + tot + '%' + (tot === 100 ? '' : '. Adjust the shares so they add up to 100.') + '</p>';
    } else if (id === 'activity') {
      var ms = rows.filter(function (r) { return r[1] && r[2] !== '' && r[2] !== undefined; }).map(function (r) { return { a: r[1], m: Number(r[2]) }; });
      if (ms.length < 2) return '<p class="muted">Fill in at least two hours to see a summary.</p>';
      var avg = ms.reduce(function (a, x) { return a + x.m; }, 0) / ms.length, srt = ms.slice().sort(function (a, b) { return b.m - a.m; });
      h = '<div class="card"><p class="card__k">Summary</p><p>Average mood ' + avg.toFixed(1) + ' of 10 over ' + plural(ms.length, 'hour') + '.</p><p>Highest: ' + esc(srt[0].a) + ' (' + srt[0].m + '). Lowest: ' + esc(srt[srt.length - 1].a) + ' (' + srt[srt.length - 1].m + ').</p></div>';
    } else if (id === 'hierarchy') {
      var it = (d.rows || []).filter(function (r) { return r && r[0] && r[1] !== '' && r[1] !== undefined; }).map(function (r) { return { s: r[0], u: Number(r[1]) }; }).sort(function (a, b) { return a.u - b.u; });
      if (it.length < 2) return '<p class="muted">Rate at least two situations to see the ladder.</p>';
      h = '<div class="card"><p class="card__k">Your ladder, least to most distressing</p><ol class="steps">' + it.map(function (x) { return '<li>' + esc(x.s) + ' <strong>(' + x.u + ')</strong></li>'; }).join('') + '</ol><p class="muted">Start low and move up as confidence grows. If a step is too high, shorten it or step back down.' + pg(120) + '</p></div>';
    } else if (id === 'thought') {
      var b = Number(d.intensity), a = Number(d.relax);
      if (d.intensity !== undefined && d.intensity !== '' && d.relax !== undefined && d.relax !== '') h = '<p class="' + (a < b ? 'verdict is-right' : 'muted') + '">Distress ' + b + ' → ' + a + (a < b ? '. The reframe lowered it.' : '.') + '</p>';
    }
    return h;
  }
  VIEWS.worksheet = function (id) {
    var w = WS[id]; if (!w) return missingView();
    return page(head(w.name, w.what, ['#/worksheets', 'Worksheets']) +
      '<p class="actions">' + (w.example ? '<button type="button" class="btn" id="ws-ex">Load the book’s example</button> ' : '') + '<button type="button" class="btn" id="ws-clear">Clear</button>' + (w.tool && toolById(w.tool) ? ' <a class="btn" href="#/tool/' + encodeURIComponent(w.tool) + '">How to run it</a>' : '') + '</p>' +
      (w.exName ? '<p class="muted">' + esc(w.exName) + '</p>' : '') + '<form id="ws-form" class="card" autocomplete="off"></form><div id="ws-sum" aria-live="polite"></div><p class="muted">Saved on this device as you type' + pg(w.p) + '</p>');
  };
  function wsRender(id) {
    var w = WS[id], f = $('#ws-form'); if (!w || !f) return;
    var d = wsGet(id); f.innerHTML = w.fields.map(function (x) { return wsField(x, d, id); }).join(''); $('#ws-sum').innerHTML = wsSummary(id, d);
  }
  AFTER.worksheet = function (id) {
    var w = WS[id], f = $('#ws-form'); if (!w || !f) return;
    wsRender(id); noteVisit('#/worksheet/' + id, 'Worksheet: ' + w.name, 'Practice');
    function fieldOf(k) { for (var i = 0; i < w.fields.length; i++) if (w.fields[i].k === k) return w.fields[i]; return null; }
    f.addEventListener('input', function (e) {
      var el = e.target, d = wsGet(id);
      if (el.hasAttribute('data-k')) d[el.getAttribute('data-k')] = el.value;
      else if (el.hasAttribute('data-row')) {
        var k = el.getAttribute('data-row'), fd = fieldOf(k), rows = (d[k] || []).slice(), i = Number(el.getAttribute('data-i')), j = Number(el.getAttribute('data-j'));
        while (rows.length < Math.max(fd.min, i + 1)) rows.push([]);
        rows[i] = (rows[i] || []).slice(); while (rows[i].length < fd.cols.length) rows[i].push(''); rows[i][j] = el.value; d[k] = rows;
      } else return;
      wsSet(id, d); $('#ws-sum').innerHTML = wsSummary(id, d);
    });
    f.addEventListener('submit', function (e) { e.preventDefault(); });
    f.addEventListener('click', function (e) {
      var c = e.target.closest('[data-check]'), ar0 = e.target.closest('[data-addrow]'), d = wsGet(id);
      if (c) { var k = c.getAttribute('data-check'), v = c.getAttribute('data-v'), list = (d[k] || []).slice(), at = list.indexOf(v); if (at > -1) list.splice(at, 1); else list.push(v); d[k] = list; wsSet(id, d); c.setAttribute('aria-pressed', String(at < 0)); }
      else if (ar0) { var k2 = ar0.getAttribute('data-addrow'), fd = fieldOf(k2), rows = (d[k2] || []).slice(); while (rows.length < fd.min) rows.push([]); rows.push([]); d[k2] = rows; wsSet(id, d); wsRender(id); var ins = $all('[data-row="' + k2 + '"][data-j="0"]', f); if (ins.length) ins[ins.length - 1].focus(); }
    });
    var ex = $('#ws-ex'); if (ex) ex.addEventListener('click', function () {
      if (Object.keys(wsGet(id)).length && !window.confirm('Replace what you have typed with the book’s example?')) return;
      wsSet(id, JSON.parse(JSON.stringify((EX.ws || {})[w.example] || {}))); wsRender(id);
    });
    $('#ws-clear').addEventListener('click', function () { if (!Object.keys(wsGet(id)).length || window.confirm('Clear this worksheet?')) { wsSet(id, {}); wsRender(id); } });
  };

  /* ---------- Socratic question bank ---------- */
  TITLES.socratic = 'Socratic questions';
  VIEWS.socratic = function (chf) {
    var list = EX.socratic || [], chs = CH.filter(function (c) { return list.some(function (s) { return s.ch === c.n; }); });
    var shown = chf ? list.filter(function (s) { return String(s.ch) === String(chf); }) : list, groups = [], by = {};
    shown.forEach(function (s) { var k = s.ch + '|' + s.purpose; if (!by[k]) { by[k] = { ch: s.ch, purpose: s.purpose, qs: [] }; groups.push(by[k]); } by[k].qs.push(s); });
    return page(head('Socratic questions', 'Questions the book suggests, grouped by what each one is for. Cover the questions and try to recall them from the purpose.', ['#/practice', 'Practice']) +
      '<div class="filters" role="group" aria-label="Chapter"><a class="filter" href="#/socratic" aria-pressed="' + (!chf) + '">All</a>' + chs.map(function (c) { return '<a class="filter" href="#/socratic/' + c.n + '" aria-pressed="' + (String(chf) === String(c.n)) + '">Ch. ' + c.n + '</a>'; }).join('') + '</div>' +
      '<p><label class="sr-only" for="sq">Filter questions</label><input class="field" id="sq" type="search" placeholder="Filter by word, e.g. evidence" autocomplete="off"></p>' +
      '<div class="stack" id="sq-list">' + groups.map(function (g) { return '<div class="card soc" data-k="' + esc((g.purpose + ' ' + g.qs.map(function (s) { return s.q; }).join(' ')).toLowerCase()) + '"><p class="card__k">' + esc(g.purpose) + ' · Ch. ' + g.ch + '</p><ul class="tight soc__q">' + g.qs.map(function (s) { return '<li>“' + esc(s.q) + '”' + pg(s.p) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>' +
      '<p class="actions"><a class="btn" href="#/tagalog">Key questions in Tagalog (draft)</a></p>');
  };
  AFTER.socratic = function () {
    $all('.filters a.filter').forEach(function (a) { a.setAttribute('role', 'button'); });
    var q = $('#sq'); if (q) q.addEventListener('input', function () { var v = q.value.trim().toLowerCase(); $all('.soc').forEach(function (el) { el.hidden = !!v && el.getAttribute('data-k').indexOf(v) < 0; }); });
  };

  /* ---------- Coping cards ---------- */
  TITLES.coping = 'Coping cards';
  VIEWS.coping = function () {
    var list = EX.copingCards || [];
    return page(head('Coping cards', 'The book’s ready-made coping cards, paraphrased, by chapter. A coping card is a short reminder the client reads when the old thought shows up.', ['#/practice', 'Practice']) +
      CH.map(function (c) {
        var cs = list.filter(function (x) { return x.ch === c.n; }); if (!cs.length) return '';
        return '<h2>' + c.n + '. ' + esc(c.title) + '</h2><div class="cc">' + cs.map(function (x) { return '<div class="cc__c"><p class="cc__t">' + esc(x.title) + pg(x.p) + '</p><ul class="tight">' + x.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
      }).join(''));
  };

  /* ---------- Compare models ---------- */
  TITLES.compare = 'Compare models';
  var CMP_PAIRS = [['panic', 'illness-anxiety'], ['gad', 'ocd'], ['social-anxiety', 'specific-phobia'], ['general-anxiety', 'anger'], ['relapse', 'self-harm'], ['general-anxiety', 'psychosis']];
  VIEWS.compare = function (a, b) {
    var A = byId(MODELS, a), B = byId(MODELS, b);
    function sel(id, cur) { return '<label class="sr-only" for="' + id + '">' + (id === 'cmp-a' ? 'First model' : 'Second model') + '</label><select class="field" id="' + id + '"><option value="">Choose a model</option>' + CH.map(function (c) { var ms = MODELS.filter(function (m) { return m.ch === c.n; }); return ms.length ? '<optgroup label="' + c.n + '. ' + esc(c.title) + '">' + ms.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === cur ? ' selected' : '') + '>' + esc(m.title) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select>'; }
    function col(m) { return '<div class="cmp__c"><h2><a href="#/model/' + esc(m.id) + '">' + esc(m.title) + '</a>' + pg(m.p) + '</h2><ol class="cmp__s">' + m.steps.map(function (s) { return '<li><strong>' + esc(s.label) + '</strong><span>' + esc(s.detail) + '</span></li>'; }).join('') + '</ol></div>'; }
    return page(head('Compare models', 'Put two cognitive models side by side to see where the chains differ.', ['#/models', 'Model maps']) +
      '<div class="cmp__pick">' + sel('cmp-a', a) + sel('cmp-b', b) + '</div>' +
      (A && B ? '<div class="cmp">' + col(A) + col(B) + '</div>' : '<p class="muted">Choose two models, or start with a common pair:</p>') +
      '<h2>Common pairs</h2><div class="chips">' + CMP_PAIRS.filter(function (p) { return byId(MODELS, p[0]) && byId(MODELS, p[1]); }).map(function (p) { return '<a class="chip" href="#/compare/' + p[0] + '/' + p[1] + '">' + esc(byId(MODELS, p[0]).title.replace(/^Cognitive model of /i, '').replace(/^General cognitive model of /i, '')) + ' vs ' + esc(byId(MODELS, p[1]).title.replace(/^Cognitive model (\(path\) )?of /i, '')) + '</a>'; }).join('') + '</div>');
  };
  AFTER.compare = function () {
    function go() { var a = $('#cmp-a').value, b = $('#cmp-b').value; if (a && b) location.hash = '#/compare/' + a + '/' + b; }
    ['#cmp-a', '#cmp-b'].forEach(function (s) { var el = $(s); if (el) el.addEventListener('change', go); });
  };

  /* ---------- Safety plan walkthrough ---------- */
  TITLES['safety-plan'] = 'Safety plan walkthrough';
  VIEWS['safety-plan'] = function (mode) {
    var S = EX.safetyPlan || { steps: [] };
    if (mode === 'test') { mt = { m: { id: 'safety-plan', steps: S.steps.map(function (s) { return { label: s.name }; }) }, i: 0, wrong: 0, msg: '', links: '<a class="btn btn--solid" href="#/safety-plan">Back to the walkthrough</a>' }; return page(head('Safety plan: put the steps in order', 'Choose each step in the order the plan escalates.', ['#/safety-plan', 'Safety plan']) + '<div id="mt-root"></div>'); }
    return page(head('Safety plan walkthrough', 'The Safety Planning Intervention as the book teaches it in Chapter 9, for clinician learning.', ['#/practice', 'Practice']) +
      '<div class="callout"><p class="callout__title">About the plan' + pg(S.p) + '</p>' + esc(S.about || '') + '</div>' +
      '<div class="model">' + S.steps.map(function (s) { return '<div class="model__n"><p class="model__l"><span class="model__k">' + s.n + '</span>' + esc(s.name) + '</p><p class="model__d">' + esc(s.detail) + '</p></div>'; }).join('<div class="model__a" aria-hidden="true">↓</div>') + '</div>' +
      '<p class="actions"><a class="btn btn--solid" href="#/safety-plan/test">Put the steps in order</a> <a class="btn" href="#/chapter/9">Chapter 9 notes</a></p>' +
      '<div class="callout callout--caution"><p class="callout__title">Study aid only</p>This screen teaches the structure of the intervention. It is not a form for a patient’s plan. Follow your hospital’s protocol and your supervisor in clinical care.</div>');
  };
  AFTER['safety-plan'] = function (mode) { if (mode === 'test') mtRender(); noteVisit('#/safety-plan', 'Safety plan walkthrough', 'Reference'); };

  /* ---------- Case write-up coach ---------- */
  TITLES.writeup = 'Case write-up coach';
  function wuWords(s) { s = String(s || '').trim(); return s ? s.split(/\s+/).length : 0; }
  VIEWS.writeup = function () {
    var W = EX.writeup || [], d = store.get('writeup', null) || {};
    return page(head('Case write-up coach', 'The Chapter 4 case write-up format, section by section, with a word count against the book’s suggested length.', ['#/practice', 'Practice']) +
      '<div class="callout callout--caution"><p class="callout__title">De-identify</p>The book’s format calls for a fictitious name. Do not type a patient’s real name, record number, address or other identifying details here.</div>' +
      '<p class="actions"><a class="btn" href="#/model/write-up-flow">Order of building a write-up</a> <a class="btn" href="#/concept/' + esc(((DR.concepts || []).filter(function (c) { return c.p >= 53 && c.p <= 68; })[0] || {}).id || '') + '">The book’s example case</a></p>' +
      W.map(function (s, i) {
        var m = /(\d{3,4})\s*words/.exec(s.section), target = m ? Number(m[1]) : 0, n = wuWords(d[i]);
        return '<section class="wu"><h2>' + esc(s.section) + pg(s.p) + '</h2><details class="wu__d"><summary>What belongs here</summary><ul class="tight">' + s.include.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>' +
          '<label class="sr-only" for="wu-' + i + '">' + esc(s.section) + '</label><textarea class="field" id="wu-' + i + '" data-wu="' + i + '" data-target="' + target + '" rows="7" placeholder="Draft this section">' + esc(d[i] || '') + '</textarea><p class="muted wu__n" id="wu-n-' + i + '">' + n + (target ? ' of about ' + target : '') + ' words</p></section>';
      }).join('') +
      '<p class="actions"><button type="button" class="btn btn--solid" id="wu-copy">Copy the whole write-up</button> <button type="button" class="btn" id="wu-clear">Clear</button> <span class="muted" id="wu-msg" role="status"></span></p>' +
      '<h2>Quality points from the book</h2><div class="card"><ul class="tight">' + (EX.writeupTips || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>');
  };
  AFTER.writeup = function () {
    var W = EX.writeup || [];
    $all('[data-wu]').forEach(function (ta) {
      ta.addEventListener('input', function () {
        var d = store.get('writeup', null) || {}, i = ta.getAttribute('data-wu'), target = Number(ta.getAttribute('data-target')), n = wuWords(ta.value);
        d[i] = ta.value; store.set('writeup', d);
        var el = $('#wu-n-' + i); el.textContent = n + (target ? ' of about ' + target : '') + ' words' + (target && n > target * 1.15 ? '. Over the suggested length; tighten it.' : '');
      });
    });
    $('#wu-copy').addEventListener('click', function () {
      var d = store.get('writeup', null) || {}, txt = W.map(function (s, i) { return s.section + '\n\n' + (d[i] || '') + '\n'; }).join('\n'), msg = $('#wu-msg');
      function done(ok) { msg.textContent = ok ? 'Copied.' : 'Copy did not work in this browser. Select the text in each box instead.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); else done(false);
    });
    $('#wu-clear').addEventListener('click', function () { if (window.confirm('Clear the whole write-up draft?')) { store.set('writeup', {}); route(); } });
    noteVisit('#/writeup', 'Case write-up coach', 'Practice');
  };

  /* ---------- Tagalog question set (original wording, draft) ---------- */
  TITLES.tagalog = 'Sa Tagalog';
  VIEWS.tagalog = function () {
    var list = EX.tagalog || [], groups = [], by = {};
    list.forEach(function (x) { if (!by[x.g]) { by[x.g] = []; groups.push(x.g); } by[x.g].push(x); });
    return page(head('Sa Tagalog', 'Key CBT questions in conversational Filipino, for sessions with Tagalog-speaking patients.', ['#/socratic', 'Socratic questions']) +
      '<div class="callout callout--caution"><p class="callout__title">Draft for review</p>The English questions come from the book. The Tagalog wording is original to this app, is not from the book, and is waiting for Dr. Navarro’s review. Adjust to the patient’s own words and level of formality.</div>' +
      groups.map(function (g) { return '<h2>' + esc(g) + '</h2><div class="stack">' + by[g].map(function (x) { return '<div class="card tl2"><p class="tl2__tl" lang="fil">' + esc(x.tl) + '</p><p class="tl2__en">' + esc(x.en) + '</p><p class="muted tl2__u">' + esc(x.use) + '</p></div>'; }).join('') + '</div>'; }).join('') +
      '<p class="actions"><a class="btn" href="https://isaymotion.github.io/Tagalog/" target="_blank" rel="noopener">Open Usap Tayo<span class="sr-only"> (opens in a new tab)</span></a></p>');
  };
