/* 기도 타이머 홈 화면 웹앱 — 오프라인(비행모드) Service Worker
   범위(scope): /prayer/  ·  전략: 동일 출처 정적 자산 Cache-first
   버전을 바꿀 때마다 CACHE 이름을 올리면 새 파일을 프리캐시하고 옛 캐시는 activate에서 지운다. */
const CACHE_NAME = 'prayer-v20261229-daily-audio';
const PRECACHE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './audio/user_singing_bowl.mp3',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf('prayer-') === 0 && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data && data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const isNavigate = req.mode === 'navigate';

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    /* 1) 캐시 먼저 (동일 출처 정적 자산, Vary 헤더 차이 무시) */
    let hit = await cache.match(req, { ignoreVary: true });
    if (hit) return hit;
    if (isNavigate) {
      hit = await cache.match('./index.html', { ignoreVary: true });
      if (hit) return hit;
    }
    /* 2) 캐시에 없으면 네트워크 → 같은 출처의 정상 응답은 캐시에 보관 */
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        try { await cache.put(req, res.clone()); } catch (e) {}
      }
      return res;
    } catch (err) {
      /* 3) 오프라인인데 캐시에도 없을 때: 화면 요청이면 index.html로 */
      if (isNavigate) {
        const fb = await cache.match('./index.html', { ignoreVary: true });
        if (fb) return fb;
      }
      throw err;
    }
  })());
});
