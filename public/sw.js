// Service worker MediCab : met en cache les ressources statiques.
// Les données médicales ne sont jamais mises en cache (toujours servies par le serveur).
const CACHE = "medicab-v2";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/icon.svg", "/manifest.webmanifest"]))); });
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname.startsWith("/_next/static/") || url.pathname === "/icon.svg") {
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
  } else if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).catch(() => new Response("<meta charset=utf-8><body style='font-family:system-ui;padding:2rem'><h2>Hors connexion</h2><p>MediCab a besoin d&apos;une connexion Internet (ou au serveur du cabinet). Vérifiez la connexion puis réessayez.</p></body>", { headers: { "Content-Type": "text/html" } })));
  }
});
