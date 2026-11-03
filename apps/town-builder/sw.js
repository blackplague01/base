/**
 * VOID_OS · Isometric Town Builder Service Worker v2.0
 * Garante carregamento offline e resiliência no mobile com suporte modular.
 */
const CACHE_NAME = "void-os-town-builder-v2";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/void_tokens.css",
  "./css/void_layout.css",
  "./css/void_drawer.css",
  "./css/void_modals.css"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const networkFetch = fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
