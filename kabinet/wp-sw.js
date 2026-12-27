// Kabinet: o'z Web Push bildirishnomalari (Cloudflare serveri, Firebase'siz). 26.12.
// Alohida doira (./wp/): eski Firebase obunasi (firebase-messaging-sw.js, doira ./) tegilmaydi — o'tish xavfsiz, qaytish oson.
// Xabar: {title, body, url, badge, tag}. Ilova yopiq bo'lsa ham ko'rsatiladi; ochiq kabinet oynasi o'zini yangilaydi.
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("push", function (e) {
  var m = {};
  try { m = e.data ? e.data.json() : {}; } catch (x) { try { m = { body: e.data.text() }; } catch (y) {} }
  var n = m.notification || {};   // ehtiyot uchun: Firebase ko'rinishidagi xabar ham ko'rsatiladi
  var title = String(m.title || n.title || "Kabinet"), body = String(m.body || n.body || ""), url = String(m.url || "./");
  var badge = Number(m.badge) || 0;
  e.waitUntil(Promise.all([
    self.registration.showNotification(title, { body: body, icon: "icon-192.png", badge: "icon-192.png", tag: String(m.tag || "kab"), renotify: true, data: { url: url } }),
    badge && self.navigator.setAppBadge ? self.navigator.setAppBadge(badge).catch(function () {}) : null,
    self.clients.matchAll({ type: "window", includeUncontrolled: true })
      .then(function (cs) { cs.forEach(function (c) { c.postMessage({ type: "kab-push", title: title, body: body }); }); })
      .catch(function () {})
  ]));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var home = new URL("./", self.location.href).href;
  var url = new URL((e.notification.data && e.notification.data.url) || "./", self.location.href).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) if (cs[i].url.indexOf(home) === 0 && "focus" in cs[i]) return cs[i].focus();
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
