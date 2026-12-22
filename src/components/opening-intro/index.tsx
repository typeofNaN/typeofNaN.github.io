'use client'

import { CSSProperties, useEffect, useRef, useState } from 'react'
import { INTRO_STROKES, INTRO_STROKE_TIMINGS, INTRO_VIEW_BOX } from './glyphs'
import './intro.css'

/** 与 intro-screen 动画总时长保持一致（毫秒）。 */
const INTRO_DURATION = 5000
/** 点击快速关闭时，与 intro-dismiss 动画时长保持一致（毫秒）。 */
const DISMISS_DURATION = 180

const [viewBoxX, , viewBoxWidth] = INTRO_VIEW_BOX.split(' ').map(Number)
const GRADIENT_END = viewBoxX + viewBoxWidth

/** iPhone 风格彩虹渐变，沿用 Apple 系统配色的色相顺序 */
const RAINBOW_STOPS = [
  { offset: '0%', color: '#ff3b30' },
  { offset: '16%', color: '#ff9500' },
  { offset: '32%', color: '#ffcc00' },
  { offset: '48%', color: '#34c759' },
  { offset: '64%', color: '#00c7be' },
  { offset: '80%', color: '#007aff' },
  { offset: '100%', color: '#af52de' },
]

/**
 * 开场动画：黑底 + iPhone 风格彩色手写体 typeofNaN 逐笔书写，5 秒后淡出；
 * 播放期间任意点击 / 触摸 / 按键可立即快速关闭。
 * 每条 path 就是一笔，用 stroke-dashoffset 让笔画可见地一笔一笔写出来。
 * 书写时长与延时在 SSR 阶段就以 CSS 变量输出，动画从首帧立即开始，不等待 JS 水合；
 * 放在 RootLayout 中，客户端路由切换时不重新挂载，只在整页进入 / 刷新时播放。
 */
const OpeningIntro = () => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const [mounted, setMounted] = useState(true)

  useEffect(() => {
    const root = document.documentElement
    // 首帧守卫跳过（站内整页跳转 / 前进后退）或本次会话已播过，直接卸载
    if (root.dataset.intro === 'skip' || root.dataset.intro === 'done') {
      setMounted(false)
      return
    }

    // 尊重系统的「减少动态效果」设置，直接跳过开场动画
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.dataset.intro = 'done'
      setMounted(false)
      return
    }

    const mountedAt = performance.now()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // CSS 动画在首帧就已启动，按 intro-screen 的实际起点推算剩余时间，
    // 避免水合较慢时滚动锁比画面多留一两秒。
    const screenAnim = containerRef.current?.getAnimations().find(
      (animation) => 'animationName' in animation && animation.animationName === 'intro-screen',
    )
    // Web Animations 的 currentTime / startTime 可能是 CSSNumberish，这里只取数值毫秒
    const toMillis = (value: unknown) => (typeof value === 'number' ? value : 0)
    const currentTime = toMillis(document.timeline?.currentTime)
    const animationStart =
      screenAnim && screenAnim.startTime != null && screenAnim.playState !== 'finished'
        ? toMillis(screenAnim.startTime)
        : null
    // 找不到动画说明样式尚未应用，不能当作已播完，按完整时长兜底等待
    const elapsed = animationStart == null ? 0 : Math.max(0, currentTime - animationStart)
    const remaining = Math.max(0, INTRO_DURATION - elapsed)

    let ended = false
    let timer = 0
    let dismissTimer = 0

    const detach = () => {
      window.removeEventListener('pointerdown', dismiss)
      window.removeEventListener('keydown', dismiss)
      containerRef.current?.removeEventListener('animationend', onAnimationEnd)
    }

    // 正常播完：组件只是返回 null 并未真正卸载，需在此主动解锁滚动
    const finish = () => {
      if (ended) return
      ended = true
      detach()
      window.clearTimeout(timer)
      window.clearTimeout(dismissTimer)
      document.body.style.overflow = previousOverflow
      root.dataset.intro = 'done'
      setMounted(false)
    }

    const onAnimationEnd = (event: AnimationEvent) => {
      if (event.animationName === 'intro-screen') finish()
    }

    // 点击快速关闭：立刻解锁滚动并触发短淡出，结束后移除遮罩
    const dismiss = () => {
      if (ended) return
      ended = true
      detach()
      window.clearTimeout(timer)
      document.body.style.overflow = previousOverflow
      setClosing(true)
      dismissTimer = window.setTimeout(() => {
        root.dataset.intro = 'done'
        setMounted(false)
      }, DISMISS_DURATION)
    }

    timer = window.setTimeout(finish, remaining)
    containerRef.current?.addEventListener('animationend', onAnimationEnd)
    // pointerdown 同时覆盖鼠标与触摸，响应比 click 更早；keydown 方便键盘跳过
    window.addEventListener('pointerdown', dismiss, { passive: true })
    window.addEventListener('keydown', dismiss, { passive: true })

    return () => {
      detach()
      window.clearTimeout(timer)
      window.clearTimeout(dismissTimer)
      document.body.style.overflow = previousOverflow
      // 非 StrictMode 的立即重挂载，而是播放中途因路由切换被卸载：标记已播，避免重播
      if (performance.now() - mountedAt > 500) root.dataset.intro = 'done'
    }
  }, [])

  if (!mounted) return null

  return (
    <div
      ref={containerRef}
      className={[
        'opening-intro fixed inset-0 z-[9999] grid place-items-center bg-[#050505] motion-reduce:hidden',
        'animate-[intro-screen_5000ms_linear_both]',
        'data-[state=closing]:pointer-events-none data-[state=closing]:animate-[intro-dismiss_180ms_ease-out_forwards]',
      ].join(' ')}
      data-state={closing ? 'closing' : 'playing'}
      aria-hidden="true"
    >
      <svg
        className="h-auto w-[min(78vw,680px)] overflow-visible"
        viewBox={INTRO_VIEW_BOX}
      >
        <defs>
          <linearGradient
            id="intro-rainbow"
            gradientUnits="userSpaceOnUse"
            x1={viewBoxX}
            y1="0"
            x2={GRADIENT_END}
            y2="0"
          >
            {RAINBOW_STOPS.map(({ offset, color }) => (
              <stop key={offset} offset={offset} stopColor={color} />
            ))}
          </linearGradient>
        </defs>
        {INTRO_STROKES.map((d, index) => {
          const [length, delay, duration] = INTRO_STROKE_TIMINGS[index]
          return (
            <path
              key={index}
              className={[
                'intro-stroke fill-none stroke-[6] [stroke-linecap:round] [stroke-linejoin:round]',
                '[stroke-dasharray:var(--stroke-length,2000)] [stroke-dashoffset:var(--stroke-length,2000)]',
                'animate-[intro-write_var(--stroke-duration,200ms)_cubic-bezier(0.35,0,0.25,1)_var(--stroke-delay,0ms)_both]',
              ].join(' ')}
              style={
                {
                  '--stroke-length': length,
                  '--stroke-duration': `${duration}ms`,
                  '--stroke-delay': `${delay}ms`,
                } as CSSProperties
              }
              d={d}
              stroke="url(#intro-rainbow)"
            />
          )
        })}
      </svg>
    </div>
  )
}

export default OpeningIntro
