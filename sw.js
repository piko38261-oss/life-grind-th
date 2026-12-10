const CACHE_NAME = 'life-grind-th-v2.3';

(function () {
  'use strict';

  var NAV_TIMEOUT_MS = 2500;
  var PRECACHE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './src/styles.css?v=30',
    './src/data/locations.js?v=19',
    './src/data/education.js?v=15',
    './src/data/items.js?v=23',
    './src/data/jobs.js?v=15',
    './src/data/events.js?v=15',
    './src/data/quests.js?v=15',
    './src/icons.js?v=25',
    './src/avatar.js?v=15',
    './src/sound.js?v=18',
    './src/cards.js?v=18',
    './src/state.js?v=27',
    './src/ai.js?v=25',
    './src/multiplayer.js?v=26',
    './src/ui.js?v=27',
    './src/mapcamera.js?v=4',
    './src/main.js?v=31',
    './assets/app-icon.png',
    './assets/app-icon.jpg',
    './assets/avatar-player.jpg',
    './assets/avatar-pond.jpg',
    './assets/icon-192.png',
    './assets/icon-512.png',
    './assets/town-map.jpg',
    './assets/card-back.jpg',
    './assets/scene-dorm.jpg',
    './assets/scene-uni.jpg',
    './assets/scene-mall.jpg',
    './assets/scene-job.jpg',
    './assets/scene-market.jpg',
    './assets/scene-mookata.jpg',
    './assets/scene-bank.jpg'
  ];

  // iOS Safari crashes with a white screen if a SW responds to navigation with res.redirected === true
  function sanitizeRedirectedResponse(res) {
    if (!res || !res.redirected) return res;
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers: res.headers
    });
  }

  function matchNavigationFallback(req) {
    return caches.match('./index.html').then(function (cached) {
      return cached || caches.match(req) || caches.match('./');
    });
  }

  self.addEventListener('install', function (event) {
    event.waitUntil(
      caches
        .open(CACHE_NAME)
        .then(function (cache) {
          return Promise.allSettled(
            PRECACHE_ASSETS.map(function (url) {
              return cache.add(url).catch(function () {
                return null;
              });
            })
          );
        })
        .catch(function () {
          return null;
        })
    );
    self.skipWaiting();
  });

  self.addEventListener('activate', function (event) {
    event.waitUntil(
      caches
        .keys()
        .then(function (keys) {
          return Promise.all(
            keys.map(function (key) {
              if (key !== CACHE_NAME) {
                return caches.delete(key);
              }
              return Promise.resolve(false);
            })
          );
        })
        .then(function () {
          return self.clients.claim();
        })
    );
  });

  self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (!req || req.method !== 'GET') return;

    // Cross-Origin Bypass: never intercept Firebase Realtime Database, gstatic CDNs, or Google Fonts
    var url;
    try {
      url = new URL(req.url);
    } catch (e) {
      return;
    }
    if (url.origin !== self.location.origin) return;

    // Navigation requests: Network-First with 2500ms AbortController timeout + iOS Safari redirect fix
    if (req.mode === 'navigate') {
      event.respondWith(
        (function () {
          var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
          var timerId = controller
            ? setTimeout(function () {
                try {
                  controller.abort();
                } catch (e) {
                  // Ignore abort errors
                }
              }, NAV_TIMEOUT_MS)
            : null;
          var fetchOpts = controller ? { signal: controller.signal } : undefined;

          return fetch(req, fetchOpts)
            .then(function (res) {
              if (timerId) clearTimeout(timerId);
              if (!res || res.type === 'opaqueredirect' || (!res.ok && !res.redirected)) {
                return matchNavigationFallback(req).then(function (fb) {
                  return fb || res;
                });
              }
              var cleanRes = sanitizeRedirectedResponse(res);
              if (cleanRes && cleanRes.ok) {
                var copy = cleanRes.clone();
                caches
                  .open(CACHE_NAME)
                  .then(function (cache) {
                    return cache.put('./index.html', copy);
                  })
                  .catch(function () {});
              }
              return cleanRes;
            })
            .catch(function () {
              if (timerId) clearTimeout(timerId);
              return matchNavigationFallback(req);
            });
        })()
      );
      return;
    }

    // Same-origin static assets: Network-First with cache fallback
    event.respondWith(
      fetch(req)
        .then(function (res) {
          var cleanRes = sanitizeRedirectedResponse(res);
          if (cleanRes && cleanRes.ok) {
            var copy = cleanRes.clone();
            caches
              .open(CACHE_NAME)
              .then(function (cache) {
                return cache.put(req, copy);
              })
              .catch(function () {});
          }
          return cleanRes;
        })
        .catch(function () {
          return caches.match(req).then(function (cached) {
            if (cached) return cached;
            if (req.headers && (req.headers.get('accept') || '').indexOf('text/html') !== -1) {
              return matchNavigationFallback(req);
            }
            return new Response('', { status: 503, statusText: 'Offline' });
          });
        })
    );
  });
})();
