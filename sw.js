/* Keeps the whole app on the iPad so it opens with no internet.
   VERSION is set by `npm run stamp`; run that after changing any file. */
const VERSION = 'ipad-games-19d71623f6';
/* Named after this folder too, so another app on the same website is left alone. */
const OWN = 'ipad-games ' + new URL('./', self.location).pathname + ' ', CACHE = OWN + VERSION;
const ART = ['haywain', 'poppies', 'sunflowers', 'bridge', 'adresse', 'regatta', 'parasol', 'boating', 'blossom', 'bedroom', 'cliffs', 'planes', 'antibes', 'roses', 'seine', 'hunters', 'venice', 'starry', 'derby', 'moulin', 'jatte', 'montmartre', 'ramsgate', 'wivenhoe'];
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/content.js', 'js/quiz.js', 'js/rules.js', 'js/drawings.js', 'js/plates.js', 'js/core.js', 'js/main.js',
  ...['sudoku', 'jigsaw', 'patience', 'fruit', 'search', 'quiz', 'draughts', 'pairs', 'screws', 'connect', 'pointers', 'memory', 'bubbles', 'sayings', 'puzzle', 'sort', 'paint', 'tunes'].map((n) => `js/games/${n}.js`),
  'assets/fonts/atkinson-400.woff2', 'assets/fonts/atkinson-700.woff2',
  'assets/icons/icon-180.png', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  ...ART.map((n) => `assets/art/${n}.jpg`)];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))); /* a new version waits until the app is next closed, so versions never mix */
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(OWN) && k !== CACHE).map((k) => caches.delete(k)))));
});
/* If the iPad has thrown away some of the saved files, collect the whole set
   again, but only if the website still has this same version. */
let mending = null;
function mend() {
  mending = mending || (async () => {
    const live = await (await fetch('sw.js', { cache: 'no-store' })).text();
    if (live.includes(`'${VERSION}'`)) await (await caches.open(CACHE)).addAll(FILES.map((f) => new Request(f, { cache: 'reload' })));
  })().catch(() => {}).then(() => { mending = null; });
  return mending;
}
const saved = async (req) => { try { return await (await caches.open(CACHE)).match(req, { ignoreSearch: true }); } catch (e) { return undefined; } };
const OURS = new Set(FILES.map((f) => new URL(f, self.location).pathname));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin || !OURS.has(url.pathname)) return;
  e.respondWith((async () => {
    const hit = await saved(e.request);
    if (hit) return hit;
    try {
      const r = await fetch(e.request);
      if (r.ok) e.waitUntil(mend());
      return r;
    } catch (err) {
      return (e.request.mode === 'navigate' && await saved('index.html')) || Response.error();
    }
  })());
});
