// 프로덕션 빌드에서만 서비스 워커를 등록한다.
// 개발 환경(HMR)에서 등록하면 캐시된 이전 번들이 보이는 문제가 생길 수 있다.
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
