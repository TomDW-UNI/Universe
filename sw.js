/* Zorgt dat Universe ook zonder bereik opent. Toont meteen de bewaarde pagina en haalt op de
   achtergrond de nieuwste op; is die anders, dan krijgt de pagina daar een seintje van. */
const KAST = 'universe-schil';
const BESTANDEN = ['./', 'config.js', 'manifest.webmanifest', 'icoon-180.png', 'icoon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(KAST).then(c => Promise.all(BESTANDEN.map(b => c.add(new Request(b, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;            // gegevens gaan altijd rechtstreeks naar de server
  const pagina = e.request.mode === 'navigate', sleutel = pagina ? './' : u.pathname.split('/').pop();
  e.respondWith(caches.open(KAST).then(async c => {
    const oud = await c.match(sleutel);
    const nieuw = fetch(pagina ? './' : e.request.url, { cache: 'no-cache' }).then(async r => {
      if (!r.ok) return r;
      const kopie = r.clone();
      if (oud && (pagina || sleutel === 'config.js')) {
        const a = await oud.clone().text(), b = await r.clone().text();
        if (a !== b) { await c.put(sleutel, kopie); (await self.clients.matchAll()).forEach(k => k.postMessage('nieuw')); return r; }
      } else await c.put(sleutel, kopie);
      return r;
    });
    if (oud) { e.waitUntil(nieuw.catch(() => {})); return oud; }
    return nieuw;
  }));
});
