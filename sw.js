'use strict';

/**
 * Service Worker for Bàn Học Tuổi Thơ (PWA)
 * - Caches the lightweight UI shell so the app loads quickly and can be installed as a PWA.
 * - Strictly bypasses PDF HTTP 206 Range requests, /pdfs/* streams, /api/*, and cross-origin traffic
 *   (such as YouTube IFrame Player API) so PDF streaming and background music are never impacted.
 */

const CACHE_NAME = 'ban-hoc-tuoi-tho-shell-v30';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './desk.css',
  './manifest.json',
  './js/storage.js',
  './js/vietnam-weather.js',
  './js/library-catalog.js',
  './js/music-player.js',
  './js/audio-engine.js',
  './js/pdf-manager.js',
  './js/book-motion.js',
  './js/app.js',
  './js/desk.js',
  './js/desk-scene.js',
  './assets/sounds/lat-1.mp3',
  './assets/sounds/lat-2.mp3',
  './assets/sounds/lat-3.mp3',
  './assets/sounds/lat-4.mp3',
  './assets/sounds/mo-bia.mp3',
  './assets/sounds/gap-sach.mp3',
  './vendor/pdf.min.js',
  './vendor/pdf.worker.min.js',
  './vendor/page-flip.browser.js',
  './vendor/gsap.min.js',
  './vendor/three/three.module.min.js',
  './vendor/three/addons/geometries/RoundedBoxGeometry.js',
  './vendor/three/addons/environments/RoomEnvironment.js',
  './vendor/fonts/fonts.css',
  './vendor/fonts/be-vietnam-pro-latin-400-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-500-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-600-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-700-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-400-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-500-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-600-normal.woff2',
  './vendor/fonts/be-vietnam-pro-latin-ext-700-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-400-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-500-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-600-normal.woff2',
  './vendor/fonts/be-vietnam-pro-vietnamese-700-normal.woff2',
  './vendor/fonts/lexend-latin-400-normal.woff2',
  './vendor/fonts/lexend-latin-600-normal.woff2',
  './vendor/fonts/lexend-latin-700-normal.woff2',
  './vendor/fonts/lexend-latin-ext-400-normal.woff2',
  './vendor/fonts/lexend-latin-ext-600-normal.woff2',
  './vendor/fonts/lexend-latin-ext-700-normal.woff2',
  './vendor/fonts/lexend-vietnamese-400-normal.woff2',
  './vendor/fonts/lexend-vietnamese-600-normal.woff2',
  './vendor/fonts/lexend-vietnamese-700-normal.woff2',
  './vendor/fonts/mali-latin-500-normal.woff2',
  './vendor/fonts/mali-latin-600-normal.woff2',
  './vendor/fonts/mali-latin-ext-500-normal.woff2',
  './vendor/fonts/mali-latin-ext-600-normal.woff2',
  './vendor/fonts/mali-vietnamese-500-normal.woff2',
  './vendor/fonts/mali-vietnamese-600-normal.woff2',
  './assets/covers/tv1-tap1.jpg',
  './assets/covers/tv2-tap1.jpg',
  './assets/covers/tv2-tap2.jpg',
  './assets/covers/tv3-tap1.jpg',
  './assets/covers/tv3-tap2.jpg',
  './assets/covers/tv4-tap1.jpg',
  './assets/covers/tv4-tap2.jpg',
  './assets/covers/tv5-tap1.jpg',
  './assets/covers/tv5-tap2.jpg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          APP_SHELL_ASSETS.map((url) =>
            fetch(new Request(url, { cache: 'reload' }))
              .then((res) => (res && res.ok ? cache.put(url, res) : null))
              .catch(() => null)
          )
        )
      )
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('ban-hoc-tuoi-tho-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Never intercept non-GET or Range requests (critical for PDF.js 206 Partial Content streaming)
  if (req.method !== 'GET' || req.headers.has('range')) {
    return;
  }

  let url;
  try {
    url = new URL(req.url);
  } catch (_err) {
    return;
  }

  // Never intercept cross-origin requests (YouTube IFrame API, video streams, Google Fonts)
  if (url.origin !== self.location.origin) {
    return;
  }

  // Never cache heavy PDF files or live API endpoints
  if (
    url.pathname.includes('/pdfs/') ||
    url.pathname.includes('/api/') ||
    url.pathname.toLowerCase().endsWith('.pdf')
  ) {
    return;
  }

  // Cover thumbnails & vendored static libs: Cache-first
  if (url.pathname.includes('/assets/') || url.pathname.includes('/vendor/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          // Có sẵn thì dùng luôn, không tải ngầm lại: đổi file nào thì tăng số ở CACHE_NAME
          if (cached) return cached;
          return fetch(req).then((networkRes) => {
            if (networkRes && networkRes.status === 200) {
              cache.put(req, networkRes.clone()).catch(() => {});
            }
            return networkRes;
          });
        })
      )
    );
    return;
  }

  // App shell (HTML / CSS / JS / manifest): Network-first (bypassing 10m HTTP cache) with offline fallback
  // Mạng treo quá 4 giây thì dùng bản đã lưu, để app vẫn mở được
  const saved = () => caches.match(req).then((cached) => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
  const slow = new Promise((resolve) => setTimeout(() => saved().then((r) => r && resolve(r)), 4000));
  const live = fetch(req, { cache: 'no-cache' })
      .then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const copy = networkRes.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(req, copy))
            .catch(() => {});
        }
        return networkRes;
      })
      .catch(() => saved().then((r) => r || Response.error()));
  event.respondWith(Promise.race([live, slow]));
});
