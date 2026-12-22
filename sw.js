// فرات — عامل الخلفية: إشعارات بس، بدون تخزين (حتى كل تحديث يوصل فوراً)
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {} } catch (_) { d = { body: e.data && e.data.text() } }
  const n = Object.assign({}, d.data || {}, d.notification || {}, d.title ? d : {});
  e.waitUntil(self.registration.showNotification(n.title || 'فرات', {
    body: n.body || '', icon: 'icon-192.png', badge: 'icon-192.png', dir: 'rtl', lang: 'ar',
    tag: n.tag || 'fourat', renotify: true, requireInteraction: !!n.urgent,
    vibrate: [300, 120, 300, 120, 600], data: { url: n.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.navigate(url).catch(() => { }); return c.focus() } }
    return self.clients.openWindow(url);
  }));
});
