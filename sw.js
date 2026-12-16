// Macht die App offline nutzbar: immer zuerst frisch aus dem Netz,
// ohne Verbindung aus dem Zwischenspeicher.
const CACHE = "meeting-v1";
const DATEIEN = ["./", "css/style.css", "manifest.webmanifest",
  "js/app.js", "js/config.js", "js/forms.js", "js/icons.js", "js/logic.js", "js/store.js", "js/store-firebase.js", "js/ui.js",
  "vendor/firebase-app.js", "vendor/firebase-auth.js", "vendor/firebase-firestore.js",
  "fonts/gabarito-latin-wght-normal.woff2", "fonts/figtree-latin-wght-normal.woff2", "icons/icon-192.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(DATEIEN)));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  // Nur eigene alte Zwischenspeicher löschen: andere Apps auf derselben github.io-Adresse teilen sich den Speicher
  e.waitUntil(caches.keys().then((n) => Promise.all(n.filter((x) => x.startsWith("meeting-") && x !== CACHE).map((x) => caches.delete(x)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const antwort = await fetch(r.url, { cache: "no-cache" });
      if (antwort.ok) c.put(r.url, antwort.clone());
      return antwort;
    } catch {
      return (await c.match(r, { ignoreSearch: true })) || (r.mode === "navigate" && await c.match("./")) || Response.error();
    }
  })());
});
