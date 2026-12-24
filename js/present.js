/* Present mode: a chapter's study guide as full-screen slides (#/c/chNN/present[/slide]).
   ONE ENGINE FOR DSM-5-TR, KAPLAN AND STAHL: keep this file the same in every app. What differs per app (which blocks each
   length shows, and the disclaimers) is `present` in the app's own _app object (js/app.js).
   Nothing is written twice: slides are built from data/chNN (guide, high yield, cards, and traps or section checks where the
   app has them), so a correction in the study guide appears here too.
   Lengths: "Short" (the essentials), "Standard" (adds comparisons, tables and cases) and "Full" (every box and table).
   One section alone: #/c/chNN/present/only-<section id>. Presenter window: the talk stays in this window (projector) and a second
   window on the laptop shows the notes, the next slide and the clock. PowerPoint export: js/present-pptx.js (loaded when used).
   Styles: css/present.css, also shared; the accent colours come from --pm-a and --pm-b in css/app.css.
   Guide paragraphs are too long for a slide, so they become the presenter's notes (N). Changes no study progress. */
(function () {
  'use strict';
  var SP = window.KS && window.KS._app ? window.KS : window.SP, A = SP && SP._app;
  if (!A) return;
  var store = A.store, esc = A.esc, plain = A.plain, plural = A.plural, main = A.main;
  var LETTERS = A.LETTERS || 'ABCDE', LIMIT = 620;   // characters of text on one slide before it is split
  /* Which guide blocks each length shows. Full shows every block. */
  var C = A.present || {}, SHOW = {
    short: C.short || ['criteria', 'ladder', 'timeline', 'callout:key'],
    key: C.standard || ['criteria', 'ladder', 'timeline', 'flow', 'compare', 'case', 'callout:key', 'callout:exam', 'callout:caution', 'callout:mnemonic']
  };
  var FOOT = C.foot || 'Study aid in the app’s own words. Confirm exact criteria and codes in the manual.';
  var END = C.end || 'An independent study aid. Not affiliated with or endorsed by the American Psychiatric Association.';
  /* Added for CBT and CBT2 (Dec 2026), harmless in the other apps: a block may name its own lengths in `only`; a chapter may have
     its own `label` (Bonus 1) and `book`; the app may say where Exit goes (A.guideHash); full screen is left alone while the app's
     own full screen view (html.focus-mode) is on. */
  function shows(mode, b) { return b.only ? b.only.indexOf(mode) >= 0 : mode === 'full' || SHOW[mode].indexOf(b.type === 'callout' ? 'callout:' + b.kind : b.type) >= 0; }
  function noLinks(html) { return html.replace(/<a\b[^>]*>/g, '<span>').replace(/<\/a>/g, '</span>'); }   // a stray tap must not leave the talk
  function fmt(s) { return noLinks(A.fmt(s)); }
  function len(x) { return x == null ? 0 : typeof x === 'string' ? plain(x).length : Array.isArray(x) ? x.reduce(function (n, y) { return n + len(y); }, 0) : typeof x === 'object' ? Object.keys(x).reduce(function (n, k) { return n + (k === 'color' || k === 'dx' ? 0 : len(x[k])); }, 0) : 2; }
  /* Split a list so that no slide holds more than LIMIT characters or `max` items; never leaves one short item alone. */
  function chunks(list, max, limit) {
    var out = [], cur = [], n = 0;
    list.forEach(function (x) { var l = len(x) + 12; if (cur.length && (cur.length >= max || n + l > limit)) { out.push(cur); cur = []; n = 0; } cur.push(x); n += l; });
    if (cur.length) { if (out.length && cur.length === 1 && out[out.length - 1].length < max + 1 && len(cur) < 130) out[out.length - 1].push(cur[0]); else out.push(cur); }
    var z = out.length - 1; if (z > 0 && out[z].length === 1 && out[z - 1].length > 2 && len(out[z][0]) < limit / 2) out[z].unshift(out[z - 1].pop());   // no single row left on its own
    return out;
  }
  function sentences(t) { return (String(t).match(/[^.?!]+(?:[.?!](?!\s+[A-Z“*(])[^.?!]*)*[.?!]*[”")*]*\s*/g) || [String(t)]).reduce(function (a, x) { var p = a[a.length - 1]; if (p && (/(^|[\s(“])(Mrs?|Ms|Dr|Drs|St|vs|No|Fig|approx|[A-Z]|[a-z]\.[a-z]|U\.S)\.\s*$/.test(p) || (p.match(/\*\*/g) || []).length % 2)) a[a.length - 1] = p + x; else a.push(x); return a; }, []).map(function (x) { return x.trim(); }).filter(Boolean); }   // not after “Mr.” or inside bold
  function copy(b, over) { var o = {}; Object.keys(b).forEach(function (k) { o[k] = b[k]; }); Object.keys(over).forEach(function (k) { o[k] = over[k]; }); return o; }

  /* ---------- slides ---------- */
  function onlyIndex(ch, only) { var n = 0, hit = null; ch.guide.parts.forEach(function (p) { p.sections.forEach(function (x) { n++; if (x.id === only) hit = { n: n, sec: x, part: p }; }); }); return hit; }
  function slidesFor(ch, mode, skip, only) {
    if (only) {   // the same builder, on a chapter cut down to one section
      var hit = onlyIndex(ch, only), lk = ch.learning && ch.learning.checks ? {} : null; if (!hit) return [];
      if (lk) lk[only] = ch.learning.checks[only];
      ch = copy(ch, { only: only, guide: { parts: [{ title: hit.part.title, sections: [hit.sec] }] }, highYield: [], traps: [], cases: [], learning: lk ? { checks: lk } : null });
      skip = [];
    }
    var full = mode === 'full', short = mode === 'short', out = [], g = ch.guide, uid = 0; skip = skip || [];
    function block(b) { return noLinks(A.blockHTML(b, 'pm-' + (uid++))); }
    function push(sec, o) { o.part = sec.part; o.sec = sec.id; o.h = o.h || sec.title; if (!o.tag && C.sub) { var ov = sec.over || (o.h !== sec.title ? sec.title : ''); if (ov && plain(ov) !== plain(o.h)) o.tag = ov; } o.pages = sec.pages; o.notes = sec.notes; out.push(o); }
    out.push({ kind: 'start', h: 'Start' });
    if (g.objectives) {
      var ob = chunks(g.objectives, 5, 900);
      (full ? ob : ob.slice(0, 1)).forEach(function (part) { out.push({ part: 'Overview', h: 'By the end, you should be able to', html: '<ul>' + part.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>', notes: [g.intro] }); });
    }
    g.parts.forEach(function (pt, pi) {
      if (skip.indexOf(pi) >= 0) return;
      var first = out.length, led = false;
      if (!short && !ch.only) out.push({ kind: 'part', part: pt.title, h: pt.title, html: '<ol>' + pt.sections.map(function (s) { return '<li>' + esc(s.title) + '</li>'; }).join('') + '</ol>', dense: pt.sections.length > 6 });
      pt.sections.forEach(function (s) {
        var before = out.length, side = [], paras = s.blocks.filter(function (b) { return b.type === 'p'; }).map(function (b) { return b.text; });
        var sec = { part: pt.title, id: s.id, title: s.title, pages: s.pages, notes: paras };
        /* Long sections have sub-headings: a slide takes its sub-heading as title, and only that part's paragraphs as notes. */
        var ups = C.sub ? s.blocks.filter(function (b) { return b.type === 'update'; }) : [], base = sec;
        function under(i) {
          var a = i, z = i, t = '';
          while (a > 0 && s.blocks[a - 1].type !== 'h') a--;
          while (z < s.blocks.length && (z === i || s.blocks[z].type !== 'h')) z++;
          if (a > 0) t = plain(s.blocks[a - 1].text);
          var n = s.blocks.slice(a, z).filter(function (b) { return b.type === 'p'; }).map(function (b) { return b.text; });
          return { part: base.part, id: base.id, title: t || s.title, pages: s.pages, notes: n.length ? n : paras, over: t ? s.title : '' };
        }
        function flush() { var keep = sec; sec = base; chunks(side, 2, 700).forEach(function (two) { push(sec, { html: two.map(block).join('') }); }); side = []; sec = keep; }
        s.blocks.forEach(function (b, bi) {
          var t = b.type;
          var lead = short && C.leadTable && t === 'table' && !led; if (lead) led = true;   // Short keeps the first table of each part
          if (t === 'p' || t === 'h' || !(lead || shows(mode, b))) return;
          if (C.sub) sec = under(bi);
          if (t === 'criteria') {
            /* An item with a long sub-list is split inside the list, repeating its lead line. */
            var items = [];
            b.items.forEach(function (it) {
              if (typeof it === 'string' || !it[2] || len(it) <= LIMIT) { items.push(it); return; }
              var from = 0;
              chunks(it[2], 8, 480).forEach(function (sub, k, all) { items.push([it[0], it[1] + (k ? ' *(continued)*' : ''), sub, k === all.length - 1 ? it[3] : null, from]); from += sub.length; });
            });
            chunks(items, 6, LIMIT).forEach(function (part, k, all) {
              var html = block(copy(b, { title: '', items: part, specifiers: null, note: !short && k === all.length - 1 && !(b.specifiers || []).length ? b.note : '' })), subs = part.filter(function (x) { return typeof x !== 'string' && x[2] && x[2].length; }), z = 0;
              html = html.replace(/<ol class="crit__sub">/g, function () { var at0 = (subs[z++] || [])[4] || 0; return '<ol class="crit__sub"' + (at0 ? ' start="' + (at0 + 1) + '"' : '') + '>'; });   // symptom numbers carry on from the slide before
              push(sec, { h: b.title || sec.title, html: html, code: b.code });
            });
            if (!short && (b.specifiers || []).length) chunks(b.specifiers, 6, LIMIT).forEach(function (part) { push(sec, { h: (b.title || s.title).replace(/ in brief$/, '') + ': specifiers', html: block({ type: 'defs', items: part }) + (full && b.note ? '<p class="pm-note">' + fmt(b.note) + '</p>' : '') }); });
          } else if (t === 'ladder' || t === 'timeline') chunks(b.rows, 5, C.sub ? 560 : 1e6).forEach(function (part) { push(sec, { h: b.title || sec.title, html: block(copy(b, { title: '', rows: part })) }); });
          else if (t === 'chronology') chunks(b.events, 7, 520).forEach(function (part, k, all) { push(sec, { h: b.title || sec.title, html: block(copy(b, { title: '', events: part, note: k === all.length - 1 ? b.note : '' })) }); });
          else if (t === 'diagram' || t === 'heatmap') push(sec, { h: b.title || b.label || sec.title, live: t === 'diagram' ? 1 : 0, html: block(b.title ? copy(b, { title: '' }) : b) });
          else if (t === 'flow') { var at = 0; chunks(b.steps, 6, 640).forEach(function (part, k, all) { push(sec, { h: b.title || sec.title, html: block(copy(b, { title: '', steps: part, vertical: b.vertical && window.innerWidth < 720, labels: part.map(function (x, j) { return b.labels ? b.labels[at + j] : String(at + j + 1); }), note: k === all.length - 1 ? b.note : '' })) }); at += part.length; }); }
          else if (t === 'compare') chunks(b.items, 3, 1100).forEach(function (part) { push(sec, { h: b.title || sec.title, html: block(copy(b, { title: '', items: part })) }); });
          else if (t === 'case') chunks(len(b.text) > 760 ? sentences(b.text) : [b.text], 99, 680).forEach(function (bit, k, all) { bit = bit.join(' '); push(sec, { tag: 'Case', h: String(b.title || 'Case').replace(/^(Chapter case|Clinical vignette):\s*/i, '').replace(/^[a-z]/, function (c) { return c.toUpperCase(); }), html: '<p class="pm-case">' + fmt(bit) + '</p>', ans: b.point && k === all.length - 1 ? '<p class="pm-ans__k">Teaching point</p><p>' + fmt(b.point) + '</p>' : '' }); });
          else if (t === 'callout') side.push(b);
          else if (t === 'update') { push(sec, { h: b.title || sec.title, html: block(copy(b, { title: '' })) }); }
          else if (t === 'table') {
            var wide = b.head ? b.head.length : 2, group = null;
            chunks(b.rows, wide > 3 ? 5 : 7, wide > 3 ? 760 : 700).forEach(function (part, k, all) {
              var rows = part.slice(), lead = group;
              part.forEach(function (x) { if (typeof x === 'string') group = x; });
              if (lead && typeof rows[0] !== 'string') rows.unshift(lead);   // repeat the group heading on the next slide
              push(sec, { h: b.caption || sec.title, html: block(copy(b, { caption: '', rows: rows, note: k === all.length - 1 ? b.note : '' })) });
            });
          }
          else if (t === 'list' || t === 'defs' || t === 'steps') {
            var from1 = 0;
            chunks(b.items, 6, LIMIT).forEach(function (part) {
              var html = block(copy(b, { title: '', items: part, cols: false }));
              if (from1 && (t === 'steps' || b.ordered)) html = html.replace(/<ol( class="steps")?>/, '<ol$1 start="' + (from1 + 1) + '" style="counter-reset:s ' + from1 + '">');
              push(sec, { h: b.title || sec.title, html: html }); from1 += part.length;
            });
          }
        });
        sec = base;
        /* A section with only paragraphs: Standard shows the first sentence of each of the first four, Full shows them all. */
        if (C.sub && mode === 'key' && out.length === before && !side.length && paras.length) push(sec, { html: '<ul>' + chunks(paras.length < 3 ? paras.reduce(function (a, p) { return a.concat(sentences(p).slice(0, 2)); }, []) : paras.slice(0, 4).map(function (p) { return sentences(p)[0]; }), 4, LIMIT)[0].map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>' });
        if (out.length === before && !side.length && paras.length && full) chunks(paras.reduce(function (a, p) { return a.concat(sentences(p)); }, []), 5, LIMIT).forEach(function (part) { push(sec, { html: '<ul>' + part.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>' }); });
        flush();
        /* A later update that this length leaves out is still named on the section's last slide, with its text in the notes. */
        if (ups.length && !shows(mode, ups[0]) && out.length > before) {
          var lastS = out[out.length - 1];
          lastS.html += '<p class="pm-upd"><b>Since the book:</b> ' + ups.map(function (u) { return fmt(u.title || 'see notes') + (u.year ? ' (' + esc(u.year) + ')' : ''); }).join('; ') + '</p>';
          lastS.notes = ups.map(function (u) { return '**Since the book' + (u.year ? ', ' + u.year : '') + ':** ' + u.text + (u.source ? ' (Source: ' + u.source + ')' : ''); }).concat(lastS.notes || []);
        }
      });
      if (!short && !ch.only && out.length === first + 1) out.pop();   // a part with nothing to show at this length
    });
    var hy = ch.highYield || [], take = full ? hy : hy.filter(function (t, i) { return i % Math.max(1, Math.ceil(hy.length / (short ? 3 : 4))) === 0; }).slice(0, short ? 3 : 4);
    if (take.length) out.push({ kind: 'part', part: 'Check the room', h: 'Check the room', html: '<p>Say each answer before it is shown.</p>' });
    take.forEach(function (t) { chunks(t.items, 4, 560).slice(0, full ? 99 : 1).forEach(function (part) { out.push({ part: 'Check the room', tag: 'High yield', h: t.topic, blanks: 1, html: '<ul>' + part.map(function (x) { return '<li>' + fmt(x) + '</li>'; }).join('') + '</ul>' }); }); });
    (ch.traps || []).slice(0, full ? 8 : short ? 2 : 3).forEach(function (t) { out.push({ part: 'Check the room', tag: 'True or false?', h: t.tag || 'Exam trap', html: '<p class="pm-case">' + fmt(t.trap) + '</p>', ans: '<p class="pm-ans__k">False. The rule:</p><p>' + fmt(t.truth) + '</p>' }); });
    /* Kaplan's section checks: a question for the room, spread across the chapter. */
    var asks = []; if (ch.learning && ch.learning.checks) g.parts.forEach(function (pt, pi) { if (skip.indexOf(pi) < 0) pt.sections.forEach(function (s) { (ch.learning.checks[s.id] || []).slice(0, ch.only ? 9 : 1).forEach(function (q) { asks.push({ q: q.q, a: q.a, h: q.h || s.title }); }); }); });
    var na = full ? 10 : short ? 2 : 4;
    asks.filter(function (q, k) { return k % Math.max(1, Math.ceil(asks.length / na)) === 0; }).slice(0, na).forEach(function (q) { out.push({ part: 'Check the room', tag: 'Ask the room', h: q.h, html: '<p class="pm-case">' + fmt(q.q) + '</p>', ans: '<p class="pm-ans__k">Answer</p><p>' + fmt(q.a) + '</p>' }); });
    (ch.cases || []).slice().sort(function (a, b) { return len(a.q) - len(b.q); }).filter(function (c) { return len(c.q) > 110 && len(c.q) + len(c.choices) < 620; }).slice(0, full ? 5 : short ? 2 : 3).forEach(function (c) {
      out.push({ part: 'Check the room', tag: 'Board question', h: c.tag || 'Question', html: '<p class="pm-case">' + fmt(c.q) + '</p><ol class="pm-choices">' + c.choices.map(function (x, i) { return '<li' + (i === c.answer ? ' data-right' : '') + '><b>' + LETTERS[i] + '</b><span>' + fmt(x) + '</span></li>'; }).join('') + '</ol>', ans: '<p class="pm-ans__k">Answer: ' + LETTERS[c.answer] + '</p><p>' + fmt(c.why || '') + '</p>' });
    });
    out.push({ kind: 'end', part: 'End', h: 'Questions?' });
    /* Same heading on consecutive slides: number them. */
    for (var i = 0; i < out.length; i++) { var j = i; while (j + 1 < out.length && out[j + 1].h === out[i].h && out[j + 1].part === out[i].part && !out[i].kind) j++; if (j > i) { for (var k = i; k <= j; k++) out[k].of = (k - i + 1) + ' of ' + (j - i + 1); i = j; } }
    return out;
  }
  function minutes(n) { return Math.max(5, Math.round(n * 0.75 / 5) * 5); }   // about 45 seconds a slide

  /* ---------- the deck ---------- */
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function focusView() { return document.documentElement.classList.contains('focus-mode'); }
  function toggleFs() {
    if (focusView()) return;   // that view owns the browser's full screen: leaving it here would throw the reader out
    var d = document.documentElement, f = isFs() ? (document.exitFullscreen || document.webkitExitFullscreen) : (d.requestFullscreen || d.webkitRequestFullscreen);
    try { var r = f && f.call(isFs() ? document : d); if (r && r.catch) r.catch(function () {}); } catch (e) { /* not available, e.g. iPhone */ }
  }
  var canFs = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);

  var finePtr = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches), canPw = finePtr && typeof window.open === 'function';
  var LENS = [['short', 'Short'], ['key', 'Standard'], ['full', 'Full']];
  SP.chapterRoutes = SP.chapterRoutes || {};
  SP.chapterRoutes.present = function (ch, at) {
    var m0 = /^only-(.+?)(?:~(\d+))?$/.exec(at || ''), one = m0 && onlyIndex(ch, m0[1]), only = one ? m0[1] : '';
    if (m0) at = m0[2];
    var key = 'present:' + ch.id + ':' + only;
    if (A.view.key === key) return;
    var chN = ch.label || 'Chapter ' + ch.number, chS = ch.label || 'Ch ' + ch.number, book = ch.book || A.BOOK;
    var decks = {}, prefs = store.get('presentPrefs', { len: 'short' }), nParts = ch.guide.parts.length;
    prefs.skip = prefs.skip || {};
    var skip = (prefs.skip[ch.id] || []).filter(function (k) { return k >= 0 && k < nParts; }); if (skip.length >= nParts) skip = [];
    function build() { LENS.forEach(function (m) { decks[m[0]] = slidesFor(ch, m[0], skip, only); }); }
    function save() { store.set('presentPrefs', prefs); }
    build();
    var mode = only ? (decks[prefs.secLen] ? prefs.secLen : 'full') : decks[prefs.len] ? prefs.len : 'short';
    if (only && decks[mode].length < 3) mode = 'full';
    var slides = decks[mode], i = Math.max(0, Math.min(slides.length - 1, (parseInt(at, 10) || 1) - 1));
    var shown = 0, notes = false, list = false, began = 0, clock = null, touch = null, black = false, big = 1, pw = null, busy = '';
    A.setView(key, '<div class="pm" id="pm" tabindex="-1" role="region" aria-label="Present mode"></div>');
    document.title = chS + ' Present mode — ' + A.APP;
    document.body.classList.add('is-teaching');
    var box = main.querySelector('#pm');

    function hidden(s) { return s.ans ? 1 : s.blanks ? box.querySelectorAll('.pm__body li strong').length : 0; }
    function body(s) {
      if (s.kind === 'start') return '<div class="pm-title"><p class="pm-tag">' + esc(book) + (ch.pages ? ' · pp. ' + esc(one && one.sec.pages || ch.pages) : '') + '</p><p class="pm-title__n">' + esc(chN) + (one ? ' · ' + esc(ch.short || ch.title) : '') + '</p><h1>' + esc(one ? one.sec.title : ch.title) + '</h1>' +
        '<div class="pm-len" role="group" aria-label="Length">' + LENS.map(function (m) { if (decks[m[0]].length < 3) return ''; return '<button type="button" data-len="' + m[0] + '" aria-pressed="' + (m[0] === mode) + '"><b>' + m[1] + '</b><span>' + decks[m[0]].length + ' slides · about ' + minutes(decks[m[0]].length) + ' min</span></button>'; }).join('') + '</div>' +
        (only || nParts < 2 ? '' : '<div class="pm-parts" role="group" aria-label="Parts to include"><p>Parts to include</p>' + ch.guide.parts.map(function (p, k) { return '<button type="button" data-part="' + k + '" aria-pressed="' + (skip.indexOf(k) < 0) + '">' + esc(p.title) + '</button>'; }).join('') + '</div>') +
        '<div class="pm-opts"><label>Time limit <select data-limit>' + [0, 5, 7, 10, 15, 20, 30, 45, 60].map(function (n) { return '<option value="' + n + '"' + (n === (prefs.limit || 0) ? ' selected' : '') + '>' + (n ? n + ' min' : 'None') + '</option>'; }).join('') + '</select></label>' +
          (canPw ? '<button type="button" class="btn" data-pm="pw">Presenter window</button>' : '') + '<button type="button" class="btn" data-pm="pptx"' + (busy ? ' disabled' : '') + '>Save as PowerPoint</button></div>' +
        '<p class="pm-msg" role="status">' + busy + '</p>' +
        (finePtr ? '<p class="pm-keys"><kbd>Space</kbd> next <kbd>←</kbd> <kbd>→</kbd> move <kbd>S</kbd> slides <kbd>N</kbd> notes <kbd>P</kbd> presenter window <kbd>F</kbd> full screen <kbd>B</kbd> black screen <kbd>+</kbd> <kbd>−</kbd> text size</p>' : '') +
        '<p class="pm-title__f">' + (ch.section === 3 ? 'Section III: proposals and measures for further study, not official diagnoses. ' : '') + esc(FOOT) + '</p></div>';
      if (s.kind === 'end') return '<div class="pm-title"><h1>Questions?</h1><p class="pm-title__n">' + esc(chN) + ' · ' + esc(one ? one.sec.title : ch.short || ch.title) + '</p><p class="pm-title__f">' + esc(A.ATTRIBUTION || '') + '<br>' + esc(END) + '</p></div>';
      return (s.kind === 'part' ? '<p class="pm-tag">' + (s.part === 'Check the room' ? 'Practice' : 'Next') + '</p>' : s.tag ? '<p class="pm-tag">' + esc(s.tag) + '</p>' : '') +
        '<h2>' + fmt(s.h) + (s.code ? ' <span class="dx-code">' + esc(s.code) + '</span>' : '') + (s.of ? ' <small>' + s.of + '</small>' : '') + '</h2>' + s.html + (s.ans ? '<div class="pm-ans" hidden>' + s.ans + '</div>' : '');
    }
    function paint(keep) {
      var s = slides[i];
      box.innerHTML = '<div class="pm__stage"><div class="pm__body' + (s.kind ? ' pm__body--' + s.kind : '') + (s.blanks ? ' pm__body--blanks' : '') + '">' + body(s) + '</div></div>' +
        (notes ? '<aside class="pm__notes" aria-label="Presenter notes"><b>Notes</b>' + ((s.notes || []).length ? s.notes.map(function (n) { return '<p>' + fmt(n) + '</p>'; }).join('') : '<p>No notes for this slide.</p>') + '</aside>' : '') +
        '<div class="pm__prog"><span style="width:' + ((i + 1) / slides.length * 100) + '%"></span></div>' +
        '<div class="pm__bar"><span class="pm__l"><button type="button" class="btn" data-pm="exit">Exit</button><button type="button" class="btn" data-pm="list" aria-expanded="' + list + '">Slides</button></span>' +
          '<span class="pm__c"><button type="button" class="btn" data-pm="prev" aria-label="Previous slide"' + (i ? '' : ' disabled') + '>‹</button><span class="pm__n" aria-live="polite">' + (i + 1) + ' / ' + slides.length + '</span><button type="button" class="btn btn--solid" data-pm="next" aria-label="Next">›</button></span>' +
          '<span class="pm__r"><span class="pm__clock" title="Time since you left the first slide"></span><button type="button" class="btn" data-pm="notes" aria-pressed="' + notes + '">Notes</button>' + (canPw ? '<button type="button" class="btn pm__fs" data-pm="pw" aria-pressed="' + !!pw + '">Presenter</button>' : '') + (canFs && !focusView() ? '<button type="button" class="btn pm__fs" data-pm="full">' + (isFs() ? 'Exit full screen' : 'Full screen') + '</button>' : '') + '</span></div>' +
        (list ? listHTML() : '') + (black ? '<div class="pm-black" data-pm="black" role="button" tabindex="0" aria-label="Screen is black. Press B to return."></div>' : '');
      if (!keep) shown = 0;
      reveal(shown); fit(); tick();
      try { history.replaceState(history.state, '', '#/c/' + ch.id + '/present/' + (only ? 'only-' + only + '~' : '') + (i + 1)); } catch (e) { /* ignore */ }
      if (list) { var on = box.querySelector('.pm-list [aria-current]'); if (on) on.scrollIntoView({ block: 'center' }); }
    }
    function listHTML() {
      var last = null;
      return '<div class="pm-list" role="dialog" aria-label="All slides"><div class="pm-list__in"><div class="pm-list__h"><h2>Slides</h2><button type="button" class="btn" data-pm="list">Close</button></div>' + slides.map(function (s, k) {
        var head = s.part && s.part !== last ? '<h3>' + esc(s.part) + '</h3>' : ''; last = s.part || last;
        return s.kind === 'part' ? head : head + '<button type="button" data-to="' + k + '"' + (k === i ? ' aria-current="true"' : '') + '><i>' + (k + 1) + '</i><span>' + esc(plain(s.h)) + (s.of ? ' <small>' + s.of + '</small>' : '') + '</span></button>';
      }).join('') + '</div></div>';
    }
    function reveal(n) {
      var s = slides[i], a = box.querySelector('.pm-ans'); shown = n;
      if (a) { a.hidden = !n; box.querySelectorAll('[data-right]').forEach(function (x) { x.classList.toggle('is-right', !!n); }); }
      if (s.blanks) box.querySelectorAll('.pm__body li strong').forEach(function (x, k) { x.classList.toggle('is-open', k < n); });
      drawPw();
    }
    /* Largest size that fits the screen (CSS zoom); long slides stop shrinking at a readable size and scroll instead. */
    function wideTable(b) { return [].some.call(b.querySelectorAll('.table-wrap'), function (t) { return t.scrollWidth > t.clientWidth + 1; }); }   // columns must not be cut off at the side
    function fit() {
      var st = box.querySelector('.pm__stage'), b = box.querySelector('.pm__body'), small = window.innerWidth < 720;
      var z = small ? 1.1 : Math.min(2.2, window.innerWidth / 760), low = small ? 0.92 : Math.min(1, window.innerWidth / 1280) - (shown && slides[i].ans ? 0.12 : 0);
      for (; ; z -= 0.06) { b.style.zoom = z; if (z <= low - (!small && wideTable(b) ? 0.25 : 0) || (st.scrollHeight <= st.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 1 && !wideTable(b))) break; }
      if (big !== 1) b.style.zoom = z * big;   // the presenter's own choice (+ and -); a slide that no longer fits scrolls
      st.classList.toggle('is-long', st.scrollHeight > st.clientHeight + 1); st.scrollTop = 0;
    }
    function size(d) { big = d ? Math.max(0.7, Math.min(1.8, Math.round((big + d) * 10) / 10)) : 1; fit(); }
    function mmss(t) { var m = Math.floor(t / 60), s = t % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
    /* The clock: elapsed time, and the time limit if one was chosen. Amber in the last fifth, red when over. */
    function tick() {
      var t = began ? Math.floor((Date.now() - began) / 1000) : 0, lim = (prefs.limit || 0) * 60, st = lim && began ? (t >= lim ? 'over' : t >= lim * 0.8 ? 'near' : '') : '';
      var txt = mmss(t) + (lim ? ' / ' + mmss(lim) : '');
      [box, pw && !pw.closed ? pw.document : null].forEach(function (r) { var c = r && r.querySelector('.pm__clock'); if (!c) return; c.textContent = txt; if (st) c.setAttribute('data-t', st); else c.removeAttribute('data-t'); });
    }
    /* ---------- presenter window: drawn from here, so it needs no second copy of the app ---------- */
    function openPw() {
      if (pw && !pw.closed) { pw.focus(); return; }
      pw = window.open('', 'pm-presenter', 'popup,width=1120,height=720');
      if (!pw) { busy = 'The browser blocked the presenter window. Allow pop-ups for this site, then try again.'; if (slides[i].kind === 'start') paint(1); else window.alert(busy); busy = ''; return; }
      var d = pw.document, h = document.documentElement;
      d.open(); d.write('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Presenter window</title></head><body class="pw"></body></html>'); d.close();
      [].forEach.call(h.attributes, function (a) { d.documentElement.setAttribute(a.name, a.value); });
      document.querySelectorAll('link[rel="stylesheet"], style').forEach(function (l) { var n = d.importNode(l, true); if (l.href) n.href = l.href; d.head.appendChild(n); });
      d.addEventListener('keydown', onKey);
      d.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pw]'); if (!b) return; var a = b.getAttribute('data-pw');
        if (a === 'next') next(); else if (a === 'prev') to(i - 1); else if (a === 'black') { black = !black; paint(1); } else if (a === 'reset') { began = i ? Date.now() : 0; tick(); }
        else if (a === 'more' || a === 'less') { prefs.noteSize = Math.max(0.8, Math.min(2, (prefs.noteSize || 1.15) + (a === 'more' ? 0.15 : -0.15))); save(); drawPw(); }
      });
      pw.addEventListener('pagehide', function () { pw = null; setTimeout(function () { if (document.body.contains(box)) paint(1); }, 0); });
      paint(1);
    }
    function drawPw() {
      if (!pw || pw.closed) return;
      var s = slides[i], nx = slides[i + 1], d = pw.document, left = hidden(s) - shown, scr = d.querySelector('.pw__notes');
      if (scr && d.body.getAttribute('data-at') === String(i)) scr = scr.scrollTop; else scr = 0;
      d.body.setAttribute('data-at', i);
      function mini(x) { return x.kind === 'start' ? '<h2>' + esc(one ? one.sec.title : ch.title) + '</h2>' : body(x); }
      d.body.innerHTML = '<div class="pw__top"><span class="pm__clock"></span><span class="pw__n">Slide ' + (i + 1) + ' of ' + slides.length + (left > 0 ? ' · ' + left + ' to reveal' : '') + (black ? ' · screen is black' : '') + '</span>' +
          '<span class="pw__btns"><button type="button" class="btn" data-pw="reset">Restart clock</button><button type="button" class="btn" data-pw="black" aria-pressed="' + black + '">Black screen</button></span></div>' +
        '<div class="pw__main"><div class="pw__l"><p class="pw__k">On the screen now, with answers</p><div class="pw__now pm__body">' + mini(s) + '</div>' +
          '<p class="pw__k">Next</p><div class="pw__next pm__body">' + (nx ? mini(nx) : '<h2>End of the talk</h2>') + '</div></div>' +
        '<div class="pw__r"><p class="pw__k">Notes <span><button type="button" class="btn" data-pw="less" aria-label="Smaller notes">A−</button><button type="button" class="btn" data-pw="more" aria-label="Larger notes">A+</button></span></p><div class="pw__notes" style="font-size:' + (prefs.noteSize || 1.15) + 'rem">' +
          (i === 0 ? '<p><strong>Drag the slide window to the projector, click it, then press F for full screen.</strong> Keep this window on your laptop. The keys work in both windows.</p>' : (s.notes || []).filter(Boolean).length ? s.notes.map(function (n) { return '<p>' + fmt(n) + '</p>'; }).join('') : '<p class="pw__none">No notes for this slide.</p>') + '</div></div></div>' +
        '<div class="pw__bar"><button type="button" class="btn" data-pw="prev"' + (i ? '' : ' disabled') + '>‹ Back</button><button type="button" class="btn btn--solid" data-pw="next">' + (left > 0 ? 'Show answer ›' : 'Next slide ›') + '</button></div>';
      d.querySelectorAll('.pm-ans').forEach(function (x) { x.hidden = false; });
      d.querySelectorAll('[data-right]').forEach(function (x) { x.classList.add('is-right'); });
      d.querySelector('.pw__notes').scrollTop = scr; tick();
    }
    /* ---------- PowerPoint ---------- */
    function script(src) { return new Promise(function (ok, no) { if (document.querySelector('script[src="' + src + '"][data-ok]')) return ok(); var x = document.createElement('script'); x.src = src; x.onload = function () { x.setAttribute('data-ok', '1'); ok(); }; x.onerror = function () { x.remove(); no(new Error('load')); }; document.head.appendChild(x); }); }
    function pptx() {
      if (busy) return;
      function say(t) { busy = t; var m = box.querySelector('.pm-msg'), b = box.querySelector('[data-pm="pptx"]'); if (m) m.innerHTML = t; if (b) b.disabled = !!t; }
      var deck = slides, label = LENS.filter(function (m) { return m[0] === mode; })[0][1];
      say('Preparing the PowerPoint file…');
      script('js/pptxgen.js').then(function () { return script('js/present-pptx.js'); }).then(function () {
        return SP.presentPptx({ slides: deck, ch: ch, title: one ? one.sec.title : ch.title, over: chN + (one ? ': ' + (ch.short || ch.title) : ''), book: book, app: A.APP, foot: FOOT, end: END, by: A.ATTRIBUTION, body: body, fmt: fmt, plain: plain, progress: function (n) { say('Building slide ' + n + ' of ' + deck.length + '…'); } });
      }).then(function (blob) {
        var name = (A.APP + ' - ' + chS + ' ' + (one ? one.sec.title : ch.short || ch.title) + ' - ' + label).replace(/[^\w .()-]+/g, ' ').replace(/\s+/g, ' ').slice(0, 110) + '.pptx', file = null;
        try { file = new File([blob], name, { type: blob.type }); } catch (e) { /* old browser */ }
        function down() { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 4000); }
        busy = '';
        if (!finePtr && file && navigator.canShare && navigator.canShare({ files: [file] })) {   // phones: the share sheet needs its own tap
          say('<button type="button" class="btn btn--solid" data-share>Save or share the file</button>'); busy = '';
          var b = box.querySelector('[data-share]'), o = box.querySelector('[data-pm="pptx"]'); if (o) o.disabled = false;
          if (b) b.onclick = function () { navigator.share({ files: [file], title: name }).catch(function (e) { if (e && e.name !== 'AbortError') down(); }); };
        } else { down(); say('Saved. Look in your downloads. Notes are included, and each answer is on the slide after its question.'); busy = ''; var o2 = box.querySelector('[data-pm="pptx"]'); if (o2) o2.disabled = false; }
      }).catch(function (e) {
        if (window.console) console.error(e);
        say(e && e.message === 'load' ? 'PowerPoint export needs a connection the first time, or the offline copy of the app.' : 'The PowerPoint file could not be made. Try Short, or fewer parts.'); busy = ''; var o = box.querySelector('[data-pm="pptx"]'); if (o) o.disabled = false;
      });
    }
    function to(k) { k = Math.max(0, Math.min(slides.length - 1, k)); if (k > 0 && !began) began = Date.now(); if (k !== i) shown = 0; i = k; list = false; black = false; paint(k === i && shown); }
    function next() { if (black) { black = false; paint(1); return; } if (shown < hidden(slides[i])) { reveal(shown + 1); fit(); if (slides[i].ans) { var a = box.querySelector('.pm-ans'), st = box.querySelector('.pm__stage'); if (st.scrollHeight > st.clientHeight) a.scrollIntoView({ block: 'end' }); } } else if (i < slides.length - 1) to(i + 1); }
    function exit() { if (isFs()) toggleFs(); if (pw && !pw.closed) pw.close(); location.hash = A.guideHash ? A.guideHash(ch, slides[i].sec || only || '') : '#/c/' + ch.id + '/guide' + (slides[i].sec || only ? '/' + (slides[i].sec || only) : ''); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-pm],[data-to],[data-len],[data-part]'), w = e.target.closest('.pm__body--blanks li strong');
      if (w) { w.classList.toggle('is-open'); return; }
      if (e.target.closest('.dia')) { setTimeout(fit, 0); return; }   // a live diagram redraws itself
      if (!b) return;
      if (b.hasAttribute('data-to')) return to(+b.getAttribute('data-to'));
      if (b.hasAttribute('data-part')) {
        var pk = +b.getAttribute('data-part'), pa = skip.indexOf(pk);
        if (pa >= 0) skip.splice(pa, 1); else if (skip.length < ch.guide.parts.length - 1) skip.push(pk);   // keep at least one part
        prefs.skip[ch.id] = skip.slice(); if (!skip.length) delete prefs.skip[ch.id]; save();
        build(); slides = decks[mode]; paint(); box.querySelector('[data-part="' + pk + '"]').focus(); return;
      }
      if (b.hasAttribute('data-len')) { mode = b.getAttribute('data-len'); prefs[only ? 'secLen' : 'len'] = mode; save(); slides = decks[mode]; paint(); box.querySelector('[data-len="' + mode + '"]').focus(); return; }
      var a = b.getAttribute('data-pm');
      if (a === 'exit') return exit();
      if (a === 'full') return toggleFs();
      if (a === 'next') next(); else if (a === 'prev') to(i - 1); else if (a === 'list') { list = !list; paint(1); } else if (a === 'notes') { notes = !notes; paint(1); } else if (a === 'pw') openPw(); else if (a === 'black') { black = !black; paint(1); } else if (a === 'pptx') return pptx();
      var f = box.querySelector('[data-pm="' + a + '"]:not([disabled])'); (f || box).focus({ preventScroll: true });
    });
    box.addEventListener('change', function (e) { if (e.target.matches('[data-limit]')) { prefs.limit = +e.target.value; save(); tick(); } });
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var onBtn = e.target.closest && e.target.closest('button, input, select, summary'), k = e.key;
      if (onBtn && onBtn.matches('input, select') && /^(Arrow|Page|Home|End| $)/.test(k)) return;   // a live diagram's slider keeps its own keys
      if (k === 'ArrowRight' || k === 'PageDown' || ((k === ' ' || k === 'Enter') && !onBtn)) { e.preventDefault(); next(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); to(i - 1); }
      else if (k === 'Home') { e.preventDefault(); to(0); } else if (k === 'End') { e.preventDefault(); to(slides.length - 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); toggleFs(); }
      else if (k === 'n' || k === 'N') { e.preventDefault(); notes = !notes; paint(1); }
      else if (k === 's' || k === 'S') { e.preventDefault(); list = !list; paint(1); }
      else if (k === 'b' || k === 'B' || k === '.') { e.preventDefault(); black = !black; paint(1); }
      else if ((k === 'p' || k === 'P') && canPw) { e.preventDefault(); openPw(); }
      else if (k === '+' || k === '=') { e.preventDefault(); size(0.1); } else if (k === '-' || k === '_') { e.preventDefault(); size(-0.1); } else if (k === '0') { e.preventDefault(); size(0); }
      else if (k === 'Escape' && !isFs()) { e.preventDefault(); if (black) { black = false; paint(1); } else if (list) { list = false; paint(1); } else exit(); }
    }
    function onFs() { var b = box.querySelector('.pm__fs'); if (b) b.textContent = isFs() ? 'Exit full screen' : 'Full screen'; fit(); }
    box.addEventListener('touchstart', function (e) { touch = e.touches.length === 1 && !e.target.closest('.pm-list, .table-wrap, .pm__notes') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    box.addEventListener('touchend', function (e) { if (!touch) return; var dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 1.5 * Math.abs(dy)) { if (dx < 0) next(); else to(i - 1); } }, { passive: true });
    document.addEventListener('keydown', onKey); window.addEventListener('resize', fit);
    document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);
    clock = setInterval(tick, 1000);
    function bye() { if (pw && !pw.closed) pw.close(); }
    window.addEventListener('pagehide', bye);
    A.view.cleanup = function () {
      clearInterval(clock); bye(); window.removeEventListener('pagehide', bye); document.removeEventListener('keydown', onKey); window.removeEventListener('resize', fit);
      document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); document.body.classList.remove('is-teaching');
    };
    paint(); box.focus({ preventScroll: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (document.body.contains(box)) fit(); });
  };
  /* The small button beside each section title of a study guide. */
  A.presentBtn = function (ch, s) { return '<a class="g-pres" href="#/c/' + ch.id + '/present/only-' + s.id + '" title="Present this section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5h18M4.5 4.5V15h15V4.5M12 15v3M8 20.5l4-2.5 4 2.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="sr-only">Present this section: ' + esc(s.title) + '</span></a>'; };
  SP.presentSlides = slidesFor;   // used by the checks
  /* With files from the cache the app can open its first page before this script is in: a refreshed talk then showed "not in the
     app". Open the page again if so, now and once every script has loaded. */
  function again() { if (A.view.key === 'missing' && A.route) { A.view.key = null; A.route(); } }
  again(); window.addEventListener('load', again);
})();
