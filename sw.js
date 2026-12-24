/* Offline support: network first, cached copy when offline. Bump VERSION on every publish.
   Cache names MUST start with this app's PREFIX: all isaymotion apps share one origin and one cache storage. */
const PREFIX = 'cbt-';
const VERSION = PREFIX + '1.9.0';
const CORE = ['./data/howto.js', './js/tour.js', './', './index.html', './js/offline.js', './offline-files.json', './css/app.css', './js/app.js', './css/present.css', './js/study-tools.js', './js/listen.js', './js/present.js', './js/pdf.js', './js/pdf-fonts.js', './data/app-meta.js', './data/changelog.js', './data/hospital.js', './data/strings.js', './data/chapters.js', './data/cards.js', './data/quiz.js', './data/glossary.js', './data/models.js', './data/drills.js', './data/extras.js', './data/deep.js', './js/skins.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'];
// The shared read-aloud player lives in its own repo. Kept so Listen (device voice) also works offline; the app runs without it.
// js/pptxgen.js and js/present-pptx.js (PowerPoint export) are left out: they load, and are kept, when first used.
const PLAYER = 'https://isaymotion.github.io/isabella-voice/voice.js';
self.addEventListener('install', (event) => {
  // add() one by one so a not-yet-uploaded icon cannot make the whole install fail
  event.waitUntil(caches.open(VERSION).then((c) => Promise.all(CORE.concat(PLAYER).map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // Only delete this app's own old caches: other study apps on isaymotion.github.io share this cache storage.
      .then((keys) => Promise.all(keys.filter((k) => k.indexOf(PREFIX) === 0 && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (/\/isabella-voice\/audio\//.test(req.url)) return;   // voice clips stream from the network and are never cached here
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
