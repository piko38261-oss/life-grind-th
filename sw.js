const CACHE_NAME = 'life-grind-th-v2.2';

(function () {
  'use strict';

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
    './src/sound.js?v=17',
    './src/cards.js?v=18',
    './src/state.js?v=27',
    './src/ai.js?v=25',
    './src/multiplayer.js?v=25',
    './src/ui.js?v=27',
    './src/mapcamera.js?v=4',
    './src/main.js?v=30',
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

    // Network-First: ดึงไฟล์ล่าสุดจากเน็ตก่อนเสมอ บันทึกทับแคช แล้วค่อย fallback ตอนออฟไลน์
    event.respondWith(
      fetch(req)
        .then(function (res) {
          if (res && res.ok) {
            var copy = res.clone();
            caches
              .open(CACHE_NAME)
              .then(function (cache) {
                return cache.put(req, copy);
              })
              .catch(function () {});
          }
          return res;
        })
        .catch(function () {
          return caches.match(req).then(function (cached) {
            if (cached) return cached;
            if (
              req.mode === 'navigate' ||
              (req.headers && (req.headers.get('accept') || '').indexOf('text/html') !== -1)
            ) {
              return caches.match('./index.html').then(function (fallback) {
                return fallback || caches.match('./');
              });
            }
            return new Response('', { status: 503, statusText: 'Offline' });
          });
        })
    );
  });
})();
