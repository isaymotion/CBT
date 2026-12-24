/* CBT Trainer - app shell: router, menu, search, theme, text size, language, backup, What's new.
   Plain ES5 in one IIFE, no build step. To add a screen: add one entry to VIEWS and one to NAV
   (see "APP VIEWS" below). Patterns come from the isaymotion Companion apps (Stahl / DSMVapp),
   MSEtrainer and sheatrainer. */
(function () {
  'use strict';

  /* ===== Storage (try/catch so the app works with storage blocked) ===== */
  var PREFIX = 'ct:v1:';
  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(PREFIX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem(PREFIX + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ }
    },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) {} }
  };

  /* ===== Key migration (for restyled apps whose storage PREFIX changed, so saved progress survives).
     map = { 'old:prefix:': 'sub-prefix' | function (rest, oldKey) { return 'new-suffix'; } }.
     Every localStorage key starting with an old prefix is copied under PREFIX, then the old key is removed.
     A string value is put in front of the rest of the key ('' just swaps the prefix); a function returns the new
     suffix (a falsy result skips that key). An existing key under PREFIX is never overwritten. ===== */
  function migrateKeys(map) {
    try {
      if (!map || typeof map !== 'object') return;
      var keys = [], i;
      for (i = 0; i < localStorage.length; i++) { var k0 = localStorage.key(i); if (k0) keys.push(k0); }
      Object.keys(map).forEach(function (oldP) {
        if (!oldP) return;
        var to = map[oldP], growing = PREFIX.indexOf(oldP) === 0;   // new prefix extends the old one: do not re-migrate
        keys.forEach(function (k) {
          if (k.indexOf(oldP) !== 0) return;
          if (growing && k.indexOf(PREFIX) === 0) return;
          var rest = k.slice(oldP.length), suffix = typeof to === 'function' ? to(rest, k) : (typeof to === 'string' ? to + rest : null);
          if (typeof suffix !== 'string' || !suffix) return;
          var nk = PREFIX + suffix;
          if (nk === k) return;
          try {
            if (localStorage.getItem(nk) == null) localStorage.setItem(nk, localStorage.getItem(k));
            localStorage.removeItem(k);
          } catch (e) { /* leave the old key in place */ }
        });
      });
    } catch (e) { /* storage unavailable */ }
  }
  if (window.MIGRATE_KEYS) migrateKeys(window.MIGRATE_KEYS);

  var META = window.APP_META || {};
  var CHANGELOG = window.APP_CHANGELOG || [];
  var ATTRIBUTION = META.attribution || '';
  var APP_NAME = META.name || document.title;
  var APP_LINKS = window.APP_LINKS || [];

  /* ===== Language: 'en' (default) or 'tl' (Tagalog). Shell UI strings live in data/strings.js. ===== */
  var STRINGS = window.STRINGS || {};
  var lang = store.get('lang', 'en') === 'tl' ? 'tl' : 'en';
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function t(key) {
    var s = STRINGS[lang] && has(STRINGS[lang], key) ? STRINGS[lang][key] : null;
    if (typeof s !== 'string' || !s) s = STRINGS.en && has(STRINGS.en, key) ? STRINGS.en[key] : null;
    return typeof s === 'string' && s ? s : key;
  }
  function tf(key, vars) { return t(key).replace(/\{(\w+)\}/g, function (m, k) { return vars && has(vars, k) ? String(vars[k]) : m; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>'); }   // **bold** and [[key]] in strings
  function locale() { return lang === 'tl' ? 'fil' : undefined; }

  /* ===== Helpers ===== */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    if (!m) return String(iso);
    return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(locale(), { month: 'long', day: 'numeric', year: 'numeric' });
  }

  var main = document.getElementById('main');
  var sidenav = document.getElementById('sidenav');
  var backdrop = document.getElementById('nav-backdrop');
  var menuBtn = document.getElementById('menu-btn');
  var tabMenu = document.getElementById('tab-menu');
  var qInput = document.getElementById('q');
  var suggestBox = document.getElementById('suggest');

  /* ===== Icons (inline SVG, 24x24, stroke = currentColor). NAV items refer to these by key. ===== */
  var ICONS = {
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.4-1.2.9-1.2 1.8M12 16.8v.2"/>',
    home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
    news: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h6M9 16h6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    star: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
  };
  function icon(name, cls) {
    return '<svg class="' + (cls || 'nav-ico') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || ICONS.star) + '</svg>';
  }

  /* ===== NAV: one entry per screen. Builds the sidenav (grouped by `group`) and the home tiles.
     {label, href, icon, group}  Optional: tile:false (keep off the home grid), badge:'news' (unseen What's new count),
     tkey:'nav.x' (label comes from data/strings.js). The "Other apps" group is added after these from window.APP_LINKS. ===== */
  var NAV = [
    { label: 'Home', tkey: 'nav.home', href: '#/', icon: 'home', group: 'Start', tile: false },
    /* ===== add your screens' NAV entries here, e.g. { label: 'Birthdays', href: '#/birthdays', icon: 'calendar', group: 'Screens' }, ===== */
    { label: 'How to Use', href: '#/how-to-use', icon: 'help', group: 'App', tile: false },
    { label: 'What’s new', tkey: 'nav.whatsNew', href: '#/whats-new', icon: 'news', group: 'App', tile: false, badge: 'news' },
    { label: 'About', tkey: 'nav.about', href: '#/about', icon: 'info', group: 'App', tile: false }
  ];
  var NAV_GROUPS = { Start: 'nav.start', Screens: 'nav.screens', App: 'nav.app' };   // group name -> strings key
  function navLabel(n) { return n.tkey ? t(n.tkey) : n.label; }

  /* ===== Search index: fill with {title, text, href, kind}. Rebuild it from your own data if you like.
     The shell's own entries (What's new, About) are added by shellIndex() so they follow the language. ===== */
  var SEARCH_INDEX = [
    /* { title: 'Example', text: 'Words people might search for.', href: '#/example', kind: 'Screen' } */
  ];
  function shellIndex() {
    return [
      { title: t('nav.whatsNew'), text: t('search.newsText'), href: '#/whats-new', kind: t('nav.app') },
      { title: t('nav.about'), text: t('search.aboutText'), href: '#/about', kind: t('nav.app') }
    ];
  }

  /* ===== Theme: auto (match device) / light / dark. No data-theme attribute = match device. ===== */
  var THEME_ICONS = {
    auto: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    dark: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    light: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };
  var darkMQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  function getTheme() {
    var cur = store.get('theme', 'auto');
    return cur === 'light' || cur === 'dark' ? cur : 'auto';
  }
  function applyTheme(mode) {
    var root = document.documentElement;
    if (mode === 'light' || mode === 'dark') root.setAttribute('data-theme', mode); else root.removeAttribute('data-theme');
    var dark = mode === 'dark' || (mode !== 'light' && darkMQ && darkMQ.matches);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#0E1F20' : '#1C676E');
    var btn = document.getElementById('theme-btn');
    if (btn) {
      var label = tf('theme.label', { name: t('theme.' + mode) });
      btn.innerHTML = THEME_ICONS[mode];
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
    }
    var opts = document.querySelectorAll('[data-theme-opt]');
    for (var i = 0; i < opts.length; i++) opts[i].setAttribute('aria-pressed', opts[i].getAttribute('data-theme-opt') === mode ? 'true' : 'false');
    var radios = document.querySelectorAll('input[name="theme"],input[name="panelTheme"]');   // Theme segments: About page and Display panel
    for (var j = 0; j < radios.length; j++) radios[j].checked = radios[j].value === mode;
  }
  function setTheme(mode) {
    if (mode !== 'light' && mode !== 'dark') mode = 'auto';
    if (mode === 'auto') store.del('theme'); else store.set('theme', mode);
    applyTheme(mode);
  }
  applyTheme(getTheme());
  /* ===== Colour themes (js/skins.js, shared across the isaymotion apps) ===== */
  if (window.Skins) Skins.init({ get: function () { return store.get('skin', 'app'); }, set: function (v) { if (v === 'app') store.del('skin'); else store.set('skin', v); } });
  (function () {
    var btn = document.getElementById('theme-btn');
    if (btn) btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme') || 'auto';
      setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[cur]);
    });
    function onDeviceChange() { applyTheme(document.documentElement.getAttribute('data-theme') || 'auto'); }
    if (darkMQ) { if (darkMQ.addEventListener) darkMQ.addEventListener('change', onDeviceChange); else if (darkMQ.addListener) darkMQ.addListener(onDeviceChange); }
  })();

  /* ===== Header height -> --top ===== */
  function headerH() { var t = document.querySelector('.topbar'); return t ? t.offsetHeight : 64; }
  function setTopVar() { document.documentElement.style.setProperty('--top', headerH() + 'px'); }
  window.addEventListener('resize', setTopVar);
  setTopVar();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(setTopVar);

  /* ===== Section list placement (Aa panel): 'side' (default) or 'bar' ===== */
  function applySecNav() { if (store.get('secNav', 'side') === 'bar') document.documentElement.setAttribute('data-secnav', 'bar'); else document.documentElement.removeAttribute('data-secnav'); }
  applySecNav();

  /* ===== Text size (Aa panel) ===== */
  var TEXT_SIZES = [['90', 'textsize.smaller'], ['100', 'textsize.default'], ['112.5', 'textsize.larger'], ['125', 'textsize.largest']];   // [value, strings key]
  function syncSizeRadios(v) {   // the text-size segment on the About page
    var radios = document.querySelectorAll('input[name="aboutTextSize"]');
    for (var i = 0; i < radios.length; i++) radios[i].checked = radios[i].value === v;
  }
  function applyTextSize(v) {
    var ok = TEXT_SIZES.some(function (z) { return z[0] === v; });
    document.documentElement.style.fontSize = ok && v !== '100' ? v + '%' : '';
    setTopVar();
  }
  (function () {
    var btn = document.getElementById('textSizeBtn');
    if (!btn) return;
    var panel = document.createElement('div');
    panel.className = 'text-size-panel'; panel.id = 'textSizePanel'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', t('textsize.title'));
    document.body.appendChild(panel);
    function build() {
      var cur = String(store.get('textSize', '100'));
      var th = document.documentElement.getAttribute('data-theme') || 'auto';
      panel.setAttribute('aria-label', t('display.title'));
      panel.innerHTML = '<div class="sheet__grip" aria-hidden="true"></div><div class="sheet__head"><h2 class="sheet__title">' + esc(t('display.title')) + '</h2><button type="button" class="btn sheet__done" data-close-panel>' + esc(t('display.done')) + '</button></div>' +
        '<p class="text-size-panel__title">' + esc(t('textsize.title')) + '</p><div class="seg">' + TEXT_SIZES.map(function (z, i) {
        return '<label><input type="radio" name="textSize" value="' + z[0] + '"' + (cur === z[0] ? ' checked' : '') + '><span style="font-size:' + (0.82 + i * 0.1).toFixed(2) + 'rem">' + esc(t(z[1])) + '</span></label>';
      }).join('') + '</div>' +
        '<p class="text-size-panel__title">' + esc(t('theme.title')) + '</p><div class="seg">' + ['auto', 'light', 'dark'].map(function (m) {
        return '<label><input type="radio" name="panelTheme" value="' + m + '"' + (th === m ? ' checked' : '') + '><span>' + esc(t('theme.' + m)) + '</span></label>';
      }).join('') + '</div>' + secNavSeg() + (window.Skins ? Skins.pickerHTML(t('skin.title')) : '');
    }
    /* Section list (chapter notes): beside the text on wide landscape screens, or the drop-down bar. Offered only where the choice applies. */
    function secNavSeg() {
      if (!window.matchMedia || !window.matchMedia('(min-width:1000px) and (orientation:landscape),(min-width:1280px)').matches) return '';
      var sn = store.get('secNav', 'side') === 'bar' ? 'bar' : 'side';
      return '<p class="text-size-panel__title">' + esc(t('secnav.title')) + '</p><div class="seg">' + ['side', 'bar'].map(function (m) {
        return '<label><input type="radio" name="secNav" value="' + m + '"' + (sn === m ? ' checked' : '') + '><span>' + esc(t('secnav.' + m)) + '</span></label>';
      }).join('') + '</div>';
    }
    function open() { build(); panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); var f = panel.querySelector('input:checked'); if (f) f.focus(); }
    function close() { if (panel.hidden) return; panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) open(); else close(); });
    panel.addEventListener('click', function (e) { if (e.target.closest('[data-close-panel]')) { close(); btn.focus(); } });
    window.openDisplayPanel = function () { setTimeout(open, 0); };
    panel.addEventListener('change', function (e) {
      if (e.target.name === 'skin' && window.Skins) Skins.set(e.target.value);
      if (e.target.name === 'panelTheme') setTheme(e.target.value);
      if (e.target.name === 'secNav') { if (e.target.value === 'bar') store.set('secNav', 'bar'); else store.del('secNav'); applySecNav(); route({ keepScroll: true }); }
      if (e.target.name === 'textSize') { store.set('textSize', e.target.value); applyTextSize(e.target.value); syncSizeRadios(e.target.value); }
    });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target) && e.target !== btn && !btn.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); btn.focus(); } });
    window.addEventListener('hashchange', close);
  })();

  /* ===== In-app back/forward buttons (index-stamped history) ===== */
  var HIST_KEY = PREFIX + 'hist';
  var hist = (function () { try { return JSON.parse(sessionStorage.getItem(HIST_KEY)) || { cur: 0, max: 0 }; } catch (e) { return { cur: 0, max: 0 }; } })();
  function saveHist() { try { sessionStorage.setItem(HIST_KEY, JSON.stringify(hist)); } catch (e) {} }
  function stamp(i) { try { history.replaceState({ spIdx: i }, ''); } catch (e) {} }
  function syncHist() {
    var st = history.state;
    if (st && typeof st.spIdx === 'number') {
      hist.cur = st.spIdx;
      if (hist.cur > hist.max) hist.max = hist.cur;
    } else {
      hist.cur = hist.cur + 1;     // a new page: anything that was ahead is discarded
      hist.max = hist.cur;
      stamp(hist.cur);
    }
    saveHist(); paintHist();
  }
  function paintHist() {
    var b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd');
    if (b) b.disabled = hist.cur <= 0;
    if (f) f.disabled = hist.cur >= hist.max;
  }
  (function initHist() {
    var st = history.state;
    if (st && typeof st.spIdx === 'number') { hist.cur = st.spIdx; if (hist.max < hist.cur) hist.max = hist.cur; }
    else { hist = { cur: 0, max: 0 }; stamp(0); }
    saveHist(); paintHist();
    var b = document.getElementById('nav-back'), f = document.getElementById('nav-fwd');
    if (b) b.addEventListener('click', function () { if (!b.disabled) history.back(); });
    if (f) f.addEventListener('click', function () { if (!f.disabled) history.forward(); });
  })();

  /* Alt+Left / Alt+Right (ignores typing in fields and other modifiers) */
  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
    if (e.altKey && !typing && !e.ctrlKey && !e.metaKey && !e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      if (e.key === 'ArrowLeft') history.back(); else history.forward();
    }
  });

  /* ===== Scroll restoration (only on back/forward, not on ordinary link clicks) ===== */
  var scrollMemo = {}, scrollKey = location.hash || '#/', fromHistory = false, scrollPending = false;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('scroll', function () {
    if (scrollPending) return;
    scrollPending = true;
    setTimeout(function () { scrollPending = false; scrollMemo[scrollKey] = window.scrollY; }, 120);
  }, { passive: true });
  window.addEventListener('popstate', function (e) { fromHistory = !!(e.state && typeof e.state.spIdx === 'number'); });

  /* ===== Menu: docked sidebar on desktop, drawer on phones/tablets ===== */
  function isDrawerMode() { return window.matchMedia('(max-width: 1099px)').matches; }
  function setMenuExpanded(v) { [menuBtn, tabMenu].forEach(function (b) { if (b) b.setAttribute('aria-expanded', v ? 'true' : 'false'); }); }
  function openDrawer() {
    if (!isDrawerMode()) return;
    document.body.classList.add('drawer-open');
    backdrop.hidden = false;
    setMenuExpanded(true);
    var target = sidenav.querySelector('.sidenav__close');
    setTimeout(function () { if (target) target.focus(); }, 60);
  }
  function closeDrawer() {
    if (!document.body.classList.contains('drawer-open')) return;
    document.body.classList.remove('drawer-open');
    backdrop.hidden = true;
    setMenuExpanded(false);
  }
  if (menuBtn) menuBtn.addEventListener('click', function () { openDrawer(); });
  if (tabMenu) tabMenu.addEventListener('click', function () { if (document.body.classList.contains('drawer-open')) closeDrawer(); else openDrawer(); });
  document.getElementById('nav-close').addEventListener('click', function () { closeDrawer(); if (menuBtn) menuBtn.focus(); });
  backdrop.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) { closeDrawer(); if (menuBtn) menuBtn.focus(); } });
  sidenav.addEventListener('click', function (e) {
    var m = e.target.closest('[data-more]');
    if (!m) return;
    closeDrawer();
    if (m.getAttribute('data-more') === 'display' && window.openDisplayPanel) window.openDisplayPanel();
    if (m.getAttribute('data-more') === 'backup') { var bk = document.getElementById('backup'); if (bk) bk.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });
  sidenav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });
  /* ---------- Sidebar button: three views on iPad and desktop ----------
     Wide screens (sidebar docked, 1100px and up): sidebar shown -> sidebar hidden -> full screen -> shown.
     Tablets (721-1099px, where the sidebar is a drawer): normal -> full screen -> normal.
     Full screen hides the top bar, sidebar, bottom tabs and chapter contents rail so only the page shows.
     A small floating button in the top-right corner (or Esc) brings everything back, out of the way of
     the page's own buttons. Full screen is never remembered across reloads: the app
     always opens with its navigation in place. */
  var viewRoot = document.documentElement;
  var collapseBtn = document.getElementById('collapse-btn');
  var wideNav = window.matchMedia('(min-width: 1100px)');
  var ICON_PANEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 5v14" stroke="currentColor" stroke-width="2"/></svg>';
  var ICON_EXPAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_SHRINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var focusExit = document.createElement('button');
  focusExit.type = 'button'; focusExit.className = 'focus-exit'; focusExit.id = 'focus-exit'; focusExit.hidden = true;
  focusExit.innerHTML = ICON_SHRINK;
  document.body.appendChild(focusExit);
  var collapsedBeforeFocus = false, focusIdle = null;
  function inFocus() { return viewRoot.classList.contains('focus-mode'); }
  function nextView() {
    if (inFocus()) return 'show';
    if (wideNav.matches && !viewRoot.classList.contains('nav-collapsed')) return 'hide';
    return 'focus';
  }
  function labelCollapse() {
    var n = nextView(), key = n === 'hide' ? 'sidebar.hide' : n === 'focus' ? 'sidebar.focus' : 'sidebar.show';
    collapseBtn.setAttribute('aria-label', t(key));
    collapseBtn.setAttribute('title', t(key));
    collapseBtn.setAttribute('aria-expanded', String(!viewRoot.classList.contains('nav-collapsed') && !inFocus()));
    collapseBtn.innerHTML = n === 'hide' ? ICON_PANEL : ICON_EXPAND;
    focusExit.setAttribute('aria-label', t('focus.exit'));
    focusExit.setAttribute('title', t('focus.exit') + ' (Esc)');
  }
  function topPx() { return parseFloat(viewRoot.style.getPropertyValue('--top')) || 0; }
  /* Keep the line you were reading in the same place while the bars come and go. */
  function keepPlace(change) {
    var main = document.getElementById('main') || document.body, el = null, before = 0, gap = 0;
    if (window.scrollY > 0) {
      var r = main.getBoundingClientRect(), y0 = topPx();
      el = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 1), window.innerWidth - 1), y0 + 12);
      if (el && el.closest('.topbar, .sidenav, .focus-exit, .tabbar')) el = null;
      if (el) { before = el.getBoundingClientRect().top; gap = before - y0; }
    }
    change();
    if (el && el.isConnected) {
      var diff = el.getBoundingClientRect().top - (topPx() + gap);
      if (Math.abs(diff) > 1) window.scrollTo({ top: window.scrollY + diff, behavior: 'instant' });
    }
  }
  var standaloneApp = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function enterBrowserFullscreen() {   // also hides the browser's own bars where the browser allows it
    if (standaloneApp || fsElement()) return;
    var go = viewRoot.requestFullscreen || viewRoot.webkitRequestFullscreen;
    if (!go) return;
    try { var p = go.call(viewRoot); if (p && p.catch) p.catch(function () {}); } catch (e) { /* not allowed here: in-app full screen still works */ }
  }
  function leaveBrowserFullscreen() {
    if (!fsElement()) return;
    var stop = document.exitFullscreen || document.webkitExitFullscreen;
    try { var p = stop.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) { /* already left */ }
  }
  function wakeExit() {
    if (!inFocus()) return;
    focusExit.classList.remove('is-idle');
    clearTimeout(focusIdle);
    focusIdle = setTimeout(function () { focusExit.classList.add('is-idle'); }, 2500);
  }
  function setNavView(v) {
    keepPlace(function () {
      if (v === 'focus') {
        if (document.body.classList.contains('drawer-open') && typeof closeDrawer === 'function') closeDrawer();
        collapsedBeforeFocus = viewRoot.classList.contains('nav-collapsed');
        viewRoot.classList.add('focus-mode', 'nav-collapsed');
        focusExit.hidden = false;
      } else {
        var collapsed = v === 'hidden' || (v === 'restore' && collapsedBeforeFocus);
        viewRoot.classList.remove('focus-mode');
        viewRoot.classList.toggle('nav-collapsed', collapsed);
        store.set('navCollapsed', collapsed);
        focusExit.hidden = true;
        focusExit.classList.remove('is-idle');
      }
      setTopVar();
    });
    if (v === 'focus') { enterBrowserFullscreen(); wakeExit(); } else leaveBrowserFullscreen();
    labelCollapse();
  }
  /* Leaving full screen: back to "sidebar shown" on wide screens (end of the cycle); elsewhere, as it was. */
  function exitFocus() { setNavView(wideNav.matches ? 'shown' : 'restore'); }
  collapseBtn.addEventListener('click', function () {
    var n = nextView();
    setNavView(n === 'hide' ? 'hidden' : n === 'focus' ? 'focus' : 'shown');
  });
  focusExit.addEventListener('click', function () { exitFocus(); collapseBtn.focus(); });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !inFocus() || document.body.matches('.drawer-open, .presenting, .is-teaching') || document.querySelector('dialog[open]')) return;
    exitFocus(); collapseBtn.focus();
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (!fsElement() && inFocus()) exitFocus(); });   // browser's own Esc / X
  });
  ['mousemove', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, wakeExit, { passive: true }); });
  if (wideNav.addEventListener) wideNav.addEventListener('change', labelCollapse); else if (wideNav.addListener) wideNav.addListener(labelCollapse);
  labelCollapse();
  /* Keyboard: Ctrl/Cmd+\ presses the sidebar button (shown -> hidden -> full screen -> shown). */
  document.addEventListener('keydown', function (e) {
    if (e.key !== '\\' || !(e.ctrlKey || e.metaKey) || e.altKey) return;
    if (inFocus()) { e.preventDefault(); exitFocus(); }
    else if (collapseBtn.offsetParent !== null) { e.preventDefault(); collapseBtn.click(); }
  });

  /* APP_LINKS minus this app's own entry (matched on the repo slug at the end of the URL). Menu only: never tiles, search or tabs. */
  function otherApps() {
    if (!window.SHOW_OTHER_APPS) return [];   // off until she is ready to interlink the apps (data/app-meta.js)
    var me = String(META.repo || '').toLowerCase();
    return APP_LINKS.filter(function (a) {
      if (!a || !a.name || !/^https?:\/\//i.test(String(a.href || ''))) return false;
      var slug = String(a.href).replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop().toLowerCase();
      return !me || slug !== me;
    });
  }
  function currentKey() { var p = parts(); return p.length ? p[0] : 'home'; }
  function buildNav() {
    var cur = location.hash || '#/';
    if (cur === '#') cur = '#/';
    var groups = [], byName = {};
    NAV.forEach(function (n) {
      var g = n.group || 'Menu';
      if (!byName[g]) { byName[g] = { label: g, items: [] }; groups.push(byName[g]); }
      byName[g].items.push(n);
    });
    var html = groups.map(function (g) {
      return '<div class="nav-group"><div class="nav-label">' + esc(NAV_GROUPS[g.label] ? t(NAV_GROUPS[g.label]) : g.label) + '</div><ul>' + g.items.map(function (n) {
        var active = n.href === cur;
        return '<li><a class="nav-item' + (active ? ' is-active' : '') + '" href="' + esc(n.href) + '"' + (active ? ' aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + esc(navLabel(n)) + '</span>' +
          (n.badge ? '<span class="badge" data-badge="' + esc(n.badge) + '" hidden></span>' : '') + '</a></li>';
      }).join('') + '</ul></div>';
    }).join('');
    var others = otherApps();
    if (others.length) {
      html += '<div class="nav-group"><div class="nav-label">' + esc(t('nav.otherApps')) + '</div><ul>' + others.map(function (a) {
        return '<li><a class="nav-item" href="' + esc(a.href) + '" target="_blank" rel="noopener">' + icon('external') + '<span>' + esc(a.name) + '</span><span class="sr-only"> ' + esc(t('nav.newTab')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    }
    html += '<div class="nav-group nav-group--more"><ul>' +
      '<li><button type="button" class="nav-item" data-more="display"><span class="nav-item__aa" aria-hidden="true">A<small>A</small></span><span>' + esc(t('more.display')) + '</span></button></li>' +
      '<li><button type="button" class="nav-item" data-more="backup"><svg class="nav-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>' + esc(t('more.backup')) + '</span></button></li>' +
      (window.IsabellaVoice ? '<li><button type="button" class="nav-item" data-more="voice">' + icon('sound') + '<span>' + esc(t('more.voice')) + '</span></button></li>' : '') +
      '</ul></div>';
    document.getElementById('sidenav-body').innerHTML = html;
    var tabs = document.querySelectorAll('.tabbar [data-tab]');
    var key = currentKey();
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === key;
      if (tabs[i].tagName === 'A') { tabs[i].classList.toggle('is-active', on); if (on) tabs[i].setAttribute('aria-current', 'page'); else tabs[i].removeAttribute('aria-current'); }
    }
  }

  /* ===== What's new: unseen badge keyed on the version string ===== */
  function latestNewsVersion() { return CHANGELOG.length ? String(CHANGELOG[0].version) : ''; }
  function seenNewsVersion() {
    var s = store.get('seenNews', null);
    if (s == null) { s = latestNewsVersion(); store.set('seenNews', s); }   // brand-new visitors start up to date
    return s;
  }
  function unseenNews() {
    var seen = seenNewsVersion(), out = [];
    for (var i = 0; i < CHANGELOG.length; i++) {
      if (String(CHANGELOG[i].version) === seen) return out;
      out.push(CHANGELOG[i]);
    }
    return out;
  }
  function updateNavBadges() {
    var n = unseenNews().length;
    var els = document.querySelectorAll('[data-badge="news"]');
    for (var i = 0; i < els.length; i++) { els[i].textContent = n; els[i].hidden = !n; }
  }

  /* ===== Search ===== */
  var sugIndex = -1, sugTimer = null, searchKind = '';
  function terms(q) { return String(q).toLowerCase().replace(/[^\p{L}\p{N}\-\s.]/gu, ' ').split(/\s+/).filter(function (t) { return t.length > 0; }); }
  function runSearch(q) {
    var ts = terms(q);
    if (!ts.length) return [];
    var out = [];
    shellIndex().concat(window.HowTo ? HowTo.searchEntries().map(function (e) { e.kind = 'Guide'; return e; }) : [], SEARCH_INDEX).forEach(function (e) {
      var t = String(e.title || '').toLowerCase(), x = String(e.text || '').toLowerCase(), score = 0, ok = true;
      ts.forEach(function (w) {
        var iT = t.indexOf(w), iX = x.indexOf(w);
        if (iT < 0 && iX < 0) { ok = false; return; }
        if (iT >= 0) score += iT === 0 ? 6 : 4;
        if (iX >= 0) score += 1;
      });
      if (ok) out.push({ e: e, score: score });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out.map(function (r) { return r.e; });
  }
  function highlight(text, ts) {
    text = String(text == null ? '' : text);
    if (!ts.length) return esc(text);
    var re = new RegExp('(' + ts.map(escRe).join('|') + ')', 'gi');
    return text.split(re).map(function (seg, i) { return i % 2 ? '<mark>' + esc(seg) + '</mark>' : esc(seg); }).join('');
  }
  function snippet(text, ts, len) {
    text = String(text || '');
    if (text.length <= len) return text;
    var low = text.toLowerCase(), at = -1;
    for (var i = 0; i < ts.length && at < 0; i++) at = low.indexOf(ts[i]);
    var start = Math.max(0, (at < 0 ? 0 : at) - 40);
    return (start > 0 ? '…' : '') + text.slice(start, start + len) + (start + len < text.length ? '…' : '');
  }
  function openSuggest(q) {
    q = String(q || '').trim();
    if (!q) { closeSuggest(); return; }
    var ts = terms(q), res = runSearch(q), shown = res.slice(0, 6);
    sugIndex = -1;
    qInput.removeAttribute('aria-activedescendant');
    if (!shown.length) {
      suggestBox.innerHTML = '<div class="suggest__empty">' + esc(tf('search.noMatches', { q: q })) + '</div>';
    } else {
      suggestBox.innerHTML = shown.map(function (e, i) {
        return '<a class="suggest__item" role="option" id="sug-' + i + '" href="' + esc(e.href) + '" aria-selected="false"><span class="suggest__meta"><span class="kind">' + esc(e.kind || '') + '</span><span>' + highlight(e.title, ts) + '</span></span><span class="suggest__text">' + highlight(snippet(e.text, ts, 140), ts) + '</span></a>';
      }).join('') + '<a class="suggest__item suggest__all" role="option" id="sug-all" href="#/search/' + encodeURIComponent(q) + '" aria-selected="false">' + esc(tf(res.length === 1 ? 'search.seeAll1' : 'search.seeAllN', { n: res.length })) + '</a>';
    }
    suggestBox.hidden = false;
    qInput.setAttribute('aria-expanded', 'true');
  }
  function closeSuggest() {
    if (!suggestBox) return;
    suggestBox.hidden = true; sugIndex = -1;
    qInput.setAttribute('aria-expanded', 'false');
    qInput.removeAttribute('aria-activedescendant');
  }
  function moveSug(d) {
    var items = suggestBox.querySelectorAll('.suggest__item');
    if (!items.length) return;
    sugIndex = (sugIndex + d + items.length) % items.length;
    items.forEach(function (it, i) { it.setAttribute('aria-selected', String(i === sugIndex)); });
    qInput.setAttribute('aria-activedescendant', items[sugIndex].id);
    items[sugIndex].scrollIntoView({ block: 'nearest' });
  }
  qInput.addEventListener('input', function () {
    clearTimeout(sugTimer);
    sugTimer = setTimeout(function () { openSuggest(qInput.value); }, 110);
  });
  qInput.addEventListener('focus', function () { if (qInput.value.trim()) openSuggest(qInput.value); });
  qInput.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (suggestBox.hidden) openSuggest(qInput.value); moveSug(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSug(-1); }
    else if (e.key === 'Escape') { closeSuggest(); qInput.blur(); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      var items = suggestBox.querySelectorAll('.suggest__item');
      var target = sugIndex > -1 && items[sugIndex] ? items[sugIndex].getAttribute('href') : (qInput.value.trim() ? '#/search/' + encodeURIComponent(qInput.value.trim()) : null);
      closeSuggest();
      if (target) { if (location.hash === target) route(); else location.hash = target; qInput.blur(); }
    }
  });
  suggestBox.addEventListener('mousedown', function (e) { e.preventDefault(); });
  /* Phones: the search field lives behind the top bar's search icon and opens full screen */
  function isPhone() { return window.matchMedia('(max-width: 720px)').matches; }
  function openSearch() { document.body.classList.add('search-open'); qInput.focus(); if (qInput.value.trim()) openSuggest(qInput.value); }
  function closeSearch() { document.body.classList.remove('search-open'); closeSuggest(); }
  window.openSearch = function () { if (inFocus()) exitFocus(); if (isPhone()) openSearch(); else { qInput.focus(); qInput.select(); } };
  var searchBtn = document.getElementById('search-btn'), searchCancel = document.getElementById('search-cancel');
  if (searchBtn) searchBtn.addEventListener('click', function () { openSearch(); });
  if (searchCancel) searchCancel.addEventListener('click', function () { qInput.value = ''; closeSearch(); if (searchBtn) searchBtn.focus(); });
  qInput.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('search-open')) closeSearch(); });
  window.addEventListener('hashchange', function () { if (document.body.classList.contains('search-open')) closeSearch(); });
  qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !document.body.classList.contains('is-teaching') && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); window.openSearch(); qInput.select(); }
  });

  /* ===== Views ===== */
  var VIEWS = {};
  VIEWS['how-to-use'] = function (id) { return HowTo.page(id); };   // js/tour.js + data/howto.js
  var AFTER = {};      // optional: AFTER.myScreen = function (arg) { ...wire events after render... }
  var TITLES = { home: '' };   // key -> page title (the shell's own titles come from SHELL_TITLES)
  var SHELL_TITLES = { 'whats-new': 'nav.whatsNew', about: 'nav.about', search: 'search.title' };

  /* Home: eyebrow + headline, search field, optional Resume card, hub tiles, one What's-new line.
     Resume: define window.RESUME = function () { return { href, title, meta } or null; } in your screens section
     (e.g. the last unfinished draft or chapter). Tile status line: give a NAV entry meta: 'text' or meta: function () { return 'text'; }.
     A NAV entry with soon: true renders as a dashed "coming" tile. */
  function crumb(href, label) { return '<p class="crumb"><a href="' + href + '">' + icon('back', 'crumb__ico') + esc(label) + '</a></p>'; }
  VIEWS.home = function () {
    var tiles = NAV.filter(function (n) { return n.tile !== false && n.href !== '#/'; });
    var latest = CHANGELOG[0], unseen = unseenNews().length;
    var resume = typeof window.RESUME === 'function' ? window.RESUME() : null;
    function meta(n) { var m = typeof n.meta === 'function' ? n.meta() : n.meta; return m ? '<span class="hub__m">' + esc(m) + '</span>' : ''; }
    return '<div class="wrap home2">' +
      '<div class="home2__head"><p class="home2__eyebrow">' + esc(META.tagline || '') + '</p><h1 class="home2__h">Learn the cognitive model, practise conceptualization and technique choice, and rehearse session structure.</h1></div>' +
      '<button type="button" class="home2__search" data-open-search><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>' + esc(t('search.placeholder')) + '</span></button>' +
      (resume ? '<a class="resume" href="' + esc(resume.href) + '"><span class="resume__ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg></span><span class="resume__body"><span class="resume__k">' + esc(t('home.resume')) + '</span><span class="resume__t">' + esc(resume.title) + '</span>' + (resume.meta ? '<span class="resume__m">' + esc(resume.meta) + '</span>' : '') + '</span>' + icon('chevron', 'resume__go') + '</a>' : '') +
      (tiles.length
        ? '<div class="hubs">' + tiles.map(function (n) {
            return '<a class="hub' + (n.soon ? ' hub--soon' : '') + '" href="' + esc(n.href) + '">' + icon(n.soon ? 'clock' : n.icon, 'hub__ico') + '<span class="hub__t">' + esc(navLabel(n)) + '</span>' + meta(n) + '</a>';
          }).join('') + '</div>'
        : '<div class="empty"><h2>' + esc(t('home.emptyTitle')) + '</h2><p>' + esc(t('home.emptyText')) + '</p></div>') +
      (latest ? '<a class="home2__news" href="#/whats-new">' + (unseen ? '<span class="home2__dot" aria-hidden="true"></span>' : '') + '<span>' + esc(tf('home.newIn', { version: latest.version, title: latest.title })) + '</span><span class="home2__see">' + esc(t('home.see')) + '</span></a>' : '') +
    '</div>';
  };
  AFTER.home = function () {
    var b = document.querySelector('[data-open-search]');
    if (b) b.addEventListener('click', function () { if (window.openSearch) window.openSearch(); });
  };

  VIEWS['whats-new'] = function () {
    var unseen = {};
    unseenNews().forEach(function (e) { unseen[String(e.version)] = true; });
    var html = '<div class="wrap page news"><header class="page__head"><h1>' + esc(t('nav.whatsNew')) + '</h1><p>' + esc(t('news.intro1')) + '<span class="news__new">' + esc(t('news.new')) + '</span>' + esc(t('news.intro2')) + '</p></header>' +
      CHANGELOG.map(function (e) {
        var isNew = !!unseen[String(e.version)];
        return '<article class="news__entry' + (isNew ? ' is-new' : '') + '"><div class="news__date"><time datetime="' + esc(e.date) + '">' + esc(fmtDate(e.date)) + '</time><span class="news__ver">' + esc(tf('news.version', { v: e.version })) + '</span>' + (isNew ? '<span class="news__new">' + esc(t('news.new')) + '</span>' : '') + '</div>' +
          '<div class="news__body"><h2>' + esc(e.title) + '</h2>' + (e.summary ? '<p>' + esc(e.summary) + '</p>' : '') + '<ul>' +
          (e.items || []).map(function (it) {
            var ty = String(it.type || 'feature'), tyLabel = t('news.type.' + ty);
            if (tyLabel === 'news.type.' + ty) tyLabel = ty.charAt(0).toUpperCase() + ty.slice(1);
            return '<li><span class="news__type news__type--' + esc(ty) + '">' + esc(tyLabel) + '</span><span class="news__text">' + esc(it.text) + (it.href ? ' <a href="' + esc(it.href) + '">' + esc(t('news.open')) + '</a>' : '') + '</span></li>';
          }).join('') + '</ul></div></article>';
      }).join('') +
      '<p class="news__note">' + esc(t('news.note')) + '<a href="mailto:isaymotion@gmail.com">isaymotion@gmail.com</a>.</p></div>';
    store.set('seenNews', latestNewsVersion());   // opening the page marks everything as seen
    return html;
  };

  function segGroup(name, label, opts, cur) {   // opts: [[value, label], ...]; radios inside the shared .seg control
    return '<fieldset class="setting"><legend>' + esc(label) + '</legend><div class="seg">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + esc(name) + '" value="' + esc(o[0]) + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div></fieldset>';
  }
  VIEWS.about = function () {
    var sizes = TEXT_SIZES.map(function (z) { return [z[0], t(z[1])]; });
    return '<div class="wrap page"><header class="page__head"><h1>' + esc(t('nav.about')) + '</h1><p>' + esc(META.tagline || '') + '</p></header>' +
      '<div class="prose"><p><strong>' + esc(APP_NAME) + '</strong> · ' + esc(t('about.version')) + ' ' + esc(META.version || '') + '</p><p>' + esc(ATTRIBUTION) + '</p></div>' +
      '<h2>' + esc(t('about.settings')) + '</h2><div class="card">' +
        segGroup('lang', t('about.language'), [['en', t('about.langEn')], ['tl', t('about.langTl')]], lang) +
        segGroup('theme', t('theme.title'), [['auto', t('theme.auto')], ['light', t('theme.light')], ['dark', t('theme.dark')]], getTheme()) +
        segGroup('aboutTextSize', t('textsize.title'), sizes, String(store.get('textSize', '100'))) +
        (window.Skins ? Skins.pickerHTML(t('skin.title')) : '') +
      '</div>' +
      '<h2>' + esc(t('about.tips')) + '</h2><div class="card"><ul class="prose" style="margin:0;padding-left:1.2em">' +
        [1, 2, 3, 4, 5].map(function (i) { return '<li>' + rich(t('about.tip' + i)) + '</li>'; }).join('') +
      '</ul></div></div>';
  };

  VIEWS.search = function (q) {
    q = String(q || '');
    var ts = terms(q), res = runSearch(q);
    var kinds = [];
    res.forEach(function (e) { var k = e.kind || ''; if (k && kinds.indexOf(k) < 0) kinds.push(k); });
    if (searchKind && kinds.indexOf(searchKind) < 0) searchKind = '';
    var shown = searchKind ? res.filter(function (e) { return e.kind === searchKind; }) : res;
    return '<div class="wrap page search-page"><header class="page__head"><h1>' + esc(t('search.title')) + '</h1><p>' +
        esc(q ? tf(shown.length === 1 ? 'search.count1' : 'search.countN', { n: shown.length, q: q }) : t('search.prompt')) + '</p></header>' +
      (kinds.length > 1 ? '<div class="filters" role="group" aria-label="' + esc(t('search.filterBy')) + '"><button type="button" class="filter" data-kind="" aria-pressed="' + (!searchKind) + '">' + esc(t('search.all')) + '</button>' +
        kinds.map(function (k) { return '<button type="button" class="filter" data-kind="' + esc(k) + '" aria-pressed="' + (searchKind === k) + '">' + esc(k) + '</button>'; }).join('') + '</div>' : '') +
      (shown.length
        ? '<div class="results">' + shown.map(function (e) {
            return '<div class="result"><a href="' + esc(e.href) + '"><span class="result__meta"><span class="kind">' + esc(e.kind || '') + '</span></span><span class="result__title">' + highlight(e.title, ts) + '</span><span class="result__text">' + highlight(snippet(e.text, ts, 220), ts) + '</span></a></div>';
          }).join('') + '</div>'
        : (q ? '<div class="empty"><h2>' + esc(t('search.noneTitle')) + '</h2><p>' + esc(t('search.noneText')) + '</p></div>' : ''))
      + '</div>';
  };
  AFTER.search = function (q) { if (qInput && document.activeElement !== qInput) qInput.value = q || ''; };

  function missingView() {
    return '<div class="wrap page"><div class="empty"><h2>' + esc(t('notfound.title')) + '</h2><p>' + esc(t('notfound.text')) + '</p><p><a class="btn btn--solid" href="#/">' + esc(t('notfound.home')) + '</a></p></div></div>';
  }

  /* ===== APP VIEWS: add your screens here =====
     1. Add a function to VIEWS that returns an HTML string:   VIEWS.birthdays = function (arg) { return '<div class="wrap page">...</div>'; };
        (arg = the part of the hash after the screen name, e.g. #/birthdays/march -> 'march'.) Use esc() on all data.
     2. Add one entry to NAV above (label, href '#/birthdays', icon key from ICONS, group).
     3. Optional: add rows to SEARCH_INDEX, an entry to TITLES, and AFTER.birthdays = function () { ... } to wire events.
     The Example screen below shows the reusable classes from css/app.css. Delete it when you no longer need it. */
  /* ===================================================================================
     CBT TRAINER SCREENS
     Content comes from data/chapters.js, cards.js, quiz.js, glossary.js, models.js, drills.js
     =================================================================================== */
  var CH = window.CBT_CHAPTERS || [], CARDS = window.CBT_CARDS || [], QUIZ = window.CBT_QUIZ || [], GLOSS = window.CBT_GLOSSARY || [];
  var MODELS = (window.CBT_MODELS || {}).models || [], TOOLS = (window.CBT_MODELS || {}).tools || [], DR = window.CBT_DRILLS || {};
  var BOOK = 'The Comprehensive Clinician’s Guide to Cognitive Behavioral Therapy';
  function chOf(n) { n = Number(n); for (var i = 0; i < CH.length; i++) if (CH[i].n === n) return CH[i]; return null; }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i]; return null; }
  /* Bonus chapters (n >= 11) come from a source other than the book: no chapter number, no book pages, own credit line. */
  function chName(n) { var c = chOf(n); return c && c.bonus ? 'Bonus ' + (c.n - 10) : 'Chapter ' + n; }
  function chNum(c) { return c.bonus ? 'Bonus ' + (c.n - 10) + ': ' : c.n + '. '; }
  function chBadge(c) { return c.bonus ? 'B' + (c.n - 10) : c.n; }
  function chSrc(c) { return c.bonus ? 'Source: ' + c.source.short : 'pp. ' + c.pages; }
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
    if (!GL_RE) return h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    var used = {};
    return h.replace(GL_RE, function (m, pre, term) {
      var k = term.toLowerCase().replace(/&#39;/g, "'").replace(/&amp;/g, '&');
      if (!GL_MAP[k] || used[k]) return m;
      used[k] = 1;
      return pre + '<button type="button" class="term" data-term="' + esc(k) + '">' + term + '</button>';
    }).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');   // **bold** marks the key facts of the high-yield points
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
  NAV.splice(1, 0,
    { label: 'Chapters', href: '#/chapters', icon: 'book', group: 'Study', meta: function () { var r = store.get('read', null) || {}; return Object.keys(r).length + ' of ' + CH.length + ' read'; } },
    { label: 'Flashcards', href: '#/review', icon: 'cards', group: 'Study', meta: function () { var c = deckCounts('all'); return c.due ? c.due + ' due today' : c.seen + ' of ' + c.total + ' started'; } },
    { label: 'Quiz', href: '#/quiz', icon: 'quiz', group: 'Study', meta: function () { return QUIZ.length + ' questions'; } },
    { label: 'High-yield', href: '#/high-yield', icon: 'star', group: 'Study', meta: 'Must-know points' },
    { label: 'Glossary', href: '#/glossary', icon: 'abc', group: 'Study', meta: function () { return GLOSS.length + ' terms'; } },
    { label: 'Practice', href: '#/practice', icon: 'target', group: 'Practice', meta: 'Drills, worksheets, write-up' },
    { label: 'Model maps', href: '#/models', icon: 'flow', group: 'Practice', meta: function () { return MODELS.length + ' cognitive models'; } },
    { label: 'Tool library', href: '#/tools', icon: 'tool', group: 'Practice', meta: function () { return TOOLS.length + ' techniques'; } },
    { label: 'CTRS self-rater', href: '#/ctrs', icon: 'gauge', group: 'Practice', meta: function () { var h = store.get('ctrs', null) || []; return h.length ? plural(h.length, 'rating') + ' saved' : 'Rate a session'; } }
  );

  /* ---------- search index ---------- */
  CH.forEach(function (c) {
    c.notes.forEach(function (s) { SEARCH_INDEX.push({ title: s.h, text: s.points.join(' '), href: '#/chapter/' + c.n, kind: chName(c.n) }); });
    SEARCH_INDEX.push({ title: chName(c.n) + ': ' + c.title, text: c.hy.join(' ').replace(/\*\*/g, ''), href: '#/chapter/' + c.n, kind: chName(c.n) });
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

  /* ---------- High-yield tools, PDFs, Listen and Present mode ----------
     js/study-tools.js (high-yield and PDFs), js/listen.js and js/present.js read this object. Slides, PDFs and the voice are all
     built from data/*.js, so a correction there appears everywhere. */
  ICONS.sound = '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15 9a4.2 4.2 0 0 1 0 6M17.6 6.5a7.8 7.8 0 0 1 0 11"/>';
  function plain(s) { return String(s == null ? '' : s).replace(/\*\*/g, ''); }
  function listenSlot(key) { var A = window.SP && window.SP._app; return '<span class="listen-slot no-print" data-listen-slot="' + esc(key) + '">' + (A && A.listenHTML ? A.listenHTML(key) : '') + '</span>'; }
  function talkBtns(c) { return ' <a class="btn" href="#/c/' + c.n + '/present">Present</a> ' + listenSlot('ch' + c.n + '/guide') + ' <a class="btn" href="#/hy-pdf/' + c.n + '">High-yield PDF</a>'; }
  /* Blocks of a talk, drawn with this app's own classes. Types are the ones js/present.js knows. */
  function talkBlock(b) {
    if (b.type === 'list') return (b.title ? '<h3>' + fmtB(b.title) + '</h3>' : '') + (b.ordered ? '<ol>' : '<ul>') + b.items.map(function (x) { return '<li>' + fmtB(x) + '</li>'; }).join('') + (b.ordered ? '</ol>' : '</ul>');
    if (b.type === 'defs') return '<dl class="defs">' + b.items.map(function (d) { return '<dt>' + fmtB(d[0]) + '</dt><dd>' + fmtB(d[1]) + '</dd>'; }).join('') + '</dl>';
    if (b.type === 'callout') return '<div class="callout callout--' + esc(b.style || b.kind) + '"><p class="callout__title">' + esc(b.title || '') + '</p><p>' + fmtB(b.text) + '</p></div>';
    if (b.type === 'table') return '<div class="table-wrap"><table>' + (b.head ? '<thead><tr>' + b.head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + fmtB(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return '';
  }
  function fmtB(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  /* The section a book page belongs to: the last one that starts before it, and still covers it if possible. */
  function secFor(sections, page, range) {
    var hit = null, loose = sections[0];
    sections.forEach(function (x) { var r = String(range(x) || '').split('-').map(Number); if (!r[0] || r[0] > page) return; loose = x; if ((r[1] || r[0]) >= page) hit = x; });
    return hit || loose;
  }
  /* Flashcards as questions for the room, spread over the chapter by page. */
  function talkChecks(sections, cards, range, pageOf) {
    var out = {};
    cards.forEach(function (k) { if (!pageOf(k)) return; var id = secFor(sections, pageOf(k), range).id; (out[id] = out[id] || []).push({ q: k.q, a: k.a, h: 'Recall question' }); });
    return out;
  }
  var jumpTo = null;   // a section to scroll to after leaving a talk
  function landing() { if (!jumpTo) return; var id = jumpTo; jumpTo = null; setTimeout(function () { var el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'start' }); }, 60); }
  function talk(n) {   // one chapter in the shape js/present.js reads
    var c = chOf(n); if (!c) return null;
    /* Points are full sentences: Short shows the first two of a section, Standard the first four, Full all of them. The presenter's notes always hold them all. */
    function sec(id, title, p, points) {
      return { id: id, title: title, pages: p ? String(p) : '', blocks: points.map(function (x) { return { type: 'p', text: x }; }).concat([
        { type: 'list', items: points.slice(0, 2), only: ['short'] }, { type: 'list', items: points.slice(0, 4), only: ['key'] }, { type: 'list', items: points, only: ['full'] }]) };
    }
    function full(b) { b.only = ['full']; return b; }
    var secs = c.notes.map(function (x, i) { return sec('n-' + (i + 1), x.h, x.p, x.points); }), parts = [{ title: 'Chapter notes', sections: secs }];
    subsOf(c.n).forEach(function (s) {   // in-depth parts: Full only
      var out = s.sections.map(function (x, i) { return { id: 'd-' + s.id + '-' + (i + 1), title: x.h, pages: x.p ? String(x.p) : '', blocks: [full({ type: 'list', items: x.points })] }; });
      if ((s.interventions || []).length) out.push({ id: 'd-' + s.id + '-iv', title: 'Interventions, step by step', blocks: s.interventions.map(function (x) { return full({ type: 'list', ordered: true, title: x.name, items: x.steps }); }) });
      if ((s.pitfalls || []).length) out.push({ id: 'd-' + s.id + '-watch', title: 'Watch for', blocks: [full({ type: 'list', items: s.pitfalls })] });
      parts.push({ title: 'In depth: ' + s.title, sections: out });
    });
    var ws = walksOf(c.n);
    if (ws.length) parts.push({ title: 'How the book does it', sections: ws.map(function (w) { return { id: 'w-' + w.id, title: w.title, pages: w.p ? String(w.p) : '', blocks: [{ type: 'case', title: w.title, text: w.kase, point: w.lesson, only: ['key', 'full'] }, full({ type: 'table', head: ['Step', 'What happens'], rows: w.steps.map(function (x) { return [x.stage, x.what]; }) })] }; }) });
    var hy = [], i; for (i = 0; i < c.hy.length; i += 4) hy.push({ topic: 'High-yield points', items: c.hy.slice(i, i + 4) });
    return {
      id: String(c.n), number: c.n, label: chName(c.n), book: c.bonus ? c.source.short : '', title: c.title, short: c.title, pages: c.pages,
      guide: { intro: '', parts: parts }, highYield: hy,
      cases: QUIZ.filter(function (q) { return q.ch === c.n; }).map(function (q) { return { q: q.q, choices: q.opts, answer: q.a, why: q.why }; }),
      learning: { checks: talkChecks(secs, CARDS.filter(function (k) { return k.ch === c.n; }), function (x) { return x.pages; }, function (k) { return k.p; }) }
    };
  }
  window.SP = { _app: {
    APP: APP_NAME, APP_NAME: APP_NAME, BOOK: BOOK, ATTRIBUTION: ATTRIBUTION, store: store, esc: esc, plain: plain, plural: plural, main: main, head: head, fmt: fmtB, blockHTML: talkBlock, LETTERS: 'ABCDEF', buildNav: buildNav,
    present: { short: [], standard: [], foot: 'Paraphrased study aid. Check the book for the authors’ own words.', end: 'An independent study aid. Not affiliated with or endorsed by the author or publisher.' },
    guideHash: function (ch, sec) {
      var m = /^d-(.+)-(\d+|iv|watch)$/.exec(sec || '');
      jumpTo = m ? (/\d/.test(m[2]) ? 's-' + m[2] : null) : /^n-/.test(sec || '') ? sec : null;
      return '#/chapter/' + ch.id + (m ? '/' + m[1] : '');
    },
    CH: CH, chOf: chOf, talk: talk, subsOf: subsOf, chTitle: function (c) { return chName(c.n) + ': ' + c.title; }, hy: function (c) { return c.hy.map(function (x) { return { text: x }; }); },
    hyTopics: function (c) { var h = c.hy.map(function (x) { return { text: x }; }), k = Math.ceil(h.length / 2); return [{ topic: 'High-yield points', items: h.slice(0, k) }, { topic: 'High-yield points, continued', newCol: true, items: h.slice(k) }]; }, hyHref: '#/high-yield', listenSlot: listenSlot, voiceApp: 'cbt',
    srcLine: function (c) { return c && c.bonus ? c.source.short : 'Sokol & Fox, 2019' + (c ? ', pp. ' + c.pages : ''); }, chFile: function (c) { return c.bonus ? 'bonus-' + (c.n - 10) : 'ch' + c.n; }, file: 'CBT-Trainer', color: '#1C676E',
    note: 'An independent study aid for psychiatry residents built from The Comprehensive Clinician’s Guide to Cognitive Behavioral Therapy (Sokol & Fox, 2019). The bonus chapters are paraphrased from two StatPearls articles (2023), by Yao & Kabir and by Chand, Kuckel & Huecker. Not affiliated with or endorsed by the author or publisher. Not a substitute for the source book or for clinical judgment.'
  } };
  var ST = window.StudyTools(window.SP._app);

  /* ---------- Chapters ---------- */
  TITLES.chapters = 'Chapters'; TITLES.chapter = 'Chapter';
  VIEWS.chapters = function () {
    var read = store.get('read', null) || {}, best = store.get('quizBest', null) || {};
    return page(head('Chapters', BOOK + ' (Sokol & Fox, 2019). Paraphrased study notes with book page numbers.') +
      '<div class="stack">' + CH.map(function (c, ci) {
        var k = deckCounts(c.n);
        return (c.bonus && !(CH[ci - 1] || {}).bonus ? '</div><h2>Bonus chapters</h2><p class="muted">Extra reading from outside the book, added at Dr. Navarro’s request. Each one credits its source on its own page.</p><div class="stack">' : '') + '<a class="row row--ch" href="#/chapter/' + c.n + '"><span class="row__num">' + chBadge(c) + '</span><span><h3>' + esc(c.title) + '</h3><p>' + esc(chSrc(c)) + ' · ' + k.seen + '/' + k.total + ' cards started' + (best[c.n] !== undefined ? ' · quiz best ' + best[c.n] + '%' : '') + (subsOf(c.n).length ? ' · ' + subsOf(c.n).length + ' parts in depth' : '') + (checksOf(c.n).length ? ' · skills ' + skillsDone(c.n) + '/' + checksOf(c.n).length : '') + '</p></span>' + (read[c.n] ? '<span class="badge badge--ok">Read</span>' : '<span></span>') + '</a>';
      }).join('') + '</div>' +
      '<h2>How to study a chapter</h2><div class="card"><ol class="steps"><li>Read the notes. Tap any underlined term for its definition. Chapters 5, 6 and 9 also have in-depth parts.</li><li>Step through “How the book does it” and predict each next step.</li><li>Open the chapter’s model map and test yourself on the chain.</li><li>Do the chapter flashcards, then the quiz.</li><li>Finish with a practice drill, then tick off “Can you do this?”.</li></ol></div>');
  };
  VIEWS.chapter = function (n, sub) {
    var c = chOf(n); if (!c) return missingView();
    if (sub) { var sb = subsOf(c.n).filter(function (x) { return x.id === sub; })[0]; if (sb) noteVisit('#/chapter/' + c.n + '/' + sub, sb.title, chName(c.n) + ' in depth'); return deepSub(c, sub); }
    var read = store.get('read', null) || {}, k = deckCounts(c.n);
    var ms = MODELS.filter(function (m) { return m.ch === c.n; }), ts = TOOLS.filter(function (x) { return x.ch === c.n; });
    var qn = QUIZ.filter(function (q) { return q.ch === c.n; }).length;
    noteVisit('#/chapter/' + c.n, chName(c.n) + ': ' + c.title, chSrc(c));
    return page(head(chName(c.n) + ': ' + c.title, c.bonus ? 'Not from the book. ' + chSrc(c) : 'Book pages ' + c.pages, ['#/chapters', 'Chapters']) +
      (c.bonus ? '<div class="callout"><p class="callout__title">Bonus chapter: a different source</p>These notes are paraphrased from ' + esc(c.source.cite) + ' <a href="' + esc(c.source.url) + '" target="_blank" rel="noopener">Open the original article</a>. ' + esc(c.source.license) + '</div>' : '') +
      '<p class="actions"><a class="btn btn--solid" href="#/review/' + c.n + '">Flashcards (' + k.total + ')</a> <a class="btn" href="#/quiz/' + c.n + '">Quiz (' + qn + ')</a> <button type="button" class="btn" data-read="' + c.n + '" aria-pressed="' + (!!read[c.n]) + '">' + (read[c.n] ? 'Marked as read' : 'Mark as read') + '</button>' + talkBtns(c) + '</p>' +
      '<div class="callout"><p class="callout__title">High-yield</p><ul class="tight">' + c.hy.map(function (h) { return '<li>' + defined(h) + '</li>'; }).join('') + '</ul></div>' +
      secBlock(c.notes.map(function (s, i) { return { id: 'n-' + (i + 1), h: s.h }; }).reduce(function (a, x) { a.push(x); return a; }, subsOf(c.n).length ? [{ id: 'n-depth', h: 'In depth: ' + plural(subsOf(c.n).length, 'part') }] : []),
        deepSubsHTML(c) + notesHTML(c.notes, 'n-')) +
      deepWalksHTML(c) + deepChecksHTML(c) +
      (ms.length ? '<h2>Model maps in this chapter</h2><div class="chips">' + ms.map(function (m) { return '<a class="chip" href="#/model/' + esc(m.id) + '">' + esc(m.title) + '</a>'; }).join('') + '</div>' : '') +
      (ts.length ? '<h2>Tools in this chapter</h2><div class="chips">' + ts.map(function (x) { return '<a class="chip" href="#/tool/' + encodeURIComponent(x.id) + '">' + esc(x.name) + '</a>'; }).join('') + '</div>' : '') +
      (c.n === 3 ? '<h2>Practise this chapter</h2><div class="chips"><a class="chip" href="#/goals">Problem list and goals</a><a class="chip" href="#/session">Session structure sequencer</a><a class="chip" href="#/ctrs">CTRS self-rater</a></div>' : c.n === 9 ? '<h2>Reference for this chapter</h2><div class="chips"><a class="chip" href="#/pd-beliefs">Personality disorder beliefs</a><a class="chip" href="#/safety-plan">Safety plan walkthrough</a></div>' : c.n === 10 ? '<h2>Reference for this chapter</h2><div class="chips"><a class="chip" href="#/ctr">CT-R for psychosis</a></div>' : '') +
      '<p class="actions">' + (chOf(c.n - 1) ? '<a class="btn" href="#/chapter/' + (c.n - 1) + '">‹ ' + chName(c.n - 1) + '</a> ' : '') + (chOf(c.n + 1) ? '<a class="btn" href="#/chapter/' + (c.n + 1) + '">' + chName(c.n + 1) + ' ›</a>' : '') + '</p>');
  };
  /* Section list for the reading notes: a sticky side list on wide landscape screens, a sticky "Jump to a section" drop-down elsewhere. */
  function notesHTML(list, pre) {
    return list.map(function (s, i) { return '<section class="note" id="' + pre + (i + 1) + '"><h2>' + esc(s.h) + pg(s.p) + '</h2><ul class="prose">' + s.points.map(function (p) { return '<li>' + defined(p) + '</li>'; }).join('') + '</ul></section>'; }).join('');
  }
  function jumpNav(entries, label, cls) {
    return '<nav class="jumpnav' + (cls ? ' ' + cls : '') + '" aria-label="' + esc(label) + '"><ol>' + entries.map(function (x, i) {
      return '<li><a href="#" data-jump="' + esc(x.id) + '"><span class="jumpnav__n">' + (i + 1) + '</span><span class="jumpnav__t">' + esc(x.h) + '</span></a></li>';
    }).join('') + '</ol></nav>';
  }
  function secBlock(entries, inner) {
    if (entries.length < 2) return inner;
    return '<div class="jump no-print"><details><summary><span class="jump__l">Jump to a section</span><span class="jump__cur" data-jump-cur></span></summary>' + jumpNav(entries, 'Jump to a section') + '</details></div>' +
      '<div class="readgrid">' + jumpNav(entries, 'Sections on this page', 'jumpnav--side no-print') + '<div class="readcol">' + inner + '</div></div>';
  }
  var spyFn = null;
  function stopSpy() { if (spyFn) { window.removeEventListener('scroll', spyFn); window.removeEventListener('resize', spyFn); spyFn = null; } }
  function startSpy() {
    stopSpy();
    var links = main.querySelectorAll('.jumpnav a[data-jump]'), jb = main.querySelector('.jump'), cur = main.querySelector('[data-jump-cur]'), ids = [], targets = [], i;
    if (!links.length) return;
    for (i = 0; i < links.length; i++) { var id = links[i].getAttribute('data-jump'); if (ids.indexOf(id) < 0) { ids.push(id); targets.push(document.getElementById(id)); } }
    var last = null, ticking = false;
    function mark(k) {
      last = k;
      for (var j = 0; j < links.length; j++) {
        var on = links[j].getAttribute('data-jump') === ids[k];
        links[j].classList.toggle('is-current', on);
        if (on) {
          links[j].setAttribute('aria-current', 'true');
          var nav = links[j].closest('.jumpnav');
          if (nav && nav.classList.contains('jumpnav--side') && nav.scrollHeight > nav.clientHeight) nav.scrollTop = Math.max(0, links[j].offsetTop - nav.clientHeight / 2);
        } else links[j].removeAttribute('aria-current');
      }
      if (cur) cur.textContent = (k + 1) + ' of ' + ids.length;
    }
    function run() {
      ticking = false;
      if (!targets[0] || !document.body.contains(targets[0])) { stopSpy(); return; }
      var line = headerH() + (jb && jb.offsetHeight ? jb.offsetHeight : 0) + 24, k = 0;
      for (var j = 0; j < targets.length; j++) if (targets[j].getBoundingClientRect().top <= line) k = j;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) k = targets.length - 1;
      if (k !== last) mark(k);
    }
    spyFn = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(run); } };
    window.addEventListener('scroll', spyFn, { passive: true }); window.addEventListener('resize', spyFn);
    mark(0); run();
  }
  main.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-jump]') : null; if (!a) return;
    e.preventDefault();
    var el = document.getElementById(a.getAttribute('data-jump')), d = a.closest('details');
    if (d) d.removeAttribute('open');
    if (el) el.scrollIntoView({ block: 'start' });
  });
  window.addEventListener('hashchange', stopSpy);
  AFTER.chapter = function (n, sub) {
    startSpy(); landing();
    var b = $('[data-read]'); if (!b) return;
    b.addEventListener('click', function () {
      var r = store.get('read', null) || {}; if (r[n]) delete r[n]; else r[n] = today();
      store.set('read', r); route({ keepScroll: true });
    });
  };

  /* ---------- High-yield + glossary ---------- */
  TITLES['high-yield'] = 'High-yield'; TITLES.glossary = 'Glossary';
  VIEWS['high-yield'] = function () {
    return page(head('High-yield', 'The must-know points of each chapter.') + '<div class="hy-page">' + ST.hyTools() + CH.map(function (c) {
      return '<section class="note"><h2><a href="#/chapter/' + c.n + '">' + chNum(c) + esc(c.title) + '</a><a class="hy-pdf no-print" href="#/hy-pdf/' + c.n + '" aria-label="PDF of ' + chName(c.n) + '">PDF</a></h2><ul class="prose hy-list">' + c.hy.map(function (h) { return '<li>' + defined(h) + '</li>'; }).join('') + '</ul></section>';
    }).join('') + '</div>');
  };
  AFTER['high-yield'] = function () { ST.hyWire(); };
  TITLES['hy-pdf'] = 'High-yield PDF';
  VIEWS['hy-pdf'] = function (n) { return ST.pdfView(n) || missingView(); };
  AFTER['hy-pdf'] = function () { ST.pdfWire(); };
  VIEWS.glossary = function (focus) {
    return page(head('Glossary', plural(GLOSS.length, 'term') + ' from the book and the bonus chapters. Type to filter.') +
      '<p><label class="sr-only" for="gq">Filter terms</label><input class="field" id="gq" type="search" placeholder="Filter terms" autocomplete="off" value="' + esc(focus || '') + '"></p>' +
      '<dl class="gloss" id="gl">' + GLOSS.map(function (g) { return '<div class="gloss__i" data-k="' + esc((g.term + ' ' + g.def).toLowerCase()) + '"><dt>' + esc(g.term) + '</dt><dd>' + esc(g.def) + ' <a class="pg" href="#/chapter/' + g.ch + '">' + (chOf(g.ch) && chOf(g.ch).bonus ? chName(g.ch) : 'Ch. ' + g.ch) + (g.p ? ', p. ' + esc(g.p) : '') + '</a></dd></div>'; }).join('') + '</dl><p class="muted" id="gl-none" hidden>No terms match.</p>');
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
          return '<a class="row row--sm" href="#/review/' + c.n + '"><span class="row__n">' + chBadge(c) + '</span><span><h3>' + esc(c.title) + '</h3><p>' + k.due + ' due · ' + k.fresh + ' new</p>' + bar(pct(k.seen, k.total)) + '</span><span class="badge"' + (k.due ? '' : ' hidden') + '>' + k.due + '</span></a>';
        }).join('') + '</div>');
    }
    if (scope !== 'all' && !chOf(scope)) return missingView();
    fc = { scope: scope, queue: buildQueue(scope), i: 0, flipped: false, done: 0 };
    return page(head(scope === 'all' ? 'Flashcards: all chapters' : 'Flashcards: ' + chName(scope), scope === 'all' ? '' : chOf(scope).title, ['#/review', 'Flashcards']) + '<div id="fc-root"></div>');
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
        '<div class="fcard__top"><span class="fcard__tag">' + chName(c.ch) + '</span><span>' + (s ? (s.i >= 21 ? 'Mastered' : 'Learning') : 'New') + '</span></div>' +
        '<p class="fcard__q">' + esc(c.q) + '</p>' +
        (fc.flipped ? '<div class="fcard__a"><p>' + esc(c.a) + '</p><p class="muted">' + 'Source:' + pg(c.p) + '</p></div>' : '<p class="fcard__hint">Say the answer to yourself, then tap the card or press Space.</p>') +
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
  AFTER.review = function (scope) { if (scope) { fcRender(); noteVisit('#/review/' + scope, 'Flashcards: ' + (scope === 'all' ? 'all chapters' : chName(scope)), ''); } };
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
      return { id: q.id, tag: chName(q.ch), prompt: esc(q.q), opts: opts, why: '<p>' + esc(q.why) + pg(q.p) + '</p>' };
    });
  }
  VIEWS.quiz = function (scope) {
    var best = store.get('quizBest', null) || {};
    if (!scope) {
      return page(head('Quiz', 'Multiple-choice questions written from the book. Each answer comes with the reason and the book page.') +
        '<a class="row" href="#/quiz/mix"><span class="row__ico">' + icon('quiz') + '</span><span><h3>Mixed round</h3><p>10 questions from all chapters, weakest first</p></span><span></span></a>' +
        '<h2>By chapter</h2><div class="stack">' + CH.map(function (c) {
          var n = QUIZ.filter(function (q) { return q.ch === c.n; }).length;
          return '<a class="row row--sm" href="#/quiz/' + c.n + '"><span class="row__n">' + chBadge(c) + '</span><span><h3>' + esc(c.title) + '</h3><p>' + plural(n, 'question') + (best[c.n] !== undefined ? ' · best ' + best[c.n] + '%' : '') + '</p></span><span></span></a>';
        }).join('') + '</div>');
    }
    if (scope === 'mix') return mcqPage('Quiz: mixed round', '', ['#/quiz', 'Quiz'], { key: 'quiz', items: quizItems(pickSession('quiz', QUIZ, 10)), back: ['#/quiz', 'All quizzes'] });
    var c = chOf(scope); if (!c) return missingView();
    return mcqPage('Quiz: ' + chName(c.n), c.title, ['#/quiz', 'Quiz'], { key: 'quiz', items: quizItems(shuffle(QUIZ.filter(function (q) { return q.ch === c.n; }))), back: ['#/chapter/' + c.n, 'Back to chapter'], bestKey: c.n });
  };
  AFTER.quiz = function (scope) { if (scope) { mcqRender(); noteVisit('#/quiz/' + scope, 'Quiz: ' + (scope === 'mix' ? 'mixed round' : chName(scope)), ''); } };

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
      ['#/models', 'flow', 'Model maps', 'Rebuild each disorder’s cognitive model step by step.', Object.keys(doneMap('model')).length + ' of ' + MODELS.length + ' rebuilt'],
      ['#/worksheets', 'sheet', 'Worksheets', 'Thought register, pie chart, continuum, activity schedule and fear hierarchy as fillable forms.', '5 tools, with the book’s worked examples'],
      ['#/writeup', 'pen', 'Case write-up coach', 'Draft a case in the Chapter 4 format with a word count per section.', 'Four sections'],
      ['#/goals', 'flag', 'Problem list and goals', 'Turn vague wishes into specific, realistic treatment goals.', Object.keys(store.get('goals', null) || {}).length + ' of ' + (EX.goalDrill || []).length + ' rewritten'],
      ['#/drill/pd', 'grid', 'Which personality disorder?', 'Match core beliefs and strategies to the disorder.', statLine('pd', (EX.pdBeliefs || []).map(function (x, i) { return { id: 'pb' + i }; }))]
    ];
    return page(head('Practice', 'CBT is a skill. These drills make you use the book’s ideas, not just recall them.') +
      '<div class="stack">' + rows.map(function (r) { return '<a class="row" href="' + r[0] + '"><span class="row__ico">' + icon(r[1]) + '</span><span><h3>' + r[2] + '</h3><p>' + r[3] + '</p><p class="row__meta">' + esc(r[4]) + '</p></span><span></span></a>'; }).join('') + '</div>' +
      '<h2>Reference for sessions</h2><div class="chips"><a class="chip" href="#/socratic">Socratic questions</a><a class="chip" href="#/coping">Coping cards</a><a class="chip" href="#/compare">Compare models</a><a class="chip" href="#/safety-plan">Safety plan walkthrough</a><a class="chip" href="#/tagalog">Sa Tagalog</a><a class="chip" href="#/pd-beliefs">Personality disorder beliefs</a><a class="chip" href="#/ctr">CT-R for psychosis</a><a class="chip" href="#/tools">Tool library</a></div>' +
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
        return { id: w.id, tag: chName(w.ch) + ' · ' + srcTag(w.src), prompt: esc(w.stem), opts: shuffle(opts), why: '<p>' + esc(w.why) + pg(w.p) + '</p>' + (a ? '<p><a href="#/tool/' + encodeURIComponent(a.id) + '">Open “' + esc(a.name) + '” in the tool library</a></p>' : '') };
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
  AFTER.drill = function (which) { mcqRender(); var names = { sorter: 'Cognitive model sorter', errors: 'Anxiety error spotter', tool: 'Which tool?', flaws: 'What is missing?', pd: 'Which personality disorder?' }; if (names[which]) noteVisit('#/drill/' + which, names[which], 'Practice'); };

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
      o = [{ label: a.label, ok: true }].concat(shuffle(other).slice(0, 3).map(function (x) { return { label: 'I’m ' + (/^(outcast)$/i.test(x) ? 'an ' : /^(loner|failure|loser)$/i.test(x) ? 'a ' : '') + x.toLowerCase() + '.', ok: false }; }));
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
        return '<h2>' + chNum(c) + esc(c.title) + '</h2><div class="stack">' + ms.map(function (m) { return '<a class="row row--sm" href="#/model/' + esc(m.id) + '"><span class="row__ico">' + icon('flow') + '</span><span><h3>' + esc(m.title) + '</h3><p>' + plural(m.steps.length, 'step') + (m.p ? ' · p. ' + m.p : '') + '</p></span>' + (done[m.id] ? '<span class="badge badge--ok">Rebuilt</span>' : '<span></span>') + '</a>'; }).join('') + '</div>';
      }).join('') +
      '<div class="callout"><p class="callout__title">About these maps</p>Where the book prints a diagram, the map follows it. Where the book describes a model in prose, the chain is assembled from that description. The page number takes you to the source.</div>');
  };
  VIEWS.model = function (id, mode) {
    var m = byId(MODELS, id); if (!m) return missingView();
    if (mode === 'test') { mt = { m: m, i: 0, wrong: 0, msg: '' }; return page(head('Rebuild: ' + m.title, 'Choose each step in order.', ['#/model/' + m.id, 'Model map']) + '<div id="mt-root"></div>'); }
    return page(head(m.title, chName(m.ch) + (m.p ? ' · book page ' + m.p : ''), ['#/models', 'Model maps']) +
      (m.intro ? '<p class="lead">' + defined(m.intro) + '</p>' : '') +
      '<div class="model">' + m.steps.map(function (s, i) { return '<div class="model__n"><p class="model__l"><span class="model__k">' + (i + 1) + '</span>' + esc(s.label) + '</p><p class="model__d">' + defined(s.detail) + '</p></div>'; }).join('<div class="model__a" aria-hidden="true">↓</div>') + '</div>' +
      (m.notes && m.notes.length ? '<h2>Notes</h2><ul class="prose">' + m.notes.map(function (n) { return '<li>' + defined(n) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="actions"><a class="btn btn--solid" href="#/model/' + esc(m.id) + '/test">Rebuild it from memory</a> <a class="btn" href="#/chapter/' + m.ch + '">' + chName(m.ch) + ' notes</a></p>');
  };
  function mtRender() {
    var root = $('#mt-root'); if (!root || !mt) return;
    var m = mt.m, html = '<div class="model">' + m.steps.slice(0, mt.i).map(function (s, i) { return '<div class="model__n"><p class="model__l"><span class="model__k">' + (i + 1) + '</span>' + esc(s.label) + '</p></div>'; }).join('<div class="model__a" aria-hidden="true">↓</div>') + '</div>';
    if (mt.i >= m.steps.length) {
      if (mt.links) store.set('done:' + m.id, today()); else markDone('model', m.id);
      root.innerHTML = html + '<div class="callout callout--good"><p class="callout__title">' + (mt.links ? 'In order' : 'Model rebuilt') + '</p>' + (mt.wrong ? plural(mt.wrong, 'wrong turn') + '. Try once more tomorrow.' : 'No wrong turns.') + '</div><p class="actions">' + (mt.links || '<a class="btn btn--solid" href="#/models">More models</a> <a class="btn" href="#/model/' + esc(m.id) + '">See the full map</a>') + '</p>';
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
        return '<section class="tl"><h2>' + chNum(c) + esc(c.title) + '</h2><div class="stack">' + ts.map(function (x) { return '<a class="row row--sm tl__i" data-k="' + esc((x.name + ' ' + x.what).toLowerCase()) + '" href="#/tool/' + encodeURIComponent(x.id) + '"><span class="row__ico">' + icon('tool') + '</span><span><h3>' + esc(x.name) + '</h3><p>' + esc(x.what) + '</p></span><span></span></a>'; }).join('') + '</div></section>';
      }).join(''));
  };
  AFTER.tools = function () {
    var q = $('#tq'); if (!q) return;
    q.addEventListener('input', function () { var v = q.value.trim().toLowerCase(); $all('.tl').forEach(function (sec) { var n = 0; $all('.tl__i', sec).forEach(function (el) { var on = !v || el.getAttribute('data-k').indexOf(v) > -1; el.hidden = !on; if (on) n++; }); sec.hidden = n === 0; }); });
  };
  VIEWS.tool = function (id) {
    var x = toolById(id); if (!x) return missingView();
    return page(head(x.name, chName(x.ch) + (x.p ? ' · book page ' + x.p : ''), ['#/tools', 'Tool library']) +
      '<div class="card"><p class="card__k">What it is</p><p>' + defined(x.what) + '</p>' + (x.when ? '<p class="card__k">When to use it</p><p>' + defined(x.when) + '</p>' : '') + '</div>' +
      (x.how && x.how.length ? '<h2>How to run it</h2><ol class="steps prose">' + x.how.map(function (s) { return '<li>' + defined(s) + '</li>'; }).join('') + '</ol>' : '') +
      '<p class="actions"><a class="btn" href="#/chapter/' + x.ch + '">' + chName(x.ch) + ' notes</a> <a class="btn" href="#/drill/tool">Practise: Which tool?</a></p>');
  };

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
        { k: 'relax', label: 'Relax: re-rate the emotion (0 to 10, or in words)', type: 'text' },
        { k: 'respond', label: 'Respond: the effective action you will take', type: 'area' }
      ], example: 'amy', exName: 'Amy’s thought register from the book (p. 95)' },
    pie: { name: 'Responsibility pie chart', p: 98, tool: '5:pie-chart', what: 'List every factor behind an outcome and give each a share, so one person is not holding 100 percent.',
      fields: [
        { k: 'event', label: 'Event or situation', type: 'area' },
        { k: 'rows', label: 'Factors that could be contributing', type: 'rows', cols: [{ k: 'f', label: 'Factor', type: 'text' }, { k: 'pc', label: '%', type: 'num', max: 100 }], min: 4, add: 'Add a factor' },
        { k: 'reason', label: 'A more reasonable percentage for your own part', type: 'num', max: 100 }
      ], example: 'pie', exName: 'The book’s example: a child misbehaving at school (p. 98). You assign the percentages.' },
    continuum: { name: 'Cognitive continuum analysis', p: 100, tool: '5:continuum', what: 'Place a worst-case conclusion on a line from worst to best, one dimension at a time.',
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
      var ms = (d.rows || []).filter(function (r) { return r && r[1] && r[2] !== '' && r[2] !== undefined; }).map(function (r) { return { a: r[1], m: Number(r[2]) }; });
      if (ms.length < 2) return '<p class="muted">Fill in at least two hours to see a summary.</p>';
      var avg = ms.reduce(function (a, x) { return a + x.m; }, 0) / ms.length, srt = ms.slice().sort(function (a, b) { return b.m - a.m; });
      h = '<div class="card"><p class="card__k">Summary</p><p>Average mood ' + avg.toFixed(1) + ' of 10 over ' + plural(ms.length, 'hour') + '.</p><p>Highest: ' + esc(srt[0].a) + ' (' + srt[0].m + '). Lowest: ' + esc(srt[srt.length - 1].a) + ' (' + srt[srt.length - 1].m + ').</p></div>';
    } else if (id === 'hierarchy') {
      var it = (d.rows || []).filter(function (r) { return r && r[0] && r[1] !== '' && r[1] !== undefined; }).map(function (r) { return { s: r[0], u: Number(r[1]) }; }).sort(function (a, b) { return a.u - b.u; });
      if (it.length < 2) return '<p class="muted">Rate at least two situations to see the ladder.</p>';
      h = '<div class="card"><p class="card__k">Your ladder, least to most distressing</p><ol class="steps">' + it.map(function (x) { return '<li>' + esc(x.s) + ' <strong>(' + x.u + ')</strong></li>'; }).join('') + '</ol><p class="muted">Start low and move up as confidence grows. If a step is too high, shorten it or step back down.' + pg(120) + '</p></div>';
    } else if (id === 'thought') {
      var b = Number(d.intensity), a = Number(d.relax);
      if (d.intensity !== undefined && d.intensity !== '' && d.relax !== undefined && String(d.relax).trim() !== '' && !isNaN(a) && !isNaN(b)) h = '<p class="' + (a < b ? 'verdict is-right' : 'muted') + '">Distress ' + b + ' → ' + a + (a < b ? '. The reframe lowered it.' : '.') + '</p>';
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
        return '<h2>' + chNum(c) + esc(c.title) + '</h2><div class="cc">' + cs.map(function (x) { return '<div class="cc__c"><p class="cc__t">' + esc(x.title) + pg(x.p) + '</p><ul class="tight">' + x.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
      }).join(''));
  };

  /* ---------- Compare models ---------- */
  TITLES.compare = 'Compare models';
  var CMP_PAIRS = [['panic', 'illness-anxiety'], ['gad', 'ocd'], ['social-anxiety', 'specific-phobia'], ['general-anxiety', 'anger'], ['relapse', 'self-harm'], ['general-anxiety', 'psychosis']];
  VIEWS.compare = function (a, b) {
    var A = byId(MODELS, a), B = byId(MODELS, b);
    function sel(id, cur) { return '<label class="sr-only" for="' + id + '">' + (id === 'cmp-a' ? 'First model' : 'Second model') + '</label><select class="field" id="' + id + '"><option value="">Choose a model</option>' + CH.map(function (c) { var ms = MODELS.filter(function (m) { return m.ch === c.n; }); return ms.length ? '<optgroup label="' + chNum(c) + esc(c.title) + '">' + ms.map(function (m) { return '<option value="' + esc(m.id) + '"' + (m.id === cur ? ' selected' : '') + '>' + esc(m.title) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('') + '</select>'; }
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
      SEARCH_INDEX.push({ title: s.title, text: s.summary + ' ' + s.sections.map(function (x) { return x.h + ' ' + x.points.join(' '); }).join(' ') + ' ' + (s.interventions || []).map(function (x) { return x.name + ' ' + x.steps.join(' '); }).join(' '), href: '#/chapter/' + c.n + '/' + s.id, kind: chName(c.n) });
    });
  });
  (DEEP.walks || []).forEach(function (w) { SEARCH_INDEX.push({ title: w.title, text: w.kase + ' ' + w.steps.map(function (s) { return s.what; }).join(' ') + ' ' + w.lesson, href: '#/walk/' + w.id, kind: 'Case walkthrough' }); });

  function deepSubsHTML(c) {
    var subs = subsOf(c.n); if (!subs.length) return '';
    var rd = store.get('subread', null) || {};
    return '<h2 id="n-depth">In depth: ' + plural(subs.length, 'part') + '</h2><div class="stack">' + subs.map(function (s, i) {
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
    return page(head(s.title, chName(c.n) + ', part ' + (at + 1) + ' of ' + subs.length + ' · book pages ' + s.pages, ['#/chapter/' + c.n, chName(c.n) + ': ' + c.title]) +
      '<p class="lead">' + defined(s.summary) + '</p>' +
      '<p class="actions">' + (m ? '<a class="btn" href="#/model/' + esc(m.id) + '">Model map</a> ' : '') + '<button type="button" class="btn" data-subread="' + esc(k) + '" aria-pressed="' + (!!rd[k]) + '">' + (rd[k] ? 'Marked as read' : 'Mark as read') + '</button> ' + listenSlot('ch' + c.n + '/' + s.id) + '</p>' +
      secBlock(s.sections.map(function (x, i) { return { id: 's-' + (i + 1), h: x.h }; }), notesHTML(s.sections, 's-')) +
      ((s.interventions || []).length ? '<h2>Interventions, step by step</h2>' + s.interventions.map(function (x) { return '<details class="iv"><summary>' + esc(x.name) + pg(x.p) + '</summary><ol class="steps">' + x.steps.map(function (st) { return '<li>' + defined(st) + '</li>'; }).join('') + '</ol></details>'; }).join('') : '') +
      ((s.pitfalls || []).length ? '<div class="callout callout--caution"><p class="callout__title">Watch for</p><ul class="tight">' + s.pitfalls.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>' : '') +
      '<p class="actions">' + (at > 0 ? '<a class="btn" href="#/chapter/' + c.n + '/' + esc(subs[at - 1].id) + '">‹ ' + esc(subs[at - 1].title) + '</a> ' : '') + (at < subs.length - 1 ? '<a class="btn btn--solid" href="#/chapter/' + c.n + '/' + esc(subs[at + 1].id) + '">' + esc(subs[at + 1].title) + ' ›</a>' : '<a class="btn btn--solid" href="#/chapter/' + c.n + '">Back to ' + chName(c.n) + '</a>') + '</p>');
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
    return page(head(w.title, 'How the book does it · ' + chName(w.ch) + (w.p ? ' · book page ' + w.p : ''), ['#/chapter/' + w.ch, chName(w.ch)]) +
      '<div class="card vign"><p class="card__k">The case</p><p>' + esc(w.kase) + '</p></div><div id="wk-root"></div>');
  };
  function wkRender(focus) {
    var root = $('#wk-root'); if (!root || !wk) return;
    var w = wk.w, all = wk.n >= w.steps.length;
    root.innerHTML = '<ol class="chain">' + w.steps.slice(0, wk.n).map(function (s, i) { return '<li class="chain__n' + (/question|intervention|clinician|homework/i.test(s.stage) ? ' chain__n--do' : '') + '"><span class="chain__k">' + (i + 1) + '. ' + esc(s.stage) + '</span>' + defined(s.what) + '</li>'; }).join('') + '</ol>' +
      (all ? '<div class="callout callout--good"><p class="callout__title">The lesson</p>' + esc(w.lesson) + '</div><p class="actions"><a class="btn btn--solid" href="#/chapter/' + w.ch + '">Back to ' + chName(w.ch) + '</a> <button type="button" class="btn" id="wk-again">Go through it again</button></p>'
        : '<p class="muted">Step ' + wk.n + ' of ' + w.steps.length + '. Before you go on: what would you expect next, or what would you do?</p><p class="actions"><button type="button" class="btn btn--solid" id="wk-next">Show the next step</button> <button type="button" class="link-btn" id="wk-all">Show all</button></p>');
    var nx = $('#wk-next'); if (nx) { nx.addEventListener('click', function () { wk.n++; wkRender(true); }); if (focus) nx.focus({ preventScroll: true }); }
    var al = $('#wk-all'); if (al) al.addEventListener('click', function () { wk.n = w.steps.length; wkRender(); });
    var ag = $('#wk-again'); if (ag) ag.addEventListener('click', function () { wk.n = 1; wkRender(); window.scrollTo(0, 0); });
    if (all) markDone('walk', w.id);
    if (focus) { var last = root.querySelector('.chain li:last-child'); if (last && last.scrollIntoView) last.scrollIntoView({ block: 'nearest' }); }
  }
  AFTER.walk = function (id) { var w = byId(DEEP.walks || [], id); if (w) { wkRender(); noteVisit('#/walk/' + id, w.title, 'Case walkthrough'); } };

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

  /* ===== Router ===== */
  function parts() {
    var h = location.hash.replace(/^#\/?/, '');
    return h.split('/').filter(Boolean).map(function (p) { try { return decodeURIComponent(p); } catch (e) { return p; } });
  }
  function titleFor(key) {
    if (has(TITLES, key)) return TITLES[key];
    if (has(SHELL_TITLES, key)) return t(SHELL_TITLES[key]);
    for (var i = 0; i < NAV.length; i++) if (NAV[i].href === '#/' + key) return navLabel(NAV[i]);
    return key;
  }
  var view = { key: null, cleanup: null };   // the present engine (js/present.js) sets a cleanup for its keys and clock
  function setView(key, html, title) {
    if (view.cleanup) { var bye = view.cleanup; view.cleanup = null; bye(); }
    view.key = key;
    main.innerHTML = html;
    document.title = title ? title + ' — ' + APP_NAME : APP_NAME;
    buildNav();
    updateNavBadges();
  }
  function route(opts) {
    opts = opts || {};
    closeSuggest(); closeDrawer();
    var p = parts(), key = p.length ? p[0] : 'home', restoreY = null;
    if (!opts.keepScroll) {
      scrollMemo[scrollKey] = window.scrollY;                 // the page we are leaving
      scrollKey = location.hash || '#/';
      restoreY = fromHistory && scrollMemo.hasOwnProperty(scrollKey) ? scrollMemo[scrollKey] : null;
      fromHistory = false;
    }
    var html, title, args = p.slice(1);
    if (key === 'c' && args[1] === 'present' && window.SP.chapterRoutes) {   // Present mode: #/c/<chapter>/present[/slide]
      var talkCh = talk(args[0]);
      if (talkCh) { if (view.key && view.key.indexOf('present:') === 0) view.key = null; window.SP.chapterRoutes.present(talkCh, args[2]); return; }
    }
    if (key !== 'missing' && Object.prototype.hasOwnProperty.call(VIEWS, key) && typeof VIEWS[key] === 'function') {
      html = VIEWS[key].apply(null, args); title = titleFor(key);
    } else {
      key = 'missing'; html = missingView(); title = t('notfound.title');
    }
    setView(key, html, title);
    if (AFTER[key]) AFTER[key].apply(null, args);
    if (opts.focus) main.focus({ preventScroll: true });
    if (opts.keepScroll) return;
    if (restoreY !== null) { window.requestAnimationFrame(function () { window.scrollTo(0, restoreY); }); return; }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { syncHist(); route({ focus: true }); });
  main.addEventListener('change', function (e) {   // About > Settings
    var n = e.target && e.target.name, v = e.target && e.target.value;
    if (n === 'lang') { setLang(v); var again = main.querySelector('input[name="lang"]:checked'); if (again) again.focus(); }
    else if (n === 'theme') setTheme(v);
    else if (n === 'skin' && window.Skins) Skins.set(v);
    else if (n === 'aboutTextSize') { store.set('textSize', v); applyTextSize(v); }
  });
  main.addEventListener('click', function (e) {
    var f = e.target.closest ? e.target.closest('.search-page .filter[data-kind]') : null;
    if (f) { searchKind = f.getAttribute('data-kind'); route({ keepScroll: true }); }
  });

  /* ===== Mobile tab bar: hides on scroll down, shows on scroll up ===== */
  (function initTabbar() {
    var lastY = window.scrollY, hold = 0, ticking = false;
    // Guard both: classList.add/remove rewrite the attribute even when nothing changes,
    // which would re-fire the MutationObserver below forever.
    function show() { if (document.body.classList.contains('tabbar-hidden')) document.body.classList.remove('tabbar-hidden'); }
    function hide() { if (!document.body.classList.contains('tabbar-hidden')) document.body.classList.add('tabbar-hidden'); }
    function update() {
      ticking = false;
      var y = window.scrollY, dy = y - lastY, max = document.documentElement.scrollHeight - window.innerHeight;
      var a = document.activeElement;
      var typing = !!(a && a.matches && a.matches('input, textarea, select'));
      if (Date.now() < hold || document.body.classList.contains('drawer-open') || typing || y < 80 || y > max - 80) { show(); lastY = y; }
      else if (dy > 10) { hide(); lastY = y; }
      else if (dy < -6) { show(); lastY = y; }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('hashchange', function () { hold = Date.now() + 700; show(); });
    document.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('input, textarea, select')) show(); });
    new MutationObserver(function () { if (document.body.classList.contains('drawer-open')) show(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  })();

  /* ===== Backup: export / import / undo (everything stored under PREFIX) ===== */
  var BK_APP = 'cbt', BK_UNDO = BK_APP + ':undo-import';
  function bkCollect() {
    var data = {};
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(PREFIX) === 0) data[k.slice(PREFIX.length)] = localStorage.getItem(k);
      }
    } catch (e) {}
    return data;
  }
  function bkReplace(data) {
    var keys = [];
    for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(PREFIX) === 0) keys.push(k); }
    keys.forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(data).forEach(function (k) { localStorage.setItem(PREFIX + k, data[k]); });
  }
  function bkSummary(data) {
    var n = Object.keys(data || {}).filter(function (k) { return k !== 'lastBackup'; }).length;
    return n ? tf(n === 1 ? 'backup.item1' : 'backup.itemN', { n: n }) : t('backup.nothing');
  }
  function bkDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString(locale(), { year: 'numeric', month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
  }
  function bkStatus(msg, isErr) {
    var el = document.getElementById('bk-status');
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('is-error', !!isErr);
  }
  function bkPaint() {
    var meta = document.getElementById('bk-meta'), un = document.getElementById('bk-undo');
    var last = store.get('lastBackup', null);
    if (meta) meta.textContent = tf('backup.onDevice', { summary: bkSummary(bkCollect()) }) + ' ' + (last && bkDate(last) ? tf('backup.lastExported', { date: bkDate(last) }) : t('backup.notExported'));
    var has = false;
    try { has = !!localStorage.getItem(BK_UNDO); } catch (e) {}
    if (un) un.hidden = !has;
  }
  function bkExport() {
    var now = new Date();
    store.set('lastBackup', now.toISOString());
    var data = bkCollect();
    var payload = { app: BK_APP, format: 1, exported: now.toISOString(), attribution: ATTRIBUTION, summary: bkSummary(data), data: data };
    var name = BK_APP + '-backup-' + now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()) + '.json';
    var json = JSON.stringify(payload, null, 1);
    var standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
    var file = null;
    try { file = new File([json], name, { type: 'application/json' }); } catch (e) {}
    if (standalone && file && navigator.canShare && navigator.canShare({ files: [file] })) {
      // Installed apps on phones cannot always download files; the share sheet can save to Files or send it on.
      navigator.share({ files: [file], title: tf('backup.shareTitle', { app: APP_NAME }) }).then(function () {
        bkStatus(t('backup.shared')); bkPaint();
      }).catch(function () { bkStatus(t('backup.exportCancelled')); });
      return;
    }
    var url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    bkStatus(tf('backup.saved', { name: name }));
    bkPaint();
  }
  function bkImport(file) {
    if (!file) return;
    var reader = new FileReader();
    var bad = tf('backup.notBackup', { app: APP_NAME });
    reader.onerror = function () { bkStatus(t('backup.unreadable'), true); };
    reader.onload = function () {
      var p;
      try { p = JSON.parse(reader.result); } catch (e) { bkStatus(bad, true); return; }
      var ok = p && p.app === BK_APP && p.data && typeof p.data === 'object' &&
        Object.keys(p.data).every(function (k) { return typeof p.data[k] === 'string' && k.length < 80; });
      if (ok) Object.keys(p.data).forEach(function (k) { try { JSON.parse(p.data[k]); } catch (e) { ok = false; } });
      if (!ok) { bkStatus(bad, true); return; }
      var msg = tf('backup.confirmImport', { date: bkDate(p.exported) || t('backup.unknownDate'), backup: bkSummary(p.data), device: bkSummary(bkCollect()) });
      if (!window.confirm(msg)) { bkStatus(t('backup.importCancelled')); return; }
      try {
        localStorage.setItem(BK_UNDO, JSON.stringify({ saved: new Date().toISOString(), data: bkCollect() }));
        bkReplace(p.data);
      } catch (e) { bkStatus(t('backup.importFailed'), true); return; }
      bkStatus(t('backup.imported'));
      setTimeout(function () { location.reload(); }, 700);
    };
    reader.readAsText(file);
  }
  function bkUndo() {
    var snap; try { snap = JSON.parse(localStorage.getItem(BK_UNDO)); } catch (e) {}
    if (!snap || !snap.data) { bkPaint(); return; }
    if (!window.confirm(tf('backup.confirmUndo', { summary: bkSummary(snap.data) }))) return;
    try { bkReplace(snap.data); localStorage.removeItem(BK_UNDO); } catch (e) { bkStatus(t('backup.undoFailed'), true); return; }
    bkStatus(t('backup.restored'));
    setTimeout(function () { location.reload(); }, 700);
  }
  (function initBackup() {
    var ex = document.getElementById('bk-export'), fi = document.getElementById('bk-file'), un = document.getElementById('bk-undo');
    if (!ex || !fi) return;
    ex.addEventListener('click', bkExport);
    fi.addEventListener('change', function () { bkImport(fi.files && fi.files[0]); fi.value = ''; });
    if (un) un.addEventListener('click', bkUndo);
    bkPaint();
  })();

  /* ===== Language switching: static markup (data-i18n / data-i18n-attr in index.html), then re-render ===== */
  function applyStatic() {
    document.documentElement.setAttribute('lang', lang);
    var els = document.querySelectorAll('[data-i18n]'), i, v;
    for (i = 0; i < els.length; i++) { v = t(els[i].getAttribute('data-i18n')); if (v !== els[i].getAttribute('data-i18n')) els[i].textContent = v; }
    els = document.querySelectorAll('[data-i18n-attr]');
    for (i = 0; i < els.length; i++) {
      var pairs = els[i].getAttribute('data-i18n-attr').split(';');
      for (var j = 0; j < pairs.length; j++) {
        var at = pairs[j].indexOf(':'), key = pairs[j].slice(at + 1);
        if (at > 0 && t(key) !== key) els[i].setAttribute(pairs[j].slice(0, at), t(key));
      }
    }
    var brand = document.querySelector('.brand');
    if (brand) brand.setAttribute('aria-label', tf('brand.home', { name: APP_NAME }));
    var panel = document.getElementById('textSizePanel');
    if (panel) panel.setAttribute('aria-label', t('textsize.title'));
    labelCollapse();
    applyTheme(getTheme());
  }
  function setLang(l) {
    lang = l === 'tl' ? 'tl' : 'en';
    store.set('lang', lang);
    applyStatic();
    bkPaint();
    var panel = document.getElementById('textSizePanel');
    if (panel && !panel.hidden) { panel.hidden = true; var tb = document.getElementById('textSizeBtn'); if (tb) tb.setAttribute('aria-expanded', 'false'); }
    route({ keepScroll: true });   // re-render the current view and the menu in the new language
  }

  window.SP._app.setView = setView; window.SP._app.view = view; window.SP._app.route = route;

  /* ===== Start ===== */
  applyStatic();
  route();

  /* ===== Service worker (https or localhost only) ===== */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
