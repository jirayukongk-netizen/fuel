// Lets Patch open without internet. The newest page is used whenever it arrives within 3 seconds; the log is never kept here.
const C = "version-1", FILES = ["/version", "/version/rules.js", "/version/th.js", "/version/icon-192.png", "/version/icon-512.png", "/thai-400.woff2", "/thai-600.woff2", "/thai-prompt-700.woff2"];
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(C).then((c) => c.addAll(FILES))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith("version-") && n !== C).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const p = new URL(e.request.url).pathname.replace(/\/$/, "");
  if (e.request.method !== "GET" || !FILES.includes(p)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), net = fetch(e.request).then((r) => { if (r.ok) e.waitUntil(c.put(p, r.clone())); return r; });
    const old = await c.match(p); if (!old) return net;
    net.catch(() => {});
    return Promise.race([net.catch(() => old), new Promise((ok) => setTimeout(() => ok(old), 3000))]);
  })());
});
