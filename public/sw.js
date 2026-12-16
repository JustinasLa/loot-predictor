// Service worker for the installed app. Registered by src/register-sw.js in
// production builds only. URLs are relative to this file, so it works from a
// domain root and from the GitHub Pages sub-path alike.
//
// The placeholder below is filled in at build time by the precache plugin in
// vite.config.js with { version, files }: the page, its hashed JS/CSS, the
// Latin font, the manifest and the icons.
const { version, files } = __PRECACHE__;
const APP_CACHE = `app-${version}`;
// Item art keeps its file names across deploys, so it lives in its own cache.
const ART_CACHE = "item-art";
const PAGE = new URL("./", self.location).href;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(files)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== APP_CACHE && key !== ART_CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === "navigate") event.respondWith(networkFirstPage(request));
  else if (new URL(request.url).pathname.includes("/assets/items/")) event.respondWith(staleWhileRevalidate(event));
  else event.respondWith(cacheFirst(request));
});

// The page is network-first so a new deploy is picked up on the next launch;
// offline it falls back to the cached copy.
async function networkFirstPage(request) {
  const cache = await caches.open(APP_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(PAGE, response.clone());
    return response;
  } catch {
    return (await cache.match(PAGE)) ?? Response.error();
  }
}

// Hashed build assets never change under the same URL.
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await (await caches.open(APP_CACHE)).put(request, response.clone());
  return response;
}

// Item art is served from cache at once and refreshed in the background.
async function staleWhileRevalidate(event) {
  const { request } = event;
  const cache = await caches.open(ART_CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request).then(async (response) => {
    if (response.ok) await cache.put(request, response.clone());
    return response;
  });
  if (!cached) return refresh;
  event.waitUntil(refresh.catch(() => {}));
  return cached;
}
