
const CACHE = "languages-learner-v3-efd9a26a2034";
const FILES = [
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
  "audio-cs-73de0611999a.js",
  "audio-cs-469e15eb9fc2.js",
  "audio-cs-30b7d3676c42.js",
  "audio-fr-9007f75a12f8.js",
  "audio-fr-a40631b7dc60.js",
  "audio-fr-08f8b9a2c61a.js"
];
const scope = self.registration.scope;
const URLS = FILES.map(file => new URL(file, scope).href);
const INDEX = new URL("index.html", scope).href;
const assets = new Set(URLS);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Explicit reload avoids reusing stale HTTP-cache versions of the app.
      await cache.addAll(URLS.map(url => new Request(url, {cache:"reload"})));
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(name =>
      name !== CACHE && (name.startsWith("languages-learner-v3-") || /^tuvung-v\d+$/.test(name)));
    await Promise.all(old.map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = "";
  const address = url.href;
  const isHome = event.request.mode === "navigate" && (address === scope || address === INDEX);
  if (!isHome && !assets.has(address)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(isHome ? INDEX : address);
    if (cached) return cached;
    return fetch(event.request);
  })());
});
