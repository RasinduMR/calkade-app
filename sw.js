// Calc Kade — Order Desk: keeps the app opening without internet. Data sync is done by Firebase.
const CACHE = "calkade-desk-v1";
const SHELL = ["./","index.html","app.js","config.js","firebase-bundle.js","logo.png","logo-dark.png","icon.png","manifest.webmanifest",
  "icons/icon-192.png","icons/icon-512.png","icons/apple-touch-icon.png",
  "fonts/space-grotesk-latin-400-normal.woff2","fonts/space-grotesk-latin-500-normal.woff2","fonts/space-grotesk-latin-600-normal.woff2","fonts/space-grotesk-latin-700-normal.woff2",
  "fonts/jetbrains-mono-latin-400-normal.woff2","fonts/jetbrains-mono-latin-600-normal.woff2","fonts/DSEG7Classic-Bold.woff2","fonts/DSEG14Classic-Bold.woff2",
  "fonts/noto-sans-sinhala-sinhala-400-normal.woff2","fonts/noto-sans-sinhala-sinhala-600-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const fresh = e.request.mode === "navigate" || /(index\.html|app\.js|config\.js)$/.test(u.pathname);
  if (fresh) e.respondWith(fetch(new Request(e.request.url, { cache: "no-cache" })).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
  else e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const c = res.clone(); caches.open(CACHE).then(ca => ca.put(e.request, c)); return res; })));
});
