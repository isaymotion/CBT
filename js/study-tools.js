/* High-yield tools and PDFs. SAME FILE IN CBT AND CBT2; what differs (chapters, names, colours) comes in through `A` from js/app.js.
   - "Hide key facts" on the High-yield page: each **bold** fact becomes a blank to tap.
   - High-yield PDF page (#/hy-pdf[/chapter]): one chapter or all, answer key or fill-in worksheet, A4 or Letter.
   - A small PDF panel for other sheets (the staying-well plan in CBT2).
   js/pdf-fonts.js and js/pdf.js load when a PDF is first made, and are part of the offline copy. */
window.StudyTools = function (A) {
  'use strict';
  var esc = A.esc, store = A.store, main = A.main, loading = null;
  function loadPdf() {
    if (loading) return loading;
    loading = ['js/pdf-fonts.js', 'js/pdf.js'].reduce(function (p, src) {
      return p.then(function () { return new Promise(function (ok, no) { var x = document.createElement('script'); x.src = src; x.onload = ok; x.onerror = function () { x.remove(); no(new Error('load ' + src)); }; document.head.appendChild(x); }); });
    }, Promise.resolve()).then(function () { return window.SP_PDF; });
    loading.catch(function () { loading = null; });
    return loading;
  }
  function seg(label, name, opts, cur) {
    return '<fieldset class="setting pdfbox__row"><legend>' + esc(label) + '</legend><div class="seg">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (String(o[0]) === String(cur) ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  function val(name) { var x = main.querySelector('input[name="' + name + '"]:checked'); return x ? x.value : ''; }
  function paper() { return store.get('pdfPaper', 'a4') === 'letter' ? 'letter' : 'a4'; }
  function paperSeg() { return seg('Paper', 'pdf-paper', [['a4', 'A4'], ['letter', 'Letter']], paper()); }
  function goRow(label) { return '<div class="pdfbox__go"><button type="button" class="btn btn--solid" data-pdf-make>' + esc(label) + '</button><p class="pdfbox__msg" role="status" aria-live="polite"></p></div>'; }
  /* Press the button -> build the spec -> write the file -> download it, or open the share sheet on a phone. */
  function wire(make) {
    var btn = main.querySelector('[data-pdf-make]'); if (!btn) return;
    var msg = main.querySelector('.pdfbox__msg');
    main.querySelectorAll('input[name="pdf-paper"]').forEach(function (i) { i.addEventListener('change', function () { store.set('pdfPaper', i.value); }); });
    function say(s, bad) { msg.textContent = s; msg.classList.toggle('is-warn', !!bad); }
    btn.addEventListener('click', function () {
      btn.disabled = true; say('Creating the PDF…');
      loadPdf().then(function (P) {
        var sheet = make(), s = sheet.spec;
        s.app = A.APP_NAME; s.color = A.color; s.paper = paper(); s.footer = [A.ATTRIBUTION, A.note];
        if (s.maxPages && !P.plan(s).ok) s.maxPages++;
        return P.generate(s).then(function (r) {
          function told(how) {
            if (typeof how === 'function') {   // the share sheet needs its own tap
              msg.textContent = '';
              var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn--solid'; b.textContent = 'Save or share the file';
              b.addEventListener('click', function () { how().then(told); }); msg.appendChild(b);
            } else say((how === 'saved' ? 'PDF created (' : 'PDF ready (') + r.pages + (r.pages === 1 ? ' page).' : ' pages).') + (how === 'saved' ? ' Check your downloads.' : ''));
          }
          return P.deliver(r.blob, sheet.name + '.pdf').then(told);
        });
      }).catch(function (e) { if (window.console) console.error(e); say('Could not create the PDF. Please try again.', true); })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ---------- High-yield page ---------- */
  function hyOn() { return store.get('hyQuiz', false) === true; }
  function hyTools() {
    return '<div class="hy-tools no-print"><label class="switch"><input type="checkbox" id="hy-quiz"' + (hyOn() ? ' checked' : '') + '> Hide key facts</label>' +
      '<p>Each bold fact becomes a blank. Say the answer, then tap the blank to check.</p>' +
      '<div class="hy-tools__b"><a class="btn" href="#/hy-pdf">Create PDF</a>' + A.listenSlot('all/high-yield') + '</div></div>';
  }
  function hyWire() {
    var page = main.querySelector('.hy-page'), sw = main.querySelector('#hy-quiz'); if (!page || !sw) return;
    function apply(on) {
      page.classList.toggle('quiz-on', on);
      page.querySelectorAll('.hy-list strong').forEach(function (s) {
        s.classList.remove('is-revealed');
        if (on) { s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'Hidden fact, press to show'); }
        else ['tabindex', 'role', 'aria-label'].forEach(function (a) { s.removeAttribute(a); });
      });
    }
    function reveal(e) {
      var s = e.target.closest && e.target.closest('.hy-list strong');
      if (!s || !page.classList.contains('quiz-on') || (s.classList.contains('is-revealed') && e.target.closest('.term'))) return;   // once shown, a glossary term opens as usual
      e.preventDefault(); e.stopPropagation();
      s.classList.toggle('is-revealed');
      if (s.classList.contains('is-revealed')) s.removeAttribute('aria-label'); else s.setAttribute('aria-label', 'Hidden fact, press to show');
    }
    apply(hyOn());
    sw.addEventListener('change', function () { if (sw.checked) store.set('hyQuiz', true); else store.del('hyQuiz'); apply(sw.checked); });
    page.addEventListener('click', reveal, true);
    page.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') reveal(e); }, true);
  }

  /* ---------- High-yield PDF page ---------- */
  function pdfView(n) {
    var c = n ? A.chOf(n) : null; if (n && !c) return null;
    return '<div class="wrap page">' + A.head('High-yield PDF', 'A two-column sheet to save, print or share: one chapter, or all of them.', [A.hyHref, 'High-yield']) +
      '<div class="pdfbox"><p class="pdfbox__row"><label class="lbl" for="pdf-ch">Chapter</label><select class="field" id="pdf-ch"><option value="">All chapters</option>' +
        A.CH.map(function (x) { return '<option value="' + x.n + '"' + (c && c.n === x.n ? ' selected' : '') + '>' + esc(A.chTitle(x)) + '</option>'; }).join('') + '</select></p>' +
      seg('Version', 'pdf-mode', [['key', 'Answer key'], ['blank', 'Fill-in worksheet']], store.get('pdfMode', 'key') === 'blank' ? 'blank' : 'key') + paperSeg() + goRow('Save PDF') + '</div>' +
      '<p class="muted">In the worksheet, each bold fact is a line to write on.</p></div>';
  }
  function pdfWire() {
    main.querySelectorAll('input[name="pdf-mode"]').forEach(function (i) { i.addEventListener('change', function () { if (i.value === 'blank') store.set('pdfMode', 'blank'); else store.del('pdfMode'); }); });
    wire(function () { return hySheet(main.querySelector('#pdf-ch').value, val('pdf-mode') === 'blank'); });
  }
  function item(h) { return h.text + (h.page ? ' (p. ' + h.page + ')' : ''); }
  function hySheet(n, blank) {
    var c = n ? A.chOf(n) : null, kick = 'High-yield ' + (blank ? 'worksheet' : 'handout'), ch;
    if (c) ch = { title: A.chTitle(c), source: [A.srcLine(c)], topics: A.hyTopics(c).map(function (t) { return { topic: t.topic, newCol: t.newCol, items: t.items.map(item) }; }) };
    else ch = { title: 'High-yield points, all chapters', source: [A.srcLine(null)], topics: A.CH.map(function (x) { return { topic: A.chTitle(x), items: A.hy(x).map(item) }; }) };
    ch.kicker = kick; ch.running = ch.title + ' (high-yield)';
    return { name: A.file + '-' + (c ? A.chFile(c) : 'all-chapters') + '-high-yield' + (blank ? '-worksheet' : ''),
      spec: { title: ch.title + ' (high-yield)', blank: blank, chapters: [ch], fontSize: c ? 0 : 9.5, maxPages: c ? 1 : 0, minPt: 9, maxPt: 12 } };
  }
  return { loadPdf: loadPdf, seg: seg, val: val, paperSeg: paperSeg, goRow: goRow, wire: wire, hyTools: hyTools, hyWire: hyWire, pdfView: pdfView, pdfWire: pdfWire, hySheet: hySheet };
};
