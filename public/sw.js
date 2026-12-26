const CACHE = "ruangkerja-shell-v6";
const BASE = new URL(self.registration.scope).pathname.replace(/\/+$/, "");
const SHELLS = [BASE || "/", `${BASE}/clients`, `${BASE}/users`];
const APP_FILES = [
  `${BASE}/logo.svg`,
  `${BASE}/icons/icon-192.png`,
  `${BASE}/icons/icon-512.png`,
  `${BASE}/icons/maskable-512.png`,
  `${BASE}/icons/apple-touch-icon.png`,
];
const ESCAPED_BASE = BASE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CHUNK_PATTERN = new RegExp(`(?:src|href)="(${ESCAPED_BASE}\\/_next\\/static\\/[^"]+)"`, "g");
const staticPath = (pathname) => pathname.startsWith(`${BASE}/_next/static/`) || APP_FILES.includes(pathname);

async function storeShell(cache, path, response) {
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html")) return;
  const markup = await response.clone().text();
  const chunks = [...new Set(Array.from(markup.matchAll(CHUNK_PATTERN), ([, chunk]) => chunk))];
  const existing = await Promise.all(chunks.map((chunk) => cache.match(chunk)));
  await cache.addAll(chunks.filter((_, index) => !existing[index]));
  await cache.put(path, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(APP_FILES);
    for (const path of SHELLS) {
      await storeShell(cache, path, await fetch(path, { cache: "reload" }));
    }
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

  if (request.mode === "navigate" && SHELLS.includes(url.pathname)) {
    const path = url.pathname;
    const response = fetch(request).catch(() => null);
    event.respondWith((async () => {
      const network = await response;
      if (network && network.status < 500) return network;
      return (await caches.open(CACHE)).match(path).then((cached) => cached ?? network ?? Response.error());
    })());
    event.waitUntil((async () => {
      const network = await response;
      if (!network?.ok) return;
      const copy = network.clone();
      await storeShell(await caches.open(CACHE), path, copy);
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
