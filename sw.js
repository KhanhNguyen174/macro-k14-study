// Offline shell for the published, encrypted site. Learning content is cached only
// as content.enc; decrypted content remains in memory in the page.
const CACHE = 'mk14macro-shell-v2';
const SHELL = [
  './',
  './index.html',
  './content.enc',
  './css/base.css',
  './css/components.css', './css/marker.css',
  './css/print.css',
  './css/tokens.css',
  './fonts/fonts.css',
  './fonts/archivo-latin-ext-wdth-normal.woff2',
  './fonts/archivo-latin-wdth-normal.woff2',
  './fonts/archivo-vietnamese-wdth-normal.woff2',
  './fonts/literata-latin-ext-opsz-italic.woff2',
  './fonts/literata-latin-ext-opsz-normal.woff2',
  './fonts/literata-latin-opsz-italic.woff2',
  './fonts/literata-latin-opsz-normal.woff2',
  './fonts/literata-vietnamese-opsz-italic.woff2',
  './fonts/literata-vietnamese-opsz-normal.woff2',
  './vendor/katex/katex.min.css',
  './vendor/katex/katex.min.js',
  './vendor/katex/fonts/KaTeX_AMS-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2',
  './vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2',
  './vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Main-Bold.woff2',
  './vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2',
  './vendor/katex/fonts/KaTeX_Main-Italic.woff2',
  './vendor/katex/fonts/KaTeX_Main-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2',
  './vendor/katex/fonts/KaTeX_Math-Italic.woff2',
  './vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2',
  './vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2',
  './vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Script-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size1-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size2-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size3-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Size4-Regular.woff2',
  './vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  './js/app.js',
  './js/ask.js',
  './js/backup.js',
  './js/chart.js',
  './js/crypto.js',
  './js/labs/bride.js',
  './js/labs/debt.js',
  './js/labs/euler.js',
  './js/labs/fertility.js',
  './js/labs/growth.js',
  './js/labs/kit.js',
  './js/labs/ramsey.js',
  './js/labs/rbc.js',
  './js/labs/registry.js',
  './js/labs/solow.js',
  './js/labs/stability.js',
  './js/labs/traps.js',
  './js/labs/twoperiod.js',
  './js/loader.js', './js/marker.js',
  './js/math.js',
  './js/models/growth.js',
  './js/models/linear.js',
  './js/models/olg.js',
  './js/models/ramsey.js',
  './js/models/rbc.js',
  './js/models/solow.js',
  './js/models/traps.js',
  './js/models/twoperiod.js',
  './js/numparse.js',
  './js/parts.js',
  './js/plates.js',
  './js/slots.js',
  './js/solvers/growth.js',
  './js/solvers/index.js',
  './js/solvers/olg.js',
  './js/solvers/ramsey.js',
  './js/solvers/util.js',
  './js/srs.js',
  './js/store.js',
  './js/unlock.js',
  './js/views/home.js',
  './js/views/notes.js',
  './js/views/practice.js',
  './js/views/read.js',
  './js/views/study.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('mk14macro-shell-') && key !== CACHE).map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/content/')) return; // never cache plain content/ files in dev mode
  event.respondWith(fetch(request).then((response) => {
    if (!response.ok) return response;
    return caches.open(CACHE).then((cache) => cache.put(request, response.clone())).then(() => response);
  }).catch(async () => {
    const cached = await caches.match(request);
    if (cached) return cached;
    if (request.mode === 'navigate') return caches.match('./index.html');
    return Response.error();
  }));
});
