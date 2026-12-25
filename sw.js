// فرات — عامل الخلفية: الإشعارات + حفظ ملفات التطبيق اللي بيها رقم نسخة (?v=…) حتى يفتح أسرع.
// الصفحة نفسها (index.html) ما تنحفظ هنا أبداً، فكل تحديث يوصل فوراً: النسخة الجديدة = روابط جديدة.
const CACHE = 'fourat-files';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin || !u.searchParams.get('v') || !/\.(js|css|png|svg|mp3|woff2?)$/.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const hit = await c.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok && res.type === 'basic') {
      await c.put(r, res.clone());
      // نمسح النسخ القديمة من نفس الملف
      for (const k of await c.keys()) { const ku = new URL(k.url); if (ku.pathname === u.pathname && ku.search !== u.search) await c.delete(k) }
    }
    return res;
  })().catch(() => fetch(r)));
});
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
