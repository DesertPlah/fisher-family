// Fisher Family Adventures service worker: offline shell, scoped to this site only.
// Bump VERSION on every deploy that changes cached files.
const VERSION = 'ffa-v0.3.1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './v0.2/', './v0.2/index.html', './branch/', './branch/index.html', './branch/manifest.webmanifest', './icons/ff-192.png', './icons/ff-512.png', './icons/ff-maskable-512.png'];
// root = v0.2 (shelved for playtest), /v0.2/ = frozen copy, /branch/ = v0.3 work in progress
const fallbackFor = p => p.includes('/branch/') ? './branch/index.html' : p.includes('/v0.2/') ? './v0.2/index.html' : './index.html';
self.addEventListener('install', e => {
  e.waitUntil((async () => { const c = await caches.open(VERSION); await c.addAll(SHELL); await self.skipWaiting(); })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('ffa-') && k !== VERSION) await caches.delete(k); await self.clients.claim(); })());
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('.webmanifest')) {
    // network-first so new deploys show up at once; cached build when offline
    e.respondWith((async () => { const c = await caches.open(VERSION);
      try { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok) c.put(req, r.clone()); return r; }
      catch (_) { return (await c.match(req, { ignoreSearch: true })) || (await c.match(fallbackFor(url.pathname))) || Response.error(); } })());
    return;
  }
  e.respondWith((async () => { const c = await caches.open(VERSION); const hit = await c.match(req, { ignoreSearch: true });
    if (hit) return hit; const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; })());
});
