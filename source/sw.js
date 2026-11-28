/* 写作后台加速：把 Sveltia 脚本缓存到本机，第二次进后台秒开。
   只缓存同源 /libs/sveltia-270/ 下的静态文件，不拦截任何动态请求。
   升级 Sveltia 时把 CACHE 版本号 +1 即可让旧缓存失效。 */
'use strict';
var CACHE = 'wb-cms-v4';
var IMG_CACHE = 'wb-img-v1'; // 图片缓存单独命名空间，改尺寸零下载
var BASE = '/libs/sveltia-270/';

/* 图片排版加速：把 ?w=25% 与 ?w=51% 归为同一缓存条目。
   服务器根本不读 w/f 参数（返回同一张图），它们只是给预览脚本看的信号。
   缓存 key 用「去掉 w/f 后的干净地址」，因此改尺寸不再重新下载。 */
function cleanImgUrl(url) {
  var u = new URL(url.href);
  u.searchParams.delete('w');
  u.searchParams.delete('f');
  return u.href;
}
function isWbImg(url) {
  return /\.(png|jpe?g|gif|webp|avif|svg|bmp)$/i.test(url.pathname) &&
         /(?:^|[?&])(?:w|f)=/i.test(url.search);
}
var PRECACHE = [
  BASE + 'sveltia-cms.js',
  BASE + 'chunks/react-dom.js',
  BASE + 'chunks/git.js',
  BASE + 'chunks/gitlab.js',
  BASE + 'chunks/gitea.js',
  BASE + 'chunks/qrcode.js',
  BASE + 'chunks/map.js',
  BASE + 'chunks/assets/rolldown-runtime-BWaJ3C7D.js',
  BASE + 'chunks/assets/_shared-module_34-fTHtMlms.js',
  BASE + 'chunks/assets/_shared-module_42-aQ1n8ZYI.js',
  BASE + 'fonts/material-symbols-outlined.woff2',
  BASE + 'fonts/source-sans-3.woff2',
  BASE + 'fonts/noto-mono.woff2'
];

self.addEventListener('install', function (e) {
  // 后台预缓存，单个失败不影响整体。
  // 用 force-cache：优先复用浏览器 HTTP 缓存，不强制 reload——
  // 避免和页面正在下载的主脚本抢带宽、把 2.6MB 重复下载两遍。
  // 真正缺的（HTTP 缓存没命中）才会走网络；已缓存的几乎零成本入库。
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(PRECACHE.map(function (u) {
        return c.add(new Request(u, { cache: 'force-cache' })).catch(function () {});
      }));
    }).catch(function () {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k.indexOf('wb-cms-') === 0 && k !== CACHE ? caches.delete(k) : null;
      }));
    }).then(function () { return self.clients.claim(); }).catch(function () {})
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;

  // ① 图片排版组件生成的图（带 w/f 参数）：按「干净地址」缓存。
  //    ?w=25% 与 ?w=51% 共用一条缓存 → 改尺寸零下载、即时显示。
  //    只拦截图片且只在带 w/f 参数时生效，其它请求完全不受影响。
  if (isWbImg(url)) {
    var key = cleanImgUrl(url);
    e.respondWith(
      caches.open(IMG_CACHE).then(function (c) {
        return c.match(key).then(function (hit) {
          if (hit) return hit;
          // 未命中：拉取干净地址（不带尺寸参数）并缓存
          return fetch(key, { cache: 'force-cache' }).then(function (res) {
            if (res && res.ok) {
              var copy = res.clone();
              c.put(key, copy).catch(function () {});
            }
            return res;
          });
        });
      })
    );
    return;
  }

  if (url.pathname.indexOf(BASE) !== 0) return;

  // cache-first：命中缓存立即返回，没有就网络拉取并存入
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      });
    })
  );
});
