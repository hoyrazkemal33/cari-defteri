// Uygulama dosyalarını telefonda saklar; internet yokken de açılır.
const CACHE = 'cari-defteri-v32';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
const FB_CACHE = 'cari-firebase-js';   // ortak defter kütüphanesi; güncellemelerde silinmez
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FB_CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Firebase kütüphane dosyaları: önce telefondaki kopya (sürüm numaralı, değişmez)
  if (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) {
    e.respondWith(caches.open(FB_CACHE).then(c => c.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok || n.type === 'opaque') c.put(e.request, n.clone()); return n; }))));
    return;
  }
  // Başka sitelere giden istekler (ör. Firestore bağlantısı) olduğu gibi internete gider
  if (u.origin !== self.location.origin) return;
  // Uygulama dosyaları: önce internetten dene (güncelleme gelsin), olmazsa saklanan kopyayı aç
  e.respondWith(
    fetch(e.request, {cache:'no-cache'}).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
