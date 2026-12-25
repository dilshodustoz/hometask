// Keeps the whole app on the device. A new version is taken in the background and used from the next start.
const VERSION = 'abf367798b63', FILES = ["app.css", "brand-logo-gorizontal-oq.png", "brand-logo-gorizontal-qora.png", "icon-180.png", "icon-192.png", "icon-512.png", "index.html", "js/app.js", "js/art.js", "js/doc.js", "js/ink.js", "js/pane.js", "js/store.js", "lib/cmaps.json", "lib/fonts.json", "lib/pdf-lib.min.js", "lib/pdf.min.js", "lib/pdf.worker.min.js", "lib/wasm.json", "manifest.json", "pages.js"];
const NAME = 'dnotes-app-' + VERSION;
self.addEventListener('install', e => e.waitUntil((async () => {
  const box = await caches.open(NAME);
  await Promise.all(FILES.map(async f => {
    const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    await box.put(new URL(f, self.registration.scope).href, r);
  }));
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('dnotes-app-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('message', e => e.data === 'now' && self.skipWaiting());
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : u.origin + u.pathname;
  e.respondWith(caches.open(NAME).then(b => b.match(key)).then(r => r || fetch(e.request)));
});
