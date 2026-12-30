// Keeps the game on the device: it opens at once, also with no network. build.mjs writes a new cache name for every change.
const CACHE = 'overload-6c7a3f544cc0', FILES = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
  const r = await fetch(new Request(f, { cache: 'reload' })); if (!r.ok) throw new Error(f);
  // The site's servers can still hand out the page before this one for a while. Then try again later.
  if (f === './' && !(await r.clone().text()).includes('content="6c7a3f544cc0"')) throw new Error('old page'); await c.put(f, r);
}))).then(() => self.skipWaiting())));
// Other games live on the same address: only this game's old copies are removed.
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('overload-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
