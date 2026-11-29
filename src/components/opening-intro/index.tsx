'use client'

import { useEffect, useRef, useState } from 'react'
import { INTRO_STROKES, INTRO_VIEW_BOX } from './glyphs'

/** 与 globals.css 中 intro-screen 动画总时长保持一致（毫秒）。 */
const INTRO_DURATION = 5000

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
 * 开场动画：黑底 + iPhone 风格彩色手写体 typeofNaN 逐笔书写，5 秒后淡出。
 * 每条 path 就是一笔，用 stroke-dashoffset 让笔画可见地一笔一笔写出来。
 * 放在 RootLayout 中，客户端路由切换时不重新挂载，只在整页进入 / 刷新时播放。
 */
const OpeningIntro = () => {
  const svgRef = useRef<SVGSVGElement>(null)
  const [writing, setWriting] = useState(false)
  const [mounted, setMounted] = useState(true)

  useEffect(() => {
    // 尊重系统的「减少动态效果」设置，直接跳过开场动画
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setMounted(false)
      return
    }

    // 按笔画长度换算书写时长，保持运笔速度一致；放慢运笔、减少重叠，让每笔看得清楚。
    let elapsed = 0
    svgRef.current?.querySelectorAll<SVGPathElement>('.intro-stroke').forEach((path) => {
      const length = Math.ceil(path.getTotalLength())
      const duration = Math.min(700, Math.max(265, Math.round(length * 2.4)))
      path.style.setProperty('--stroke-length', `${length}`)
      path.style.setProperty('--stroke-duration', `${duration}ms`)
      path.style.setProperty('--stroke-delay', `${elapsed}ms`)
      elapsed += duration * 0.76
    })
    setWriting(true)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const timer = window.setTimeout(() => {
      // 组件只是返回 null 并未真正卸载，需在此主动解锁滚动
      document.body.style.overflow = previousOverflow
      setMounted(false)
    }, INTRO_DURATION)

    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previousOverflow
    }
  }, [])

  if (!mounted) return null

  return (
    <div className="opening-intro" data-writing={writing ? 'true' : 'false'} aria-hidden="true">
      <svg ref={svgRef} className="opening-intro__word" viewBox={INTRO_VIEW_BOX}>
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
        {INTRO_STROKES.map((d, index) => (
          <path key={index} className="intro-stroke" d={d} stroke="url(#intro-rainbow)" />
        ))}
      </svg>
    </div>
  )
}

export default OpeningIntro
