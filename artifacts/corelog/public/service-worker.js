// 코어로그 PWA 서비스 워커
// 전략:
// - API 요청(/api/*)은 절대 캐싱하지 않고 항상 네트워크로 통과시킨다 (회원/스케줄 데이터는 항상 최신이어야 함).
// - 내비게이션(HTML)은 네트워크 우선, 실패 시 캐시된 앱 셸로 폴백 (오프라인에서도 앱이 열리도록).
//   성공한 내비게이션마다 캐시된 앱 셸을 최신 HTML로 갱신해, 배포 후에도 오프라인 폴백이 최신 해시 번들을 참조하게 한다.
// - 정적 자산(JS/CSS/이미지/폰트 등)만 캐시 우선 + 백그라운드 갱신(stale-while-revalidate) 대상으로 삼는다.
//
// CACHE_VERSION은 빌드마다 바뀌는 서비스 워커 스크립트 자체의 바이트 변경으로 갱신된다: 브라우저는 이 파일의
// 바이트가 이전 배포와 달라지면 새 워커를 설치하고, activate 단계에서 이전 버전의 캐시를 모두 삭제한다.
// 배포 파이프라인이 이 파일에 새 해시를 주입하지 않는 한, 아래 상수를 직접 올려 강제로 무효화할 수 있다.
const CACHE_VERSION = 'corelog-v2';
const APP_SHELL = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png'];
const CACHEABLE_DESTINATIONS = new Set(['script', 'style', 'image', 'font']);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API 요청은 서비스 워커가 절대 가로채지 않는다.
  if (url.pathname.startsWith('/api/')) return;

  // HTML 내비게이션: 네트워크 우선. 성공하면 오프라인 폴백용 캐시도 최신 HTML로 갱신하고,
  // 실패(오프라인)하면 마지막으로 캐시된 앱 셸을 반환한다.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            caches.open(CACHE_VERSION).then((cache) => cache.put('/', response.clone()));
          }
          return response;
        })
        .catch(() => caches.match('/').then((res) => res ?? Response.error()))
    );
    return;
  }

  // 정적 자산(스크립트/스타일/이미지/폰트)만 stale-while-revalidate 대상으로 삼는다.
  if (!CACHEABLE_DESTINATIONS.has(request.destination)) return;

  event.respondWith(
    caches.open(CACHE_VERSION).then((cache) =>
      cache.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => cached);
        return cached ?? networkFetch;
      })
    )
  );
});
