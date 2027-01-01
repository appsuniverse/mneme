// Mneme Update 38 · version 5.11, kept on this device so it opens offline. The books themselves are kept by the app (IndexedDB), not here.
const CACHE = 'library-7b45e5b67b';
const FILES = ["./", "./index.html", "./catalogue.bin", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./icon-1024.png", "./skin.jpg", "./skin-night.jpg"];
// a new version caches all its files first (fresh from the network), then takes over; the page shows "Update ready"
// 5.11: GitHub's caches can hand out an older copy for about 10 minutes after an upload, so each file is asked for with this
// version's own mark (?v=...), which those caches have never seen; and the app that arrived must be this version's (its
// SHA-256 starts with the mark), or the install stops and the version already here stays
const VER = CACHE.slice(8);
const fresh = async f => { const r = await fetch(new Request(f + (f.includes('?') ? '&' : '?') + 'v=' + VER, {cache: 'reload'})); if (!r.ok) throw new Error(f + ' ' + r.status); return r; };
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('');
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(CACHE), idx = await fresh('./index.html'), body = await idx.arrayBuffer();
  if (!(await hex(body)).startsWith(VER)) { await caches.delete(CACHE); throw new Error('this version is not fully published yet'); }
  const page = () => new Response(body, {headers: {'Content-Type': 'text/html; charset=utf-8'}});
  await c.put('./index.html', page()); await c.put('./', page());
  for (const f of FILES) if (f !== './' && f !== './index.html') await c.put(f, await fresh(f));
  await self.skipWaiting(); })()));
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
