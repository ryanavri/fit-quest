/* Keeps a copy of what has been loaded so the app opens without signal.
 * App files are fetched fresh when online. Pictures, fonts and the SDK come from the copy. */
const CACHE = 'fitter-v1';
const KEEP = [/^https:\/\/www\.gstatic\.com\/firebasejs\//, /^https:\/\/fonts\.(googleapis|gstatic)\.com\//];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url), own = url.origin === self.location.origin;
  if (req.method !== 'GET' || url.pathname.startsWith('/__/') || !(own || KEEP.some((k) => k.test(req.url)))) return;
  const save = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; };
  const fresh = () => fetch(req).then(save);
  e.respondWith(!own || url.pathname.startsWith('/art/') ? caches.match(req).then((hit) => hit || fresh()) : fresh().catch(() => caches.match(req)));
});
