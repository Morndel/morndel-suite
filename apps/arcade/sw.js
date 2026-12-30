const SHELL_CACHE = 'morndel-arcade-v3641-ts-swr';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './privacy/index.html'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL_CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('morndel-arcade-') && k !== SHELL_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => { if (e.request.method !== 'GET') return; const u = new URL(e.request.url); if (u.origin !== self.location.origin) return; e.respondWith(caches.match(e.request).then((c) => { const n = fetch(e.request).then((r) => { if (r && r.status === 200) { const cp = r.clone(); caches.open(SHELL_CACHE).then((ca) => ca.put(e.request, cp)); } return r; }).catch(() => c); return c || n; })); });
