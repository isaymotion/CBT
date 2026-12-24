/* PDF generator, adapted from the Stahl app. No libraries: it lays text out and writes a real PDF with embedded
   Unicode fonts (js/pdf-fonts.js), so symbols and Tagalog print correctly and there is no browser header or footer.
   Loaded on demand. SAME FILE IN CBT AND CBT2 (CBT3 has the first
   version, which differs only in how high-yield lines wrap). Two kinds of page:
     spec.chapters  two-column high-yield lists (answer key, or blanks for the bold facts)
     spec.blocks    one-column sheets: headings, fields to write in, tables, tick lists (see layoutDoc)
   spec.footer is one line or a list of lines; spec.color is the app's own dark colour. */
(function () {
  'use strict';
  var PAPERS = { a4: [595.28, 841.89], letter: [612, 792] };
  var COL = { green: [0.122, 0.353, 0.267], amber: [0.659, 0.435, 0], pink: [0.788, 0.235, 0.431], gray: [0.33, 0.33, 0.33], light: [0.62, 0.62, 0.62], ink: [0.08, 0.08, 0.1], rule: [0.86, 0.9, 0.84] };

  function fonts() { return window.SP_PDF_FONTS; }
  function cw(f, cp) {
    var m = fonts()[f].map;
    var e = m[cp] || m[63] || [0, 500];
    return e[1];
  }
  function width(f, s, size) {
    var w = 0;
    for (var i = 0; i < s.length; i++) w += cw(f, s.charCodeAt(i));
    return w * size / 1000;
  }
  function rgb(hex) { var n = parseInt(String(hex).replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(function (v) { return Math.round(v * 1000) / 1000; }); }
  function clean(s) {
    // normalise characters that the fonts may not carry
    return String(s).normalize('NFC').replace(/[\uD800-\uDFFF\uFE00-\uFE0F]/g, '').replace(/[     ]/g, ' ').replace(/[​-‍﻿]/g, '');
  }

  /* ---------- inline markup: **bold**, *italic* ---------- */
  function segments(s) {
    s = clean(s);
    var out = [], re = /\*\*(.+?)\*\*|(^|[^*])\*([^*\s][^*]*?)\*/g, last = 0, m;
    while ((m = re.exec(s))) {
      if (m[1] !== undefined) {
        if (m.index > last) out.push([s.slice(last, m.index), 'r']);
        out.push([m[1], 'b']); last = m.index + m[0].length;
      } else {
        var start = m.index + m[2].length;
        if (start > last) out.push([s.slice(last, start), 'r']);
        out.push([m[3], 'i']); last = m.index + m[0].length;
      }
    }
    if (last < s.length) out.push([s.slice(last), 'r']);
    return out;
  }
  function tokens(s) {
    var toks = [], space = false;
    segments(s).forEach(function (seg) {
      seg[0].split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { space = true; return; }
        toks.push({ t: p, f: seg[1], sp: space }); space = false;
      });
    });
    if (toks.length) toks[0].sp = false;
    return toks;
  }
  function wrap(s, size, maxW) {
    var toks = tokens(s), lines = [], cur = [], x = 0, sp = width('r', ' ', size);
    /* Pieces with no space between them ("(**word**),") and a page reference "(p. 12)" stay on one line. */
    var units = [];
    toks.forEach(function (tk) {
      var u = units[units.length - 1], prev = u && u[u.length - 1];
      if (u && (!tk.sp || /^\(pp?\.$/.test(prev.t))) u.push(tk); else units.push([tk]);
    });
    units.forEach(function (u) {
      var ws = u.map(function (tk) { return width(tk.f, tk.t, size); }), total = ws.reduce(function (n, w, k) { return n + w + (k && u[k].sp ? sp : 0); }, 0), lead = cur.length ? sp : 0;
      if (cur.length && x + lead + total > maxW + 0.01) { lines.push(cur); cur = []; x = 0; lead = 0; }
      u.forEach(function (tk, k) {
        var gap = k ? (tk.sp ? sp : 0) : lead;
        cur.push({ t: tk.t, f: tk.f, w: ws[k], dx: gap }); x += gap + ws[k];
      });
    });
    if (cur.length) lines.push(cur);
    return lines;
  }

  /* ---------- shared by both layouts ---------- */
  function wrapPlain(s, f, sz, maxW) {   // plain text (nothing is read as markup), long unbroken words are cut
    var out = [];
    clean(s).split(/\r?\n/).forEach(function (para) {
      var cur = '';
      para.split(/\s+/).forEach(function (w) {
        if (!w) return;
        while (width(f, w, sz) > maxW) {
          var k = w.length - 1;
          while (k > 1 && width(f, w.slice(0, k), sz) > maxW) k--;
          if (cur) { out.push(cur); cur = ''; }
          out.push(w.slice(0, k)); w = w.slice(k);
        }
        var t = cur ? cur + ' ' + w : w;
        if (cur && width(f, t, sz) > maxW) { out.push(cur); cur = w; } else cur = t;
      });
      out.push(cur);
    });
    while (out.length > 1 && !out[out.length - 1]) out.pop();
    return out;
  }
  function footLines(spec, w) {
    var a = [];
    [].concat(spec.footer || []).forEach(function (ln, i) { a = a.concat(wrapPlain(ln, 's', 6.8, i ? w : w - 70)); });
    return a;
  }
  function addFooters(pages, foot, M, W, H, footH) {
    var top = H - M + 8 - footH, total = pages.length;
    pages.forEach(function (p, i) {
      p.ops.push({ k: 'r', x: M, y: top + 6, w: W - 2 * M, h: 0.5, c: COL.light });
      foot.forEach(function (ln, k) { p.ops.push({ k: 't', f: 's', s: 6.8, x: M, y: top + 16 + k * 8.4, c: COL.gray, str: ln }); });
      p.ops.push({ k: 't', f: 's', s: 6.8, x: W - M, y: top + 16, c: COL.gray, str: 'Page ' + (i + 1) + ' of ' + total, right: true });
    });
  }

  /* ---------- two-column lists ---------- */
  function layout(spec, size) {
    var paper = PAPERS[spec.paper] || PAPERS.a4, W = paper[0], H = paper[1];
    var M = 34, gut = 16, cols = 2, colW = (W - 2 * M - gut) / cols;
    var LH = 1.27, bodyLH = size * LH, indent = size * 1.1;
    var MAIN = spec.color ? rgb(spec.color) : COL.green;
    var foot = footLines(spec, W - 2 * M), footH = 14 + foot.length * 8.4, bottom = H - M + 8 - footH;
    var pages = [], page = null, y = 0, col = 0, chapterOf = [];
    var blank = !!spec.blank;

    function newPage(ch, first) {
      page = { ops: [], ch: ch, first: first };
      pages.push(page);
      var top = M;
      if (first) {
        var hs = 17;
        page.ops.push({ k: 't', f: 'h', s: 7.2, x: M, y: top + 6, c: COL.pink, str: ch.kicker.toUpperCase() });
        // title may be long: wrap it into the left 70% of the width
        var tl = wrap2(ch.title, 'h', hs, (W - 2 * M) * 0.68), ty = top + 6 + 4 + hs * 0.95;
        tl.forEach(function (ln, i) { page.ops.push({ k: 't', f: 'h', s: hs, x: M, y: ty + i * hs * 1.1, c: MAIN, str: ln }); });
        var srcLines = (ch.source || []).slice();
        if (blank && ch.idx === 0 || blank && spec.worksheetName) srcLines.push('Name ____________________  Date ________');
        srcLines.forEach(function (ln, i) { page.ops.push({ k: 't', f: 's', s: 7, x: W - M, y: top + 6 + i * 9.5, c: COL.gray, str: ln, right: true }); });
        var hy = Math.max(ty + (tl.length - 1) * hs * 1.1, top + 6 + srcLines.length * 9.5) + 7;
        page.ops.push({ k: 'r', x: M, y: hy, w: W - 2 * M, h: 1.2, c: MAIN });
        y = hy + 10;
      } else {
        page.ops.push({ k: 't', f: 's', s: 7, x: M, y: top + 5, c: COL.gray, str: ch.running });
        page.ops.push({ k: 'r', x: M, y: top + 9, w: W - 2 * M, h: 0.5, c: COL.light });
        y = top + 20;
      }
      col = 0; page.colTop = y;
    }
    function wrap2(s, f, sz, maxW) {
      var words = clean(s).split(/\s+/), lines = [], cur = '';
      words.forEach(function (w) {
        var t = cur ? cur + ' ' + w : w;
        if (cur && width(f, t, sz) > maxW) { lines.push(cur); cur = w; } else cur = t;
      });
      if (cur) lines.push(cur);
      return lines;
    }
    function colX() { return M + col * (colW + gut); }
    function advance(ch) {
      if (col + 1 < cols) { col++; y = page.colTop; }
      else { newPage(ch, false); }
    }
    function room(h) { return y + h <= bottom + 0.01; }

    (spec.chapters || []).forEach(function (ch, ci) {
      ch.idx = ci;
      newPage(ch, true);
      ch.topics.forEach(function (tp) {
        if (tp.newCol && col === 0) advance(ch);   // a list cut in two halves, one for each column
        var hSize = size * 1.06, boxW = tp.box ? hSize * 1.27 : 0;
        // long headings wrap within the column (one line, as before, for short ones)
        var hl = wrap2(tp.topic, 'h', hSize, colW - boxW), hLead = hSize * 1.15, hExtra = (hl.length - 1) * hLead;
        var hH = hSize * 1.25 + 4 + hExtra;
        var itemLines = tp.items.map(function (it) { return wrap(it, size, colW - indent); });
        var first = itemLines[0] ? itemLines[0].length * bodyLH : 0;
        if (!room(hH + Math.min(first, bodyLH * 2) + 2)) advance(ch);
        // heading
        var hx = colX();
        if (tp.box) {
          // an empty tick box before the heading (checklists): four thin rules
          var bs = hSize * 0.82, bx = hx, byy = y + hSize * 0.2, t = 0.6;
          [[bx, byy, bs, t], [bx, byy + bs - t, bs, t], [bx, byy, t, bs], [bx + bs - t, byy, t, bs]].forEach(function (r) { page.ops.push({ k: 'r', x: r[0], y: r[1], w: r[2], h: r[3], c: COL.ink }); });
          hx += boxW;
        }
        hl.forEach(function (ln, li) { page.ops.push({ k: 't', f: 'h', s: hSize, x: hx, y: y + hSize + li * hLead, c: MAIN, str: ln }); });
        page.ops.push({ k: 'r', x: colX(), y: y + hSize + hExtra + 2.6, w: colW, h: 0.6, c: COL.amber });
        y += hH + 1;
        itemLines.forEach(function (lines, ii) {
          var h = lines.length * bodyLH + size * 0.2;
          // keep short items whole; split long ones
          if (!room(h) && (lines.length <= 5 || !room(bodyLH * 2))) advance(ch);
          lines.forEach(function (ln, li) {
            if (!room(bodyLH)) advance(ch);
            var x = colX() + indent, by = y + size * 0.98;
            if (li === 0) page.ops.push({ k: 't', f: 'b', s: size, x: colX() + indent * 0.2, y: by, c: COL.amber, str: '•' });
            ln.forEach(function (w) {
              x += w.dx;
              if (blank && w.f === 'b') {
                page.ops.push({ k: 'r', x: x, y: by + 1.3, w: w.w, h: 0.6, c: COL.ink });
              } else page.ops.push({ k: 't', f: w.f, s: size, x: x, y: by, c: COL.ink, str: w.t });
              x += w.w;
            });
            y += bodyLH;
          });
          y += size * 0.2;
        });
        y += size * 0.55;
      });
    });
    addFooters(pages, foot, M, W, H, footH);
    return { pages: pages, W: W, H: H, count: pages.length };
  }

  /* ---------- one-column sheets ----------
     Any text may be a pair [first, second]: the second language is printed smaller and grey under the first.
     Blocks: {t:'h',x} {t:'p',x,b,c} {t:'field',label,value,lines} {t:'list',label,values,n} {t:'checks',label,items:[{x,on}]}
             {t:'table',label,cols:[{x,w,center}],rows:[[text]],minH} {t:'items',items:[{h,d,c}],num} {t:'box',h,x,lines,c} {t:'two',a,b} {t:'tick',x,on,sub:[text]} {t:'gap',h} */
  function layoutDoc(spec, size) {
    var paper = PAPERS[spec.paper] || PAPERS.a4, W = paper[0], H = paper[1], M = 40, CW = W - 2 * M;
    var MAIN = spec.color ? rgb(spec.color) : COL.green, TINT = MAIN.map(function (v) { return Math.round((1 - (1 - v) * 0.09) * 1000) / 1000; });
    var foot = footLines(spec, CW), footH = 14 + foot.length * 8.4, bottom = H - M + 8 - footH;
    var pages = [], page = null, y = 0, LH = 1.32, units = [];
    function pair(x) { return Array.isArray(x) ? x : [x]; }
    function has(x) { return pair(x).some(function (s) { return s != null && String(s) !== ''; }); }
    /* text -> {h, draw(x, y)}: first language in font f, second smaller and grey */
    function text(x, w, o) {
      o = o || {};
      var rows = [], h = 0, sz = o.s || size;
      pair(x).forEach(function (s, i) {
        if (s == null || s === '') return;
        var z = i ? Math.min(sz * 0.92, size * 0.95) : sz, f = i ? 'i' : (o.f || 'r');
        wrapPlain(s, f, z, w).forEach(function (ln) { rows.push({ y: h + z * 0.98, s: z, f: f, str: ln, c: i ? COL.gray : (o.c || COL.ink) }); h += z * (o.lh || LH); });
      });
      return { h: h, draw: function (x0, y0) { rows.forEach(function (r) { page.ops.push({ k: 't', f: r.f, s: r.s, x: o.center ? x0 + (w - width(r.f, r.str, r.s)) / 2 : x0, y: y0 + r.y, c: r.c, str: r.str }); }); } };
    }
    function rect(x, y0, w, h, c) { page.ops.push({ k: 'r', x: x, y: y0, w: w, h: h, c: c }); }
    function frame(x, y0, w, h, c, t) { t = t || 0.6; rect(x, y0, w, t, c); rect(x, y0 + h - t, w, t, c); rect(x, y0, t, h, c); rect(x + w - t, y0, t, h, c); }
    function add(h, draw, keep, head) { units.push({ h: h, draw: draw, keep: keep, head: head }); }   // keep = stays with the next unit
    function label(x) { if (!has(x)) return; var tx = text(x, CW, { f: 'b', c: MAIN }); add(tx.h + 3, function (yy) { tx.draw(M, yy); }, true); }
    function gap(h) { add(h, function () {}, false); units[units.length - 1].gap = true; }
    var writeH = size * 2.15;   // room for handwriting

    /* title block */
    (function () {
      var kick = spec.kicker ? text(spec.kicker, CW, { f: 'h', s: 7.6, c: COL.pink }) : null;
      var ti = text(spec.heading, CW, { f: 'h', s: size * 1.75, c: MAIN, lh: 1.16 }), le = has(spec.lead) ? text(spec.lead, CW, {}) : null;
      add((kick ? kick.h + 2 : 0) + ti.h + (le ? le.h + 3 : 0) + 12, function (yy) {
        if (kick) { kick.draw(M, yy); yy += kick.h + 2; }
        ti.draw(M, yy); yy += ti.h + 3;
        if (le) { le.draw(M, yy); yy += le.h + 2; }
        rect(M, yy + 1, CW, 1.2, MAIN);
      }, true);
    })();

    (spec.blocks || []).forEach(function (b) {
      if (b.t === 'gap') return gap(b.h || size);
      if (b.t === 'h') {
        var hx = text(b.x, CW, { f: 'h', s: size * 1.12, c: MAIN });
        gap(size * 0.35);
        return add(hx.h + 5, function (yy) { hx.draw(M, yy); rect(M, yy + hx.h + 1, CW, 0.6, COL.amber); }, true);
      }
      if (b.t === 'p') {
        pair(b.x).forEach(function (s, i, all) {
          if (!s) return;
          var z = i ? size * 0.92 : size, f = i ? 'i' : (b.b ? 'b' : 'r');
          wrapPlain(s, f, z, CW).forEach(function (ln) { var tx = text(ln, CW + 40, { f: f, s: z, c: i ? COL.gray : COL.ink }); add(tx.h, function (yy) { tx.draw(M, yy); }); });
        });
        return gap(size * 0.4);
      }
      if (b.t === 'field') {
        label(b.label);
        if (has(b.value)) {
          var vx = wrapPlain(pair(b.value).join('\n'), 'r', size, CW - 14);
          vx.forEach(function (ln, i) { var tx = text(ln || ' ', CW, {}); add(size * LH + (i ? 0 : 1), function (yy) { rect(M, yy, 1.6, size * LH + 1, COL.amber); tx.draw(M + 9, yy); }); });
          return gap(size * 0.75);
        }
        for (var n = 0; n < (b.lines || 1); n++) add(writeH, function (yy) { rect(M, yy + writeH - 4, CW, 0.6, COL.light); }, n < (b.lines || 1) - 1);
        return gap(size * 0.6);
      }
      if (b.t === 'list') {
        label(b.label);
        for (var q = 0; q < b.n; q++) (function (v, k) {
          var tx = v ? text(v, CW - 24, {}) : null, h = tx ? tx.h + 5 : writeH;
          add(h, function (yy) {
            var ny = tx ? yy + size * 0.98 : yy + writeH - 7;
            page.ops.push({ k: 't', f: 'b', s: size, x: M + 2, y: ny, c: MAIN, str: (k + 1) + '.' });
            if (tx) tx.draw(M + 22, yy); else rect(M + 22, yy + writeH - 4, CW - 22, 0.6, COL.light);
          });
        })(b.values && b.values[q], q);
        return gap(size * 0.6);
      }
      if (b.t === 'checks') {
        label(b.label);
        var cw2 = (CW - 14) / 2, bs = size * 0.95;
        for (var c = 0; c < b.items.length; c += 2) (function (two) {
          var tx = two.map(function (it) { return text(it.x, cw2 - bs - 8, { f: it.on ? 'b' : 'r' }); }), h = Math.max.apply(null, tx.map(function (z) { return z.h; })) + 5;
          add(h, function (yy) {
            two.forEach(function (it, k) {
              var x = M + k * (cw2 + 14);
              frame(x, yy + size * 0.15, bs, bs, COL.ink, 0.7);
              if (it.on) page.ops.push({ k: 't', f: 's', s: size * 1.15, x: x + bs * 0.08, y: yy + size * 0.98, c: MAIN, str: '✓' });
              tx[k].draw(x + bs + 7, yy);
            });
          });
        })(b.items.slice(c, c + 2));
        return gap(size * 0.6);
      }
      if (b.t === 'table') {
        label(b.label);
        var tot = b.cols.reduce(function (a, z) { return a + (z.w || 1); }, 0), ws = b.cols.map(function (z) { return CW * (z.w || 1) / tot; }), pad = 5;
        var row = function (cells, headRow) {
          var tx = cells.map(function (z, k) { return has(z) ? text(z, ws[k] - 2 * pad, { f: headRow || (b.boldFirst && !k) ? 'b' : 'r', s: size * (headRow ? 0.88 : 0.95), center: b.cols[k].center, c: headRow ? MAIN : COL.ink }) : null; });
          var h = Math.max(headRow ? 0 : (b.minH || size * 1.9), Math.max.apply(null, tx.map(function (z) { return z ? z.h : 0; })) + 8);
          return { h: h, draw: function (yy) {
            var x = M;
            if (headRow) rect(M, yy, CW, h, TINT);
            tx.forEach(function (z, k) { if (z) z.draw(x + pad, yy + 4); frame(x, yy, ws[k] + 0.5, h + 0.5, COL.light, 0.5); x += ws[k]; });
          } };
        };
        var hd = row(b.cols.map(function (z) { return z.x; }), true);
        add(hd.h, hd.draw, true);
        b.rows.forEach(function (r) { var z = row(r); add(z.h, z.draw, false, hd); });
        return gap(size * 0.9);
      }
      if (b.t === 'items') {
        b.items.forEach(function (it, k) {
          var col = it.c ? rgb(it.c) : MAIN, ind = b.num ? 22 : 11;
          var a = text(it.h, CW - ind, { f: 'b' }), d = has(it.d) ? text(it.d, CW - ind, {}) : null, h = a.h + (d ? d.h : 0);
          add(h + size * 0.45, function (yy) {
            if (b.num) page.ops.push({ k: 't', f: 'h', s: size, x: M + 2, y: yy + size * 0.98, c: MAIN, str: (k + 1) + '.' });
            else rect(M, yy + 1, 2.4, h - 1, col);
            a.draw(M + ind, yy); if (d) d.draw(M + ind, yy + a.h);
          });
        });
        return gap(size * 0.25);
      }
      if (b.t === 'tick') {   // one line to tick off, with small lines under it
        var tk = text(b.x, CW - 24, { f: 'b' }), sb = (b.sub || []).map(function (z) { return text(z, CW - 24, { s: size * 0.95 }); }), tq = size * 0.95;
        var hh = tk.h + sb.reduce(function (n, z) { return n + z.h; }, 0) + size * 0.7;
        return add(hh, function (yy) {
          frame(M, yy + size * 0.15, tq, tq, COL.ink, 0.7);
          if (b.on) page.ops.push({ k: 't', f: 's', s: size * 1.15, x: M + tq * 0.08, y: yy + size * 0.98, c: MAIN, str: '✓' });
          tk.draw(M + 22, yy); yy += tk.h;
          sb.forEach(function (z) { z.draw(M + 22, yy); yy += z.h; });
        });
      }
      if (b.t === 'box') {
        var bh = has(b.h) ? text(b.h, CW - 24, { f: 'h', c: MAIN }) : null, bx = has(b.x) ? text(b.x, CW - 24, {}) : null, wl = b.lines || 0;
        var tall = (bh ? bh.h + 2 : 0) + (bx ? bx.h : 0) + wl * writeH + 14;
        gap(size * 0.4);
        add(tall, function (yy) {
          rect(M, yy, CW, tall, TINT); rect(M, yy, 3, tall, MAIN); yy += 7;
          if (bh) { bh.draw(M + 14, yy); yy += bh.h + 2; }
          if (bx) { bx.draw(M + 14, yy); yy += bx.h; }
          for (var l = 0; l < wl; l++) rect(M + 14, yy + (l + 1) * writeH - 4, CW - 24, 0.6, COL.light);
        });
        return gap(size * 0.7);
      }
      if (b.t === 'two') {
        var half = (CW - 20) / 2, ta = text(b.a, half, { f: 'b', s: size * 0.9 }), tb = text(b.b, half, { f: 'b', s: size * 0.9 }), th = Math.max(ta.h, tb.h);
        add(th + writeH * 0.85, function (yy) { ta.draw(M, yy); tb.draw(M + half + 20, yy); [M, M + half + 20].forEach(function (x) { rect(x, yy + th + writeH * 0.85 - 4, half, 0.6, COL.light); }); });
        return gap(size * 0.5);
      }
    });

    function newPage() {
      page = { ops: [] }; pages.push(page); y = M;
      if (pages.length > 1) { page.ops.push({ k: 't', f: 's', s: 7, x: M, y: y + 5, c: COL.gray, str: wrapPlain(pair(spec.heading)[0], 's', 7, CW)[0] }); rect(M, y + 9, CW, 0.5, COL.light); y += 18; }
    }
    newPage();
    units.forEach(function (u, i) {
      var need = u.h, k = i;
      while (units[k].keep && units[k + 1]) { k++; need += units[k].h; }
      if (y + need > bottom && !(pages.length === 1 && y === M)) {
        if (u.gap) return;                                   // no blank space at the top of a page
        if (!(u.keep && y + u.h <= bottom && need > bottom - M)) { newPage(); if (u.head) { u.head.draw(y); y += u.head.h; } }
      }
      u.draw(y); y += u.h;
    });
    addFooters(pages, foot, M, W, H, footH);
    return { pages: pages, W: W, H: H, count: pages.length };
  }

  /* pick the largest type size (down to a floor) that fits within maxPages */
  function plan(spec) {
    if (spec.blocks) {   // sheets: 11 pt, down to 10 pt if that saves a page (spec.maxPages)
      var sizes = spec.maxPages ? [11, 10.7, 10.4, 10.2, 10] : [spec.fontSize || 10.5], d;
      for (var q = 0; q < sizes.length; q++) { d = layoutDoc(spec, sizes[q]); d.size = sizes[q]; d.ok = !spec.maxPages || d.count <= spec.maxPages; if (d.ok) return d; }
      d = layoutDoc(spec, 11); d.size = 11; d.ok = false; return d;
    }
    var minPt = spec.minPt || 6.5, maxPt = spec.maxPt || 10.5, fixed = spec.fontSize;
    if (fixed) { var one = layout(spec, fixed); one.size = fixed; one.ok = !spec.maxPages || one.count <= spec.maxPages; return one; }
    var lo = minPt, hi = maxPt, best = null, r;
    r = layout(spec, hi);
    if (!spec.maxPages || r.count <= spec.maxPages) { r.size = hi; r.ok = true; return r; }
    r = layout(spec, lo);
    if (r.count > spec.maxPages) { r.size = lo; r.ok = false; return r; }
    best = r; best.size = lo;
    for (var k = 0; k < 12; k++) {
      var mid = (lo + hi) / 2, t = layout(spec, mid);
      if (t.count <= spec.maxPages) { lo = mid; best = t; best.size = mid; } else hi = mid;
    }
    var sz = Math.floor(best.size * 20) / 20;
    var fin = layout(spec, sz);
    if (fin.count > spec.maxPages) fin = best; else fin.size = sz;
    fin.ok = true;
    return fin;
  }

  /* ---------- PDF writer ---------- */
  function b64bytes(b) { var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function hex4(n) { return ('0000' + n.toString(16)).slice(-4).toUpperCase(); }
  function num(n) { return (Math.round(n * 100) / 100).toString(); }
  function utf16hex(s) { var h = 'FEFF'; for (var i = 0; i < s.length; i++) h += hex4(s.charCodeAt(i)); return '<' + h + '>'; }

  function maybeDeflate(bytes) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve({ bytes: bytes, flate: false });
    try {
      var cs = new CompressionStream('deflate');
      var out = new Response(new Blob([bytes]).stream().pipeThrough(cs)).arrayBuffer();
      return out.then(function (b) { return { bytes: new Uint8Array(b), flate: true }; }, function () { return { bytes: bytes, flate: false }; });
    } catch (e) { return Promise.resolve({ bytes: bytes, flate: false }); }
  }

  function write(spec, pl) {
    var F = fonts(), keys = ['r', 'b', 'i', 'h', 's'];
    var used = {};  // font -> {gid: cp}
    keys.forEach(function (k) { used[k] = {}; });
    function glyphs(f, str) {
      var m = F[f].map, h = '';
      for (var i = 0; i < str.length; i++) {
        var cp = str.charCodeAt(i), e = m[cp] || m[63];
        h += hex4(e ? e[0] : 0); if (e) used[f][e[0]] = m[cp] ? cp : 63;
      }
      return h;
    }
    var pageStreams = pl.pages.map(function (p) {
      var s = '';
      p.ops.forEach(function (o) {
        if (o.k === 'r') {
          s += o.c[0] + ' ' + o.c[1] + ' ' + o.c[2] + ' rg ' + num(o.x) + ' ' + num(pl.H - o.y - o.h) + ' ' + num(o.w) + ' ' + num(o.h) + ' re f\n';
        } else {
          var x = o.x;
          if (o.right) x = o.x - width(o.f, o.str, o.s);
          s += 'BT /' + o.f.toUpperCase() + ' ' + num(o.s) + ' Tf ' + o.c[0] + ' ' + o.c[1] + ' ' + o.c[2] + ' rg ' + num(x) + ' ' + num(pl.H - o.y) + ' Td <' + glyphs(o.f, o.str) + '> Tj ET\n';
        }
      });
      return s;
    });
    var enc = new TextEncoder();
    var jobs = pageStreams.map(function (s) { return maybeDeflate(enc.encode(s)); });
    var fontJobs = keys.map(function (k) { return maybeDeflate(b64bytes(F[k].ttf)); });
    return Promise.all([Promise.all(jobs), Promise.all(fontJobs)]).then(function (res) {
      var pageData = res[0], fontData = res[1];
      var chunks = [], offsets = [], pos = 0, objCount = 0;
      function push(x) { var b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); pos += b.length; }
      function begin(n) { offsets[n] = pos; push(n + ' 0 obj\n'); }
      // object numbering: 1 catalog, 2 pages, 3 info, then fonts (5 each), then pages (2 each)
      var FBASE = 4, fontObj = {};
      keys.forEach(function (k, i) { fontObj[k] = FBASE + i * 5; });
      var PBASE = FBASE + keys.length * 5, n = pl.pages.length;
      objCount = PBASE + n * 2 - 1;
      push('%PDF-1.5\n%\xE2\xE3\xCF\xD3\n');
      begin(1); push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
      var kids = []; for (var i = 0; i < n; i++) kids.push((PBASE + i * 2) + ' 0 R');
      begin(2); push('<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>\nendobj\n');
      var d = new Date(), pad = function (v) { return ('0' + v).slice(-2); };
      var stamp = 'D:' + d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
      begin(3); push('<< /Title ' + utf16hex(spec.title || 'Handout') + ' /Author (Isabella Navarro, MD) /Creator (' + String(spec.app || 'Study app').replace(/[()\\\\]/g, '') + ') /CreationDate (' + stamp + ') >>\nendobj\n');
      keys.forEach(function (k, fi) {
        var o = fontObj[k], f = F[k], fd = fontData[fi];
        var base = 'ABCDEF+DejaVu' + k.toUpperCase();
        var ws = '', gids = Object.keys(used[k]).map(Number).sort(function (a, b) { return a - b; });
        gids.forEach(function (g) { var cp = used[k][g]; ws += g + ' [' + cw(k, cp) + '] '; });
        begin(o); push('<< /Type /Font /Subtype /Type0 /BaseFont /' + base + ' /Encoding /Identity-H /DescendantFonts [' + (o + 1) + ' 0 R] /ToUnicode ' + (o + 4) + ' 0 R >>\nendobj\n');
        begin(o + 1); push('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /' + base + ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ' + (o + 2) + ' 0 R /CIDToGIDMap /Identity /DW 500 /W [' + ws + '] >>\nendobj\n');
        begin(o + 2); push('<< /Type /FontDescriptor /FontName /' + base + ' /Flags 4 /FontBBox [' + f.bbox.join(' ') + '] /ItalicAngle ' + (k === 'i' ? -11 : 0) + ' /Ascent ' + f.asc + ' /Descent ' + f.desc + ' /CapHeight 729 /StemV 80 /FontFile2 ' + (o + 3) + ' 0 R >>\nendobj\n');
        begin(o + 3); push('<< /Length ' + fd.bytes.length + (fd.flate ? ' /Filter /FlateDecode' : '') + ' /Length1 ' + b64bytes(f.ttf).length + ' >>\nstream\n'); push(fd.bytes); push('\nendstream\nendobj\n');
        var cm = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n';
        for (var a = 0; a < gids.length; a += 100) {
          var part = gids.slice(a, a + 100);
          cm += part.length + ' beginbfchar\n' + part.map(function (g) { return '<' + hex4(g) + '> <' + hex4(used[k][g]) + '>'; }).join('\n') + '\nendbfchar\n';
        }
        cm += 'endcmap CMapName currentdict /CMap defineresource pop end end';
        begin(o + 4); push('<< /Length ' + cm.length + ' >>\nstream\n' + cm + '\nendstream\nendobj\n');
      });
      var fontRes = keys.map(function (k) { return '/' + k.toUpperCase() + ' ' + fontObj[k] + ' 0 R'; }).join(' ');
      pl.pages.forEach(function (p, i) {
        var po = PBASE + i * 2, pd = pageData[i];
        begin(po); push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(pl.W) + ' ' + num(pl.H) + '] /Resources << /Font << ' + fontRes + ' >> >> /Contents ' + (po + 1) + ' 0 R >>\nendobj\n');
        begin(po + 1); push('<< /Length ' + pd.bytes.length + (pd.flate ? ' /Filter /FlateDecode' : '') + ' >>\nstream\n'); push(pd.bytes); push('\nendstream\nendobj\n');
      });
      var xref = pos;
      var x = 'xref\n0 ' + (objCount + 1) + '\n0000000000 65535 f \n';
      for (var j = 1; j <= objCount; j++) x += ('0000000000' + offsets[j]).slice(-10) + ' 00000 n \n';
      push(x + 'trailer\n<< /Size ' + (objCount + 1) + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
      return new Blob(chunks, { type: 'application/pdf' });
    });
  }

  function generate(spec) {
    var pl = plan(spec);
    return write(spec, pl).then(function (blob) { return { blob: blob, pages: pl.count, size: pl.size }; });
  }
  function save(blob, filename) {
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); }, 0);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  /* Phones and tablets: the share sheet (Save to Files, AirPrint, Messages). Computers: a download.
     Resolves to 'shared', 'cancelled', 'saved', or a function when the share sheet needs a tap of its own. */
  function deliver(blob, filename) {
    var file = null, touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    try { file = new File([blob], filename, { type: 'application/pdf' }); } catch (e) { /* old browser */ }
    if (!touch || !file || !navigator.canShare || !navigator.canShare({ files: [file] })) { save(blob, filename); return Promise.resolve('saved'); }
    function share() {
      return navigator.share({ files: [file], title: filename }).then(function () { return 'shared'; }, function (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
        if (e && e.name === 'NotAllowedError') return share;
        save(blob, filename); return 'saved';
      });
    }
    return share();
  }

  window.SP_PDF = { plan: plan, generate: generate, save: save, deliver: deliver, layout: layout };
})();
