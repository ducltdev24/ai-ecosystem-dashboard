// Service worker tối thiểu cho PWA: cache "vỏ" app (HTML/CSS/JS/icon) để cài đặt
// và mở offline; KHÔNG cache /api/ (luôn lấy dữ liệu mới + giữ SSE real-time).
const CACHE = "ai-eco-v1";
const SHELL = [
    "./",
    "./index.html",
    "./css/styles.css",
    "./js/app.js",
    "./favicon.svg",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

self.addEventListener("install", (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", (e) => {
    const req = e.request;
    if (req.method !== "GET") return;
    const url = new URL(req.url);
    // Bỏ qua API & stream real-time — luôn đi thẳng ra mạng.
    if (url.origin === self.location.origin && url.pathname.startsWith("/api/")) return;
    // Network-first, fallback cache (rồi fallback index.html cho điều hướng).
    e.respondWith(
        fetch(req)
            .then((res) => {
                const copy = res.clone();
                caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
                return res;
            })
            .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
});
