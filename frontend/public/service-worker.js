// Service Worker for Tournament Companion
const CACHE_NAME = "tc-offline-cache-v1";
const ASSETS_TO_CACHE = [
  "/",
  "/_next/static/css/app/layout.css",
  "/_next/static/chunks/main-app.js",
  "/assets/stadium_map.svg",
  "/favicon.ico"
];

// Install Event - Caching App Shell
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Caching static app shell assets...");
      return cache.addAll(ASSETS_TO_CACHE).catch(err => {
        console.warn("Failed to cache initial files during install (development server files might differ):", err);
      });
    })
  );
  self.skipWaiting();
});

// Activate Event - Cleaning old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log("Removing outdated cache:", key);
            return caches.delete(key);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event - Cache First with Network Fallback
self.addEventListener("fetch", (event) => {
  // Only handle GET requests and local domains
  if (event.request.method !== "GET" || !event.request.url.startsWith(self.location.origin)) {
    return;
  }

  // Skip API endpoints (let the page handle API failures gracefully via offline degradation)
  if (event.request.url.includes("/api/")) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          // Verify valid response
          if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== "basic") {
            return networkResponse;
          }

          // Cache clones of fetch assets
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return networkResponse;
        })
        .catch(() => {
          // If offline and request fails, return cached index file as generic fallback
          return caches.match("/");
        });
    })
  );
});
