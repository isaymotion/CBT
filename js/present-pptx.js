/* Present mode → PowerPoint. ONE FILE FOR DSM-5-TR, KAPLAN AND STAHL: keep it the same in every app.
   Each slide is laid out off screen at 1280 x 720, then every piece of text, table and box is written as an editable
   PowerPoint object in the same place. Drawings become pictures. A slide with a hidden answer becomes two slides: question, then
   answer. Uses js/pptxgen.js (PptxGenJS, MIT licence). */
(function () {
  'use strict';
  var NS = window.KS && window.KS._app ? window.KS : window.SP;
  var W = 1280, H = 720, X0 = 64, Y0 = 34, CW = W - 2 * X0, CH = 628, IN = 96, HEAD = 'Cambria', BODY = 'Calibri';
  var cv = document.createElement('canvas'), cx, seen = {}; cv.width = cv.height = 1; cx = cv.getContext('2d', { willReadFrequently: true });
  /* Any CSS colour (rgba, color-mix) to hex, laid over `under`. */
  function hex(c, under) {
    var k = c + '|' + under; if (k in seen) return seen[k];
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); if (cx.getImageData(0, 0, 1, 1).data[3] < 8) return seen[k] = null;
    cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#' + (under || 'FFFFFF'); cx.fillRect(0, 0, 1, 1); cx.fillStyle = c; cx.fillRect(0, 0, 1, 1);
    var d = cx.getImageData(0, 0, 1, 1).data; return seen[k] = [d[0], d[1], d[2]].map(function (n) { return ('0' + n.toString(16)).slice(-2); }).join('').toUpperCase();
  }
  function cs(e) { return getComputedStyle(e); }
  function px(v) { return parseFloat(v) || 0; }
  function inline(n) { return n.nodeType === 3 || (n.nodeType === 1 && (/^inline/.test(cs(n).display) || n.tagName === 'BR') && n.tagName.toLowerCase() !== 'svg'); }
  function gone(e) { var s = cs(e); return s.display === 'none' || e.hidden || /(^| )sr-only( |$)/.test(e.className && e.className.baseVal === undefined ? e.className : '') || e.tagName === 'INPUT' || e.tagName === 'WBR'; }

  function picture(svg, w, h) {   // the drawing's styles live in the page's CSS, so they are copied in before it is drawn
    var c = svg.cloneNode(true), a = [svg].concat([].slice.call(svg.querySelectorAll('*'))), b = [c].concat([].slice.call(c.querySelectorAll('*')));
    a.forEach(function (e, k) { var s = cs(e); b[k].setAttribute('style', ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity', 'font-size', 'font-weight', 'text-anchor', 'display', 'paint-order'].map(function (p) { return p + ':' + s.getPropertyValue(p); }).join(';') + ';font-family:Arial,sans-serif'); });
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', w * 2); c.setAttribute('height', h * 2);
    return new Promise(function (ok) {
      var im = new Image(); im.onload = function () { var k = document.createElement('canvas'); k.width = Math.round(w * 2); k.height = Math.round(h * 2); k.getContext('2d').drawImage(im, 0, 0, k.width, k.height); try { ok(k.toDataURL('image/png')); } catch (e) { ok(null); } };
      im.onerror = function () { ok(null); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
    });
  }

  /* PptxGenJS repeats a paragraph's settings before every run in it. PowerPoint allows them once, first; anything else brings up
     its "repair" message. Only the first set of each paragraph is kept. */
  async function clean(buf) {
    var z = await window.JSZip.loadAsync(buf), names = Object.keys(z.files).filter(function (n) { return /^ppt\/(slides|slideLayouts|slideMasters|notesSlides)\/[^\/]+\.xml$/.test(n); });
    for (var i = 0; i < names.length; i++) {
      var x = await z.file(names[i]).async('string');
      x = x.replace(/<p:ph\b[^>]*type="title"[^>]*>/g, '<p:ph type="title"/>');   // a real slide title, for the outline and for screen readers
      z.file(names[i], x.replace(/<a:p>[\s\S]*?<\/a:p>/g, function (p) { var n = 0; return p.replace(/<a:pPr\b[^>]*?(?:\/>|>[\s\S]*?<\/a:pPr>)/g, function (m) { return n++ ? '' : m; }); }));
    }
    return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  }

  NS.presentPptx = function (o) {
    var root = document.documentElement, was = root.getAttribute('data-theme');
    root.setAttribute('data-theme', 'light');   // files are printed and projected: always the light colours
    var host = document.createElement('div'); host.className = 'pm pm-export'; host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;right:auto;bottom:auto;display:block;padding:0;width:' + CW + 'px;height:auto;z-index:-1;--display:Cambria,Caladea,Georgia,serif;--serif:Cambria,Caladea,Georgia,serif;--sans:Calibri,Carlito,Arial,sans-serif';   // measured in the fonts the file will use
    document.body.appendChild(host);
    function done() { host.remove(); if (was == null) root.removeAttribute('data-theme'); else root.setAttribute('data-theme', was); }
    var st = cs(host), paper = hex(st.backgroundColor, 'FFFFFF') || 'FFFFFF', ink = hex(st.color, paper);
    host.innerHTML = '<i style="color:var(--pm-a)"></i><i style="color:var(--ink-3)"></i>';
    var accent = hex(cs(host.children[0]).color, paper), grey = hex(cs(host.children[1]).color, paper);
    seen = {};
    var P = new window.PptxGenJS(); P.layout = 'LAYOUT_WIDE'; P.title = o.title; P.author = 'Isabella Navarro, MD'; P.company = o.app; P.theme = { headFontFace: HEAD, bodyFontFace: BODY };
    var foot = o.app + '  ·  ' + o.over + '  ·  Study aid';
    P.defineSlideMaster({ title: 'TALK', background: { color: paper }, slideNumber: { x: 12.35, y: 7.08, w: 0.7, h: 0.28, fontFace: BODY, fontSize: 11, color: grey, align: 'right' },
      objects: [{ text: { text: foot, options: { x: X0 / IN, y: 7.08, w: 9.5, h: 0.28, margin: 0, fontFace: BODY, fontSize: 11, color: grey } } }, { placeholder: { options: { name: 'title', type: 'title', x: X0 / IN, y: 0.5, w: CW / IN, h: 0.6, margin: 0, align: 'left', valign: 'top', fontFace: HEAD, fontSize: 28, bold: true, color: ink }, text: '' } }] });
    P.defineSlideMaster({ title: 'COVER', background: { color: paper }, objects: [{ rect: { x: 0, y: 0, w: 13.333, h: 0.16, fill: { color: accent } } }, { placeholder: { options: { name: 'title', type: 'title', x: 1, y: 2.3, w: 11.33, h: 1.9, margin: 0, align: 'center', valign: 'middle', fontFace: HEAD, fontSize: 40, bold: true, color: ink }, text: '' } }] });
    function notesOf(s) { return (s.notes || []).filter(Boolean).map(o.plain).join('\n\n') + (s.pages ? '\n\nBook pages: ' + s.pages : ''); }
    function cover(s) {
      var S = P.addSlide({ masterName: 'COVER' }), end = s.kind === 'end';
      S.addText(end ? 'Questions?' : o.title, { placeholder: 'title' });
      if (!end) S.addText(o.book, { x: 1, y: 1.1, w: 11.33, h: 0.4, align: 'center', fontFace: BODY, fontSize: 16, bold: true, color: accent });
      S.addText(end ? o.over + ': ' + o.title : o.over, { x: 1, y: end ? 4.2 : 1.6, w: 11.33, h: 0.45, align: 'center', fontFace: BODY, fontSize: 20, bold: true, color: accent });
      S.addText(end ? (o.by || '') + '\n' + o.end : 'Presented by: ____________________', { x: 1.5, y: end ? 5 : 4.6, w: 10.33, h: 0.9, align: 'center', valign: 'top', fontFace: BODY, fontSize: end ? 13 : 18, color: end ? grey : ink });
      S.addText(end ? '' : (s.warn || '') + o.foot, { x: 1.5, y: 6.7, w: 10.33, h: 0.35, align: 'center', fontFace: BODY, fontSize: 13, color: grey });
      if (!end) S.addNotes('Made from ' + o.app + '. Type your name and the date on this slide. ' + (o.by || ''));
    }
    async function content(s, open) {
      host.innerHTML = '<div class="pm__body' + (s.kind ? ' pm__body--' + s.kind : '') + '" style="margin:0;max-width:none">' + o.body(s) + '</div>';
      var B = host.firstChild, z;
      B.querySelectorAll('.pm-ans').forEach(function (x) { x.hidden = !open; });
      if (open) B.querySelectorAll('[data-right]').forEach(function (x) { x.classList.add('is-right'); });
      for (z = 1.9; z > 0.72; z -= 0.05) { B.style.width = CW / z + 'px'; if (B.offsetHeight * z <= CH && ![].some.call(B.querySelectorAll('.table-wrap'), function (t) { return t.scrollWidth > t.clientWidth + 1; })) break; }
      var S = P.addSlide({ masterName: 'TALK' }), o0 = B.getBoundingClientRect(), jobs = [];
      function box(r) { return { x: (X0 + (r.left - o0.left) * z) / IN, y: (Y0 + (r.top - o0.top) * z) / IN, w: Math.max(0.02, r.width * z / IN), h: Math.max(0.02, r.height * z / IN) }; }
      function pt(e) { return Math.max(8, Math.round(px(cs(e).fontSize) * z * 0.75 * 10) / 10); }
      function face(e) { return /Cambria|Fraunces|Source Serif/i.test(cs(e).fontFamily.split(',')[0]) ? HEAD : BODY; }
      function runs(n, under, out, up) {
        if (n.nodeType === 3) {
          var t = n.nodeValue.replace(/\s+/g, ' '); if (!t) return;
          var e = n.parentElement, c = cs(e), blank = !open && s.blanks && e.closest('li strong');
          if (/uppercase/.test(c.textTransform)) t = t.toUpperCase();
          if (blank) t = '_'.repeat(Math.max(6, Math.min(26, t.length)));
          out.push({ text: t, options: { bold: +c.fontWeight >= 600 && !blank, italic: c.fontStyle === 'italic', color: blank || e.closest('.dx-code') ? accent : hex(c.color, under) || ink, fontSize: pt(e), fontFace: face(e) } }); return;
        }
        if (n.nodeType !== 1 || gone(n)) return;
        if (n.tagName === 'BR') { out.push({ text: '\n', options: {} }); return; }
        if (n.tagName.toLowerCase() === 'svg') return;
        [].forEach.call(n.childNodes, function (k) { runs(k, under, out, n); });
      }
      function tidy(a) { if (a.length) { a[0].text = a[0].text.replace(/^ +/, ''); a[a.length - 1].text = a[a.length - 1].text.replace(/ +$/, ''); } return a.filter(function (r) { return r.text; }); }
      function text(list, r, el, under) {
        var out = []; list.forEach(function (n) { runs(n, under, out); }); out = tidy(out); if (!out.length) return;
        var b = box(r), al = cs(el).textAlign, one = r.height < px(cs(el).fontSize) * 2.1; b.w += one ? 0.12 : 0.04;
        if (el.tagName === 'H2') { S.addText(out, { placeholder: 'title', x: b.x, y: b.y, w: CW / IN, h: b.h, margin: 0, valign: 'top' }); return; }
        S.addText(out, { x: b.x, y: b.y, w: b.w, h: b.h, margin: 0, valign: 'top', align: al === 'center' || al === 'right' ? al : 'left', wrap: !one });
      }
      function rect(e, under) {   // background and coloured edges
        var c = cs(e), r = e.getBoundingClientRect(), bg = hex(c.backgroundColor, under) || (/gradient/.test(c.backgroundImage) && c.getPropertyValue('--c').trim() ? hex(c.getPropertyValue('--c').trim(), under) : null), b = box(r); if (r.width < 1 || r.height < 1) return under;
        var bw = { t: px(c.borderTopWidth), l: px(c.borderLeftWidth), b: px(c.borderBottomWidth) }, line = bw.b > 0 && bw.t > 0 && c.borderBottomStyle !== 'none' ? hex(c.borderBottomColor, under) : null;
        if (bg || line) S.addShape('rect', { x: b.x, y: b.y, w: b.w, h: b.h, fill: bg ? { color: bg } : { type: 'none' }, line: line ? { color: line, width: 0.75, dashType: c.borderBottomStyle === 'dashed' ? 'dash' : 'solid' } : { type: 'none' } });
        if (bw.t >= 2.5 && c.borderTopStyle !== 'none') S.addShape('rect', { x: b.x, y: b.y, w: b.w, h: bw.t * z / IN, fill: { color: hex(c.borderTopColor, under) || accent }, line: { type: 'none' } });
        if (bw.l >= 2.5 && c.borderLeftStyle !== 'none') S.addShape('rect', { x: b.x, y: b.y, w: bw.l * z / IN, h: b.h, fill: { color: hex(c.borderLeftColor, under) || accent }, line: { type: 'none' } });
        if (bw.b >= 2.5 && !bw.t && c.borderBottomStyle !== 'none') S.addShape('rect', { x: b.x, y: b.y + b.h - bw.b * z / IN, w: b.w, h: bw.b * z / IN, fill: { color: hex(c.borderBottomColor, under) || accent }, line: { type: 'none' } });
        return bg || under;
      }
      function table(t, under) {
        var line = hex(cs(host).getPropertyValue('--rule').trim() || '#ccc', paper) || 'CCCCCC', heat = t.classList.contains('hm'), rows = [], hs = [], ws = [], row1 = [].filter.call(t.rows, function (r) { return [].every.call(r.cells, function (c) { return c.colSpan === 1; }); })[0] || t.rows[0];
        [].forEach.call(row1.cells, function (c) { ws.push(c.getBoundingClientRect().width * z / IN); });
        [].forEach.call(t.rows, function (r) {
          hs.push(r.getBoundingClientRect().height * z / IN);
          rows.push([].map.call(r.cells, function (c) {
            var bg = hex(cs(c).backgroundColor, under) || hex(cs(r).backgroundColor, under) || hex(cs(r.parentElement).backgroundColor, under) || under, out = [], s0 = cs(c);
            [].forEach.call(c.childNodes, function (n) { runs(n, bg, out); }); out = tidy(out);
            return { text: out.length ? out : '', options: { fill: { color: bg }, colspan: c.colSpan > 1 ? c.colSpan : undefined, align: heat && c.tagName === 'TD' ? 'center' : 'left', valign: heat ? 'middle' : 'top', fontSize: pt(c), fontFace: BODY, color: ink, margin: [px(s0.paddingTop), px(s0.paddingRight), px(s0.paddingBottom), px(s0.paddingLeft)].map(function (v) { return v * z / IN; }),
              border: { type: 'solid', pt: heat ? 2 : 0.75, color: heat ? paper : line } } };
          }));
        });
        var b = box(t.getBoundingClientRect()); S.addTable(rows, { x: b.x, y: b.y, w: b.w, colW: ws, rowH: hs });
      }
      function list(e, under) {   // a plain list is one text box with real bullets
        var out = [], c0 = cs(e.children[0]), num = e.tagName === 'OL', gap = 0, prev = null;
        [].forEach.call(e.children, function (li) { var r = li.getBoundingClientRect(); if (prev) gap = Math.max(gap, r.top - prev); prev = r.bottom; });
        [].forEach.call(e.children, function (li, k, all) {
          var a = []; [].forEach.call(li.childNodes, function (n) { runs(n, under, a); }); a = tidy(a); if (!a.length) return;
          a[0].options.bullet = num ? { type: 'number', startAt: (e.start || 1) } : { indent: Math.round(pt(li) * 1.1) }; a.forEach(function (x) { x.options.paraSpaceAfter = Math.round(gap * z * 0.75); });
          if (k < all.length - 1) a[a.length - 1].options.breakLine = true;
          out = out.concat(a);
        });
        var b = box(e.getBoundingClientRect()), pad = Math.max(0, px(cs(e).paddingLeft) - 18) * z / IN; S.addText(out, { x: b.x + pad, y: b.y, w: b.w - pad, h: b.h, margin: 0, valign: 'top', color: hex(c0.color, under) || ink });
      }
      function walk(e, under) {
        if (gone(e)) return;
        var tag = e.tagName.toLowerCase();
        if (tag === 'svg') { var r = e.getBoundingClientRect(), b = box(r); if (r.width > 40) jobs.push(picture(e, r.width * z, r.height * z).then(function (d) { if (d) S.addImage({ data: d, x: b.x, y: b.y, w: b.w, h: b.h, altText: e.getAttribute('aria-label') || 'Drawing' }); })); return; }
        if (tag === 'table') return table(e, under);
        under = rect(e, under);
        if ((tag === 'ul' || tag === 'ol') && e.children.length && cs(e).listStyleType !== 'none' && cs(e).columnCount === 'auto' && [].every.call(e.children, function (li) { return cs(li).display === 'list-item' && [].every.call(li.childNodes, inline); })) return list(e, under);
        if (tag === 'li' && e.parentElement.classList.contains('steps')) { var q = e.getBoundingClientRect(), bs = cs(e, null), bb = box({ left: q.left, top: q.top, width: 28, height: 28 }), pb = getComputedStyle(e, '::before'); S.addText(String([].indexOf.call(e.parentElement.children, e) + (e.parentElement.start || 1)), { shape: 'ellipse', x: bb.x, y: bb.y, w: bb.w, h: bb.h, margin: 0, align: 'center', valign: 'middle', bold: true, fontFace: BODY, fontSize: Math.max(9, pt(e) * 0.8), color: hex(pb.color, under) || 'FFFFFF', fill: { color: hex(pb.backgroundColor, under) || accent } }); }
        else if (tag === 'li' && cs(e).display === 'list-item' && cs(e).listStyleType !== 'none') { var lr = e.getBoundingClientRect(), ol = e.parentElement.tagName === 'OL', f = px(cs(e).fontSize); var lb = box({ left: lr.left - f * 1.9, top: lr.top, width: f * 1.5, height: f * 1.4 }); S.addText(ol ? ([].indexOf.call(e.parentElement.children, e) + (e.parentElement.start || 1)) + '.' : '•', { x: lb.x, y: lb.y, w: lb.w, h: lb.h, margin: 0, align: 'right', valign: 'top', fontFace: BODY, fontSize: pt(e), color: hex(cs(e).color, under) || ink, wrap: false }); }
        var run = [];
        function flush() {
          if (run.some(function (n) { return n.textContent.trim(); })) { var g = document.createRange(); g.setStartBefore(run[0]); g.setEndAfter(run[run.length - 1]); var a = g.getBoundingClientRect(), p = e.getBoundingClientRect(), c = cs(e), l = cs(e).display === 'flex' || cs(e).display === 'inline-flex' ? a.left : p.left + px(c.paddingLeft) + px(c.borderLeftWidth), R = p.right - px(c.paddingRight); text(run, { left: l, top: a.top, width: Math.max(a.width, R - l), height: a.height }, e, under); }
          run = [];
        }
        [].forEach.call(e.childNodes, function (n) { if (n.nodeType !== 1 && n.nodeType !== 3) return; if (inline(n)) { if (n.nodeType === 1 && gone(n)) return; run.push(n); } else { flush(); walk(n, under); } });
        flush();
      }
      walk(B, paper);
      await Promise.all(jobs);
      var nt = notesOf(s); if (nt.trim()) S.addNotes(nt.trim());
    }
    return (async function () {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      for (var k = 0; k < o.slides.length; k++) {
        var s = o.slides[k];
        if (s.kind === 'start' || s.kind === 'end') cover(s);
        else { await content(s, false); if (s.ans || s.blanks) await content(s, true); }
        if (k % 4 === 0) { o.progress(k + 1); await new Promise(function (r) { setTimeout(r, 0); }); }
      }
      return clean(await P.write({ outputType: 'arraybuffer' }));
    })().then(function (b) { done(); return b; }, function (e) { done(); throw e; });
  };
})();
