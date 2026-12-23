/* Orca PWA service worker. One build number names the cache. */
/* Keep ORCA_SW_VERSION equal to orca-sw-register.js and the script query on index.html. */
const ORCA_SW_VERSION = '16';
const CACHE = 'orca-shell-v' + ORCA_SW_VERSION;

function isHtmlRequest(url) {
  return url.pathname === '/' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html') || url.pathname.endsWith('.html');
}

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;

  /* The page itself is never saved. A failed load, or the maintenance page, is not replaced by an older copy. */
  if (isHtmlRequest(url)) {
    e.respondWith(fetch(e.request));
    return;
  }

  e.respondWith(
    fetch(e.request).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request);
    })
  );
});
