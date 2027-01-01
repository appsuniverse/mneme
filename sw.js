// Mneme Update 37 · version 5.10, kept on this device so it opens offline. The books themselves are kept by the app (IndexedDB), not here.
const CACHE = 'library-1c4258230a';
const FILES = ["./", "./index.html", "./catalogue.bin", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-1024.png", "./skin.jpg", "./skin-night.jpg"];
// a new version caches all its files first (fresh from the network), then takes over; the page shows "Update ready"
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// the app's own files always come from this version's copy, so its parts never mix with another version's
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.pdf$/i.test(u.pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: true}) || (e.request.mode === 'navigate' ? await c.match('./index.html') : null);
    if (hit) return hit;
    try { return await fetch(e.request); }
    catch (x) { return new Response('Mneme is offline and not yet kept on this device. Open it once while online.', {status: 503, headers: {'Content-Type': 'text/plain'}}); }
  }));
});
