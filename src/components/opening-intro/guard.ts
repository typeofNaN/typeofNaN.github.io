/**
 * 在 HTML 解析阶段同步判定本次加载是否需要播放开场动画，结果写入 <html data-intro>。
 * 由 layout.tsx 以内联 <script> 放进 <head>，不依赖客户端 JS 或 React 水合。
 * - 首次进入（type=navigate 且无同源 referrer）、刷新（type=reload）：播放
 * - 站内整页跳转（referrer 同源）、前进 / 后退：跳过，避免切换路由重播
 */
export const INTRO_GUARD_SCRIPT = `try {
  var nav = performance.getEntriesByType('navigation')[0]
  var type = nav && nav.type
  var skip = type === 'back_forward'
  if (!skip && type === 'navigate' && document.referrer) {
    if (new URL(document.referrer).origin === location.origin) skip = true
  }
  if (skip) document.documentElement.setAttribute('data-intro', 'skip')
} catch (e) {}`
