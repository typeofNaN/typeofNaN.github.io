/*
 * typeofNaN PWA Service Worker
 * 原生实现，兼容 Next.js 静态导出与 Vinext/Vite 两条构建路径。
 *
 * 缓存策略：
 * - 导航请求（HTML 页面）：network-first，离线回退到缓存页面或首页
 * - 同源静态资源（JS/CSS/图标）：stale-while-revalidate
 * - 跨域请求（远程 API / OSS 图片 / 地图瓦片 / CDN）：不缓存，直接走网络
 *
 * 更新策略：安装完成即接管（skipWaiting + clients.claim），
 * 由页面监听 controllerchange 判断是否为真实版本切换并提示刷新。
 */

// 版本号由 scripts/stamp-sw.mjs 在构建时注入为构建时间戳（形如 20261222T195200）。
// 源文件保留占位符；若直接以开发方式访问未构建的 sw.js，占位符仅作字符串占位，不影响逻辑。
const CACHE_VERSION = '__BUILD_VERSION__'
const CACHE_NAME = `typeofnan-${CACHE_VERSION}`
const SHELL = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
]

/* 安装：预缓存应用外壳后主动跳过等待，避免 waiting 状态残留导致重复提示。 */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(url))))
      .then(() => self.skipWaiting()),
  )
})

/* 激活：清理旧版本缓存并接管页面（首次安装时无 controller，不会触发刷新）。 */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  )
})

/* 兼容旧版页面脚本可能发出的 SKIP_WAITING 消息（新版已改为安装即接管）。 */
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)

  // 跨域资源不缓存，避免 API 数据、OSS 图片、地图瓦片陈旧或污染缓存
  if (url.origin !== self.location.origin) return

  // 导航请求：优先网络保证内容最新，失败回退缓存
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('/index.html')),
        ),
    )
    return
  }

  // 同源静态资源：命中缓存立即返回，同时后台更新
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(() => cached)

      return cached || networkFetch
    }),
  )
})
