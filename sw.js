/* TransitPulse HK service worker: offline shell + data index cache.
   Live ETA is network-first and never served stale without timestamp in UI. */
const VERSION = "transitpulse-v3";
const SHELL = ["./", "index.html", "styles.css", "lib.js", "app.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "data/rail.json", "data/kmb.json", "data/ctb.json", "data/td.json", "data/meta.json"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.origin !== self.location.origin) return; // live APIs: network only
  // 網絡優先：確保拎到最新版（天氣/修復），離線先用快取
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const clone = res.clone(); caches.open(VERSION).then(c => c.put(e.request, clone)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match("index.html")))
  );
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const hash = e.notification.data?.hash || "";
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) {
      if ("focus" in c) { c.postMessage({ hash }); return c.focus(); }
    }
    return clients.openWindow("./index.html" + hash);
  }));
});
