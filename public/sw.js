const CACHE = "ruangkerja-shell-v2";
const SHELL = "/";
const APP_FILES = ["/logo.svg", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/maskable-512.png", "/icons/apple-touch-icon.png"];
const staticPath = (pathname) => pathname.startsWith("/_next/static/") || APP_FILES.includes(pathname);

async function storeShell(cache, response) {
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return;
  const markup = await response.clone().text();
  const chunks = [...new Set(Array.from(
    markup.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g),
    ([, path]) => path,
  ))];
  const existing = await Promise.all(chunks.map((path) => cache.match(path)));
  await cache.addAll(chunks.filter((_, index) => !existing[index]));
  await cache.put(SHELL, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_FILES);
    await storeShell(cache, await fetch(SHELL, { cache: "reload" }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith("ruangkerja-shell-") && key !== CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate" && url.pathname === SHELL) {
    const response = fetch(request).catch(() => null);
    event.respondWith((async () => {
      const network = await response;
      if (network && network.status < 500) return network;
      return (await caches.open(CACHE)).match(SHELL).then((cached) => cached ?? network ?? Response.error());
    })());
    event.waitUntil((async () => {
      const network = await response;
      if (!network?.ok) return;
      const copy = network.clone();
      await storeShell(await caches.open(CACHE), copy);
    })().catch(() => undefined));
    return;
  }

  if (staticPath(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});

