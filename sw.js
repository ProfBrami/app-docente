// Service worker Dashboard Docente.
// Shell: network-first senza cache HTTP (online c'è sempre l'ultima versione), cache come riserva offline e quando la rete
// è lenta: dopo 4 secondi senza risposta si apre la copia salvata (la risposta di rete, se arriva, aggiorna la cache).
// Dati dall'endpoint Apps Script: network-first con fallback all'ultimo JSON valido (header X-Dashboard-Cache: 1);
// si salva solo lo snapshot principale (non verifiche, elenchi, laboratori, credenziali né i file scaricati).
// Font Google: cache-first.
const VERSION = 'v38';
const SHELL = 'shell-' + VERSION, DATA = 'data-v1', FONTS = 'fonts-v1';
const FILES = ['./', './index.html', './accesso.js', './app.js', './vendor/firebase-auth.js', './app.css', './industry-styles.css', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const SNAP = 'ultimo-snapshot', RETE_LENTA_MS = 4000;
const ALTRI_DATI = ['file', 'verifiche', 'elenchi', 'laboratori', 'credenziali', 'promemoria', 'richiesta_verifiche'];

self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => ![SHELL, DATA, FONTS].includes(k)).map(k => caches.delete(k)))).then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);

  if (url.hostname === 'script.google.com' || url.hostname.endsWith('.googleusercontent.com')) {
    e.respondWith(dati(e.request));
    return;
  }
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }))));
    return;
  }
  if (url.origin !== location.origin || url.pathname.includes('/dev/')) return;

  const key = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(SHELL).then(c => {
    const riserva = () => c.match(key, { ignoreSearch: true });
    const rete = fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) // le richieste 'navigate' non accettano opzioni: si usa l'URL
      .then(r => { if (r.ok && !r.redirected) c.put(key, r.clone()); return r; });
    const lenta = new Promise(ok => setTimeout(ok, RETE_LENTA_MS));
    return Promise.race([rete, lenta])
      .then(r => r || riserva().then(hit => hit || rete))
      .catch(() => riserva().then(hit => hit || Response.error()));
  }));
});

async function dati(req) {
  const c = await caches.open(DATA);
  try {
    const r = await fetch(req);
    if (r.ok && !ALTRI_DATI.some(p => new URL(req.url).searchParams.has(p))) {
      // salva solo snapshot validi (non le risposte {errore: …})
      r.clone().json().then(j => {
        if (j && j.meta && !j.errore) c.put(SNAP, new Response(JSON.stringify(j), { headers: { 'Content-Type': 'application/json' } }));
      }).catch(() => {});
    }
    return r;
  } catch (err) {
    const hit = await c.match(SNAP);
    if (!hit) throw err;
    return new Response(await hit.text(), { headers: { 'Content-Type': 'application/json', 'X-Dashboard-Cache': '1' } });
  }
}
