/* Zorgt dat Universe ook zonder bereik opent. Met verbinding krijg je altijd de nieuwste pagina; duurt
   dat te lang of is er geen bereik, dan opent de laatst bewaarde. */
const KAST = 'universe-schil-2', WACHT_MS = 2500;
const BESTANDEN = ['./', 'config.js', 'manifest.webmanifest', 'icoon-180.png', 'icoon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(KAST).then(c => Promise.all(BESTANDEN.map(b => c.add(new Request(b, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil((async () => {
  const oud = (await caches.keys()).filter(k => k.startsWith('universe-schil') && k !== KAST);
  await Promise.all(oud.map(k => caches.delete(k)));
  await self.clients.claim();
  if (oud.length) await meld();                                                      // wie nog op een oudere versie zit, krijgt de knop Openen
})()));
async function meld() { (await self.clients.matchAll({ type: 'window' })).forEach(k => k.postMessage('nieuw')); }

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;            // gegevens gaan altijd rechtstreeks naar de server
  const pagina = e.request.mode === 'navigate';
  if (!pagina && u.search) return;                                                   // de versiecontrole gaat ook altijd het web op
  const sleutel = pagina ? './' : u.pathname.split('/').pop();
  e.respondWith((async () => {
    const kast = await caches.open(KAST), bewaard = await kast.match(sleutel);
    const vers = fetch(pagina ? './' : e.request.url, { cache: 'no-cache' }).then(async r => { if (r.ok) await kast.put(sleutel, r.clone()); return r; });
    if (!bewaard) return vers;
    e.waitUntil(vers.catch(() => {}));
    if (pagina) {
      const r = await Promise.race([vers.catch(() => null), new Promise(ok => setTimeout(ok, WACHT_MS))]);
      if (r && r.ok) return r;
    }
    return bewaard;
  })());
});
