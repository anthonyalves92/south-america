// Keeps the app working with no signal: the app files come from the cache,
// and the last weather reply is kept for when there is no network.
const CACHE = "trip-v5";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "icon-180.png", "icon-512.png",
  ...["lima", "valley", "picchu", "cusco", "lapaz", "uyuni", "perdiz", "atacama", "santiago"].map(n => `art/${n}.svg`)];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.origin === location.origin) {
    // App files: cache first, refresh the cache in the background.
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; }).catch(() => hit);
      return hit || net;
    }));
  } else if (url.hostname === "api.open-meteo.com") {
    // Weather: network first, cached reply when offline.
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put("weather", copy)); } return r; })
      .catch(() => caches.match("weather")));
  }
});
