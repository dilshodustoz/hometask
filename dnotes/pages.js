// Only on the web site (not in the Claude artifact): starts without internet, asks to keep the data, shows how to install.
const MINE = 'abf367798b63';
const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const say = (text, ms) => {
  const b = document.createElement('button');
  b.className = 'site-note'; b.textContent = text; b.onclick = () => b.remove();
  document.body.append(b);
  if (ms) setTimeout(() => b.remove(), ms);
};
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) {
  const first = !navigator.serviceWorker.controller;
  // A version fetched last time is put on right at the start, before anything is opened. If it took over
  // while this page was still coming from the old one, the page is loaded once more.
  const again = () => { if (sessionStorage.getItem('dnotes-v') !== MINE) { sessionStorage.setItem('dnotes-v', MINE); location.reload(); } };
  if (!first) {
    const early = new AbortController();
    navigator.serviceWorker.addEventListener('controllerchange', again, { once: true, signal: early.signal });
    setTimeout(() => early.abort(), 3000);
    navigator.serviceWorker.getRegistration().then(r => r?.waiting?.postMessage('now'));
    caches.keys().then(k => k.some(n => n.startsWith('dnotes-app-')) && !k.includes('dnotes-app-' + MINE) && again());
  }
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => first && app && say('Tayyor: endi internetsiz ham ochiladi', 5000))
    .catch(e => { console.warn(e); if (first) say('Internetsiz ishlashga tayyorlanmadi. Internet borida qayta oching.'); });
}
if (!app && navigator.maxTouchPoints > 1) say('Ilova qilib o\'rnatish: Safari\'da Ulashish → "Add to Home Screen". Fayllarni o\'sha belgidan ochib qo\'shing: bu yerdagilar u yerga o\'tmaydi.');
