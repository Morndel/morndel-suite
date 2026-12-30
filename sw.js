'use strict';
const SHELL_CACHE = 'morndel-studio-v3650-swr';
const MEDIA_VAULT_CACHE = 'morndel_studio-media-vault-v1';
const ALARM_STORE_CACHE = 'morndel_studio-alarm-store-v1';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys
        .filter((k) => k.startsWith('morndel-studio-') && k !== SHELL_CACHE)
        .map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.includes('__morndel_local_vault__')) return;
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.open(SHELL_CACHE).then(async (cache) => {
      const cached = await cache.match(req, { ignoreSearch: true });
      const networkPromise = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || networkPromise;
    })
  );
});

// Store armed alarms from the app so background sync / push handlers always have fresh timestamps
self.addEventListener('message', (event) => {
  const msg = event.data || {};
  if (msg.type === 'SYNC_ALARMS') {
    event.waitUntil(
      caches.open(ALARM_STORE_CACHE).then((cache) =>
        cache.put('./__morndel_alarms.json', new Response(JSON.stringify({
          syncedAt: msg.syncedAt || Date.now(),
          tz: msg.tz || 'Local',
          alarms: Array.isArray(msg.alarms) ? msg.alarms : []
        }), { headers: { 'Content-Type': 'application/json' } }))
      )
    );
  }
});

async function checkDueStoredAlarms() {
  try {
    const cache = await caches.open(ALARM_STORE_CACHE);
    const res = await cache.match('./__morndel_alarms.json');
    if (!res) return;
    const data = await res.json();
    const now = Date.now();
    const alarms = Array.isArray(data.alarms) ? data.alarms : [];
    for (const al of alarms) {
      const ms = Number(al.nextFireMs || al.triggerAtMs || 0);
      if (ms > 0 && ms <= now && (now - ms) < 15 * 60 * 1000) {
        await self.registration.showNotification('⏰ ' + (al.label || 'MORNDEL Alarm'), {
          body: `Alarm (${al.time || ''}) · Tap to open MORNDEL`,
          tag: 'morndel-alarm-' + (al.id || 'due'),
          icon: './icon-192.png',
          badge: './icon-192.png',
          renotify: true,
          requireInteraction: true,
          data: { url: './index.html?wake_alarm=' + encodeURIComponent(al.id || ''), alarmId: al.id || '', snoozeMins: al.snoozeMins || 5 },
          actions: [
            { action: 'snooze', title: `Snooze ${al.snoozeMins || 5}m` },
            { action: 'dismiss', title: 'Dismiss' }
          ]
        });
      }
    }
  } catch (_) {}
}

self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'morndel-alarm-check') {
    event.waitUntil(checkDueStoredAlarms());
  }
});

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) {}
  const tag = String(data.tag || 'morndel-alarm-push');
  const title = String(data.title || (tag.startsWith('morndel-alarm-') ? '⏰ MORNDEL Alarm' : 'MORNDEL'));
  const body = String(data.body || 'Tap to open MORNDEL.');
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      icon: './icon-192.png',
      badge: './icon-192.png',
      renotify: true,
      requireInteraction: tag.startsWith('morndel-alarm-'),
      data: { url: data.url || './index.html', alarmId: data.alarmId || '', snoozeMins: data.snoozeMins || 5 },
      actions: tag.startsWith('morndel-alarm-') ? [
        { action: 'snooze', title: `Snooze ${data.snoozeMins || 5}m` },
        { action: 'dismiss', title: 'Dismiss' }
      ] : []
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  const notif = event.notification;
  const action = event.action || '';
  const data = notif.data || {};
  notif.close();
  if (action === 'dismiss') return;
  const targetUrl = data.url || './index.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          c.postMessage({ type: 'ALARM_ACTION', action: action || 'open', alarmId: data.alarmId || '' });
          return c.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
