// オフラインでも遊べるようにする。ページ類はネットワーク優先で、届かないときだけ保存したものを使う。
const CACHE = 'addmultiply-v2.15';
const FILES = [
    './', 'index.html', 'css/style.css', 'version.json', 'manifest.webmanifest', 'icon.svg',
    'lib/break_infinity.min.js', 'js/game.js', 'js/save-store.js', 'js/version-history.js', 'js/sound.js', 'js/app.js',
];
self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
    e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('addmultiply-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
    e.respondWith((async () => {
        try {
            const res = await fetch(req, { cache: 'no-cache' });
            if (res.ok) { const c = await caches.open(CACHE); c.put(req, res.clone()); }
            return res;
        } catch (err) {
            const hit = await caches.match(req, { ignoreSearch: true });
            if (hit) return hit;
            if (req.mode === 'navigate') { const page = await caches.match('index.html'); if (page) return page; }
            throw err;
        }
    })());
});
