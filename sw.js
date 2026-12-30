// Keeps the app usable without a connection. Online, the newest files always win.
const CACHE = 'wizard-score';
const FILES = ['./', 'style.css', 'rules.js', 'stats.js', 'chart.js', 'i18n.js', 'guide.js', 'fx.js', 'app.js', 'logo.svg', 'icon.svg', 'logo-180.png', 'logo-192.png', 'logo-512.png', 'manifest.webmanifest',
  'fonts/grenze-gotisch-latin-600-normal.woff2', 'fonts/alegreya-sans-latin-500-normal.woff2', 'fonts/alegreya-sans-latin-800-normal.woff2',
  'fonts/grenze-gotisch-latin-ext-600-normal.woff2', 'fonts/alegreya-sans-latin-ext-500-normal.woff2', 'fonts/alegreya-sans-latin-ext-800-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
