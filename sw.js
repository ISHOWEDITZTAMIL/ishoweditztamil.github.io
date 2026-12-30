// ishoweditz sensi Offline Service Worker (PWA)
// Network-first for HTML/CSS/JS so updates always appear immediately; offline fallback to cache.
const CACHE_NAME = "ishoweditz-sensi-v22";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css?v=22",
  "./phones.js?v=22",
  "./engine.js?v=22",
  "./app.js?v=22",
  "./insta-card.png?v=14",
  "./yt-card.png",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./site.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin !== self.location.origin) return;
  // Let the browser stream range requests for MP4 directly without SW interference
  if (url.pathname.endsWith(".mp4")) return;

  event.respondWith(
    fetch(req, { cache: "no-cache" })
      .then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || (req.mode === "navigate" ? caches.match("./index.html") : undefined)))
  );
});
