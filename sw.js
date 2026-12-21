// Sayfa dosyalarını telefonda saklar: internet yokken de uygulama açılır, internet varken arkada yenilenir.
const SURUM = 'v13-modern-bottom-tabs';
const DOSYALAR = ['./', 'index.html', 'app.js', 'app.css', 'supabase.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== SURUM).map((x) => caches.delete(x)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(SURUM).then(async (c) => {
      const eski = await c.match(r, { ignoreSearch: true });
      const yeni = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => eski);
      return eski || yeni;
    })
  );
});
