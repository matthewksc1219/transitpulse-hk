/* TransitPulse HK service worker: offline shell + data index cache.
   速度調節：數據索引/圖示 cache-first（背景更新），唔好每次重下載 2.7MB；
   App shell 網絡優先但 2.5 秒逾時即用快取，唔等死。Live ETA 永遠網絡。 */
const VERSION = "transitpulse-v10";
const SHELL = ["./", "index.html", "styles.css", "lib.js", "app.js",
  "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png",
  "data/rail.json", "data/kmb.json", "data/ctb.json", "data/td.json",
  "data/meta.json", "data/fares.json", "data/nlb.json", "data/gmb.json"];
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
  const isData = /\/data\/[^/]+\.json$/.test(url.pathname) || /\/icons\//.test(url.pathname);
  if (isData) {
    // cache-first + 背景更新：首屏即刻有索引，新版下次開生效
    e.respondWith(caches.open(VERSION).then(async cache => {
      const hit = await cache.match(e.request);
      const net = fetch(e.request).then(res => {
        if (res.ok) cache.put(e.request, res.clone());
        return res;
      }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  // shell 網絡優先，2.5 秒未返就用快取（背景照更新），離線用快取
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request);
    const net = fetch(e.request).then(res => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    });
    if (!hit) return net.catch(() => cache.match("index.html"));
    return Promise.race([
      net.catch(() => hit),
      new Promise(res => setTimeout(() => res(hit), 2500)),
    ]);
  }));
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
