(function () {
  'use strict';

  var CACHE_NAME = 'life-grind-th-v17';
  var PRECACHE_ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './src/styles.css?v=15',
    './src/data/locations.js?v=15',
    './src/data/education.js?v=15',
    './src/data/items.js?v=15',
    './src/data/jobs.js?v=15',
    './src/data/events.js?v=15',
    './src/data/quests.js?v=15',
    './src/icons.js?v=15',
    './src/avatar.js?v=15',
    './src/audio.js?v=15',
    './src/state.js?v=15',
    './src/ai.js?v=15',
    './src/multiplayer.js?v=16',
    './src/ui.js?v=15',
    './src/main.js?v=15',
    './assets/app-icon.png',
    './assets/app-icon.jpg',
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

  self.addEventListener('install', function (event) {
    event.waitUntil(
      caches.open(CACHE_NAME).then(function (cache) {
        return Promise.allSettled(
          PRECACHE_ASSETS.map(function (url) {
            return cache.add(url).catch(function () {
              return null;
            });
          })
        );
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

    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Network-first for HTML page navigations (offline fallback -> ./index.html)
    if (
      req.mode === 'navigate' ||
      (req.headers.get('accept') || '').indexOf('text/html') !== -1
    ) {
      event.respondWith(
        fetch(req)
          .then(function (res) {
            if (res && res.ok) {
              var copy = res.clone();
              caches.open(CACHE_NAME).then(function (cache) {
                cache.put(req, copy);
              });
            }
            return res;
          })
          .catch(function () {
            return caches.match(req).then(function (cached) {
              return cached || caches.match('./index.html');
            });
          })
      );
      return;
    }

    // Stale-while-revalidate for local static JS, CSS, JSON, and image assets
    event.respondWith(
      caches.match(req).then(function (cached) {
        var networkFetch = fetch(req)
          .then(function (res) {
            if (res && res.ok) {
              var copy = res.clone();
              caches.open(CACHE_NAME).then(function (cache) {
                cache.put(req, copy);
              });
            }
            return res;
          })
          .catch(function () {
            return cached;
          });
        return cached || networkFetch;
      })
    );
  });
})();
