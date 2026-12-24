/* Read aloud. This file only turns this app’s chapters and high-yield points into plain text. The player is the shared one at
   https://isaymotion.github.io/isabella-voice/voice.js (same for every app), loaded from here so that a slow or missing player
   never holds up the app; without it there are simply no Listen buttons. It uses the voice built into the device. */
(function () {
  'use strict';
  var A = window.SP && window.SP._app;
  if (!A) return;
  var plain = A.plain;
  /* One line for the voice: no markup or page references, and no full stop inside a word, a number or a closing quote, because the
     player cuts sentences there and would run the words before it together. */
  function dot(s) {
    s = plain(s).replace(/\s*\((?:see )?pp?\. ?[\d–, -]+\)/g, "").replace(/\bp\. ?(?=\d)/g, "page ").replace(/\b([ap])\.m\./g, "$1m").trim();
    if (s && !/[.!?:][”’")\]]*$/.test(s)) s += ".";
    return s.replace(/([.!?;])([’”")\]]+)(?=\s|$)/g, "$2$1").replace(/(\d)\.(?=\d)/g, "$1 point ").replace(/[.!?;](?=[^\s.!?;])/g, " ");
  }
  function add(t, id, title, items) { items = items.map(dot).filter(Boolean); if (items.length) t.sections.push({ id: id, title: title, items: items }); }
  function highYield() {
    var t = { key: "all/high-yield", title: "High-yield points", sections: [] };
    A.CH.forEach(function (c) { add(t, "ch" + c.n, A.chTitle(c), A.hy(c).map(function (h) { return h.text; })); });
    return t;
  }
  function notes(t, list, pre) { list.forEach(function (s, i) { add(t, pre + (i + 1), s.h, s.points); }); }
  function track(key) {   // "all/high-yield", "ch3/guide", or "ch5/assessment" for an in-depth part
    if (key === 'all/high-yield') return highYield();
    var m = /^ch(\d+)\/(.+)$/.exec(key), c = m && A.chOf(m[1]); if (!c) return null;
    if (m[2] === 'guide') {
      var t = { key: key, title: A.chTitle(c), sections: [] };
      add(t, 'high-yield', 'High-yield', A.hy(c).map(function (h) { return h.text; }));
      notes(t, c.notes, 'n-');
      return t;
    }
    var s = A.subsOf(c.n).filter(function (x) { return x.id === m[2]; })[0]; if (!s) return null;
    var d = { key: key, title: s.title, sections: [] };
    add(d, 'summary', s.title, [s.summary]);
    notes(d, s.sections, 's-');
    (s.interventions || []).forEach(function (x, i) { add(d, 'iv-' + (i + 1), x.name, x.steps); });
    add(d, 'watch', 'Watch for', s.pitfalls || []);
    return d;
  }
  A.voiceTrack = track;   // used by the checks
  if (window.IsabellaVoice) return start(window.IsabellaVoice);
  var tagV = document.createElement('script');
  tagV.src = 'https://isaymotion.github.io/isabella-voice/voice.js';
  tagV.onload = function () { if (window.IsabellaVoice) start(window.IsabellaVoice); };
  document.head.appendChild(tagV);

  function start(V) {
    var cur = {};
    V.init({ app: A.voiceApp, get: A.store.get, set: A.store.set, tabbar: '.tabbar' });
    var ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15 9a4.2 4.2 0 0 1 0 6M17.6 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';
    function label(key) { return cur.key !== key ? 'Listen' : cur.playing ? 'Pause' : 'Resume'; }
    A.listenHTML = function (key) { return '<button type="button" class="btn listen-btn" data-listen="' + A.esc(key) + '">' + ICON + '<span>' + label(key) + '</span></button>'; };
    document.addEventListener('isabellavoice', function (e) {
      cur = e.detail;
      document.querySelectorAll('[data-listen]').forEach(function (b) { var l = label(b.getAttribute('data-listen')), s = b.querySelector('span'); if (s.textContent !== l) s.textContent = l; });
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-listen]'), t = b && track(b.getAttribute('data-listen'));
      if (t) V.toggle(t);
      if (e.target.closest('[data-more="voice"]')) setTimeout(V.settings, 0);
    });
    window.addEventListener('hashchange', function () { if (V.state().key && /^#\/c\/[^\/]+\/present/.test(location.hash)) V.close(); });   // nothing reads aloud over a talk
    document.querySelectorAll('[data-listen-slot]').forEach(function (s) { s.innerHTML = A.listenHTML(s.getAttribute('data-listen-slot')); });
    A.buildNav();   // the first page and the menu were drawn before the player was in
  }
})();
