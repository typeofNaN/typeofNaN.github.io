'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import Link from 'next/link'
import { ExternalLink, RefreshCw } from 'lucide-react'
import { useTheme } from 'next-themes'
import { buildContributionWeeks, contributionLevel, contributionSummary, fetchPublicCommitCounts, getContributionAtPoint, getResponsiveCanvasGrid, positionCanvasLabel, type CanvasGrid, type ContributionDay } from '@/src/utils/github-contributions'
import { REVEAL_CLASS } from '@/src/constants/reveal'

const USERNAME = 'typeofNaN'
const LIGHT_COLORS = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39']
const DARK_COLORS = ['#252b31', '#0e4429', '#006d32', '#26a641', '#39d353']
const CACHE_KEY = `github-public-commits:${USERNAME}`

const GithubContributions = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const shellRef = useRef<HTMLDivElement>(null)
  const gridRef = useRef<CanvasGrid>({ left: 30, top: 24, step: 14, cellSize: 10 })
  const { resolvedTheme } = useTheme()
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [tooltip, setTooltip] = useState<{ day: ContributionDay; x: number; y: number } | null>(null)
  const weeks = useMemo(() => buildContributionWeeks(counts), [counts])
  const summary = useMemo(() => contributionSummary(weeks.flat()), [weeks])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const load = () => {
      setLoading(true)
      setError(false)
      try {
        const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? 'null') as { savedAt: number; counts: Record<string, number> } | null
        if (cached && Date.now() - cached.savedAt < 15 * 60_000) {
          setCounts(cached.counts)
          setLoading(false)
          return
        }
      } catch {
        sessionStorage.removeItem(CACHE_KEY)
      }
      fetchPublicCommitCounts(USERNAME, controller.signal).then((nextCounts) => {
        if (!active) return
        setCounts(nextCounts)
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), counts: nextCounts }))
      }).catch((reason) => {
        if (active && reason?.name !== 'AbortError') setError(true)
      }).finally(() => {
        if (active) setLoading(false)
      })
    }
    const idle = window.requestIdleCallback?.(load, { timeout: 1200 })
    const timer = idle === undefined ? window.setTimeout(load, 0) : undefined
    return () => {
      active = false
      controller.abort()
      if (idle !== undefined) window.cancelIdleCallback?.(idle)
      if (timer !== undefined) window.clearTimeout(timer)
    }
  }, [retry])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const shell = shellRef.current
    if (!canvas || !shell) return
    const width = shell.clientWidth
    const compact = width < 560
    const ratio = window.devicePixelRatio || 1
    const { left, top, step, cellSize } = getResponsiveCanvasGrid(width, compact)
    const height = Math.ceil(top + step * 7 + (compact ? 10 : 15))
    canvas.width = width * ratio
    canvas.height = height * ratio
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    const context = canvas.getContext('2d')
    if (!context) return
    context.scale(ratio, ratio)
    context.clearRect(0, 0, width, height)
    gridRef.current = { left, top, step, cellSize }
    const colors = resolvedTheme === 'dark' ? DARK_COLORS : LIGHT_COLORS
    weeks.forEach((week, column) => week.forEach((day, row) => {
      if (day.future) return
      context.fillStyle = colors[contributionLevel(day.count)]
      context.beginPath()
      context.roundRect(left + column * step, top + row * step, cellSize, cellSize, Math.min(2, cellSize / 4))
      context.fill()
    }))
    context.font = `${compact ? 9 : 10}px ui-sans-serif, system-ui, sans-serif`
    context.fillStyle = resolvedTheme === 'dark' ? '#8b949e' : '#57606a'
    const monthEvery = compact ? 2 : 1
    let lastMonth = -1
    weeks.forEach((week, column) => {
      const month = new Date(`${week[0].date}T00:00:00Z`).getUTCMonth()
      if (month !== lastMonth) {
        if (month % monthEvery === 0) {
          const label = `${month + 1}月`
          const labelX = positionCanvasLabel(left + column * step, width, context.measureText(label).width)
          context.fillText(label, labelX, 12)
        }
        lastMonth = month
      }
    })
    if (!compact) {
      context.fillText('一', left - 24, top + step * 2 - 2)
      context.fillText('三', left - 24, top + step * 4 - 2)
      context.fillText('五', left - 24, top + step * 6 - 2)
    }
  }, [resolvedTheme, weeks])

  useEffect(() => {
    draw()
    const observer = new ResizeObserver(draw)
    if (shellRef.current) observer.observe(shellRef.current)
    return () => observer.disconnect()
  }, [draw])

  const handlePointer = (event: PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const pointerX = event.clientX - rect.left
    const pointerY = event.clientY - rect.top
    const day = getContributionAtPoint(weeks, pointerX, pointerY, gridRef.current)
    event.currentTarget.style.cursor = day ? 'pointer' : 'default'
    setTooltip(day ? { day, x: Math.max(58, Math.min(rect.width - 58, pointerX)), y: pointerY } : null)
  }

  const statClass = (side: 'left' | 'right') => [
    'relative hidden min-w-0 text-center text-[var(--site-subtle)] min-[1100px]:block',
    '[&>span:not(:first-child)]:mt-[3px] [&>span:not(:first-child)]:block [&>span:not(:first-child)]:text-[8px] [&>span:not(:first-child)]:tracking-[0.2em]',
    'after:absolute after:top-1/2 after:h-px after:w-[clamp(22px,3vw,54px)]',
    'after:bg-[linear-gradient(90deg,transparent,var(--site-border))]',
    side === 'left'
      ? 'after:right-0'
      : 'after:right-auto after:left-0 after:[transform:rotate(180deg)]',
  ].join(' ')

  return <section data-reveal className={`${REVEAL_CLASS} border-b border-[var(--site-border)] py-[54px] max-[800px]:py-10`} aria-labelledby="github-contributions-title">
    <div className="mb-7 flex items-end justify-between gap-6 max-sm:flex-wrap max-sm:items-start max-sm:gap-3">
      <div><span className="mb-5 block h-0.5 w-[34px] bg-[var(--site-accent)]" /><h2 id="github-contributions-title" className="text-[29px] tracking-[-.03em]">GitHub 日历</h2><p className="mt-2 text-[9px] tracking-[.24em] text-[var(--site-subtle)]">PUBLIC REPOSITORY COMMITS</p></div>
      <Link href={`https://github.com/${USERNAME}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs text-[var(--site-muted)] transition-colors hover:text-[var(--site-accent)]">@{USERNAME} <ExternalLink className="h-3.5 w-3.5" /></Link>
    </div>
    <div className="rounded-md border border-[var(--site-border)] bg-[var(--site-surface)] p-5 max-sm:px-3">
      <div className="grid items-center min-[1100px]:grid-cols-[minmax(150px,1fr)_minmax(640px,780px)_minmax(150px,1fr)] min-[1100px]:gap-[clamp(18px,2.2vw,42px)]">
        <aside className={statClass('left')} aria-label={loading ? '正在加载年度提交统计' : `过去一年共 ${summary.total} 次公开提交`}>
          <span className="mb-1 block text-[8px] tracking-[0.25em] text-[var(--site-accent)]">YEARLY</span>
          <strong className="block font-[Georgia,'Times_New_Roman',serif] text-[clamp(28px,2.2vw,42px)] leading-none font-normal">{loading ? '—' : summary.total}</strong>
          <span>PUBLIC COMMITS</span>
        </aside>
        <div ref={shellRef} className="relative min-h-[clamp(82px,17vw,132px)] w-full overflow-visible" aria-busy={loading}>
          <canvas ref={canvasRef} className="block w-full touch-pan-y" aria-label={`${USERNAME} 过去一年的公开仓库提交日历`} onPointerMove={handlePointer} onPointerLeave={() => setTooltip(null)} />
          {loading && <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-[4px] bg-[color-mix(in_srgb,var(--site-surface)_86%,transparent)] text-[11px] text-[var(--site-subtle)]" role="status"><span className="h-3 w-3 animate-[contribution-pulse_1.4s_ease-in-out_infinite_alternate] rounded-full border-2 border-[var(--site-border)] border-t-[var(--site-accent)] motion-reduce:animate-none" />正在获取提交记录…</div>}
          {tooltip && <div className={`pointer-events-none absolute z-2 grid min-w-[104px] gap-0.5 rounded-[5px] border border-[var(--site-border)] bg-[var(--site-text)] px-[9px] py-[7px] text-[10px] leading-[1.4] whitespace-nowrap shadow-[0_5px_16px_rgb(0_0_0/18%)] [&_span]:opacity-[0.72] ${tooltip.y < 58 ? '[transform:translate(-50%,15px)]' : '[transform:translate(-50%,calc(-100%_-_9px))]'}`} style={{ left: tooltip.x, top: tooltip.y }}><strong>{tooltip.day.count} 次提交</strong><span>{tooltip.day.date}</span></div>}
        </div>
        <aside className={statClass('right')} aria-label={loading ? '正在加载年度活跃日统计' : `过去一年有 ${summary.activeDays} 个活跃日`}>
          <span className="mb-1 block text-[8px] tracking-[0.25em] text-[var(--site-accent)]">ACTIVITY</span>
          <strong className="block font-[Georgia,'Times_New_Roman',serif] text-[clamp(28px,2.2vw,42px)] leading-none font-normal">{loading ? '—' : summary.activeDays}</strong>
          <span>ACTIVE DAYS</span>
          <div className="mt-3 flex justify-center gap-[3px]" aria-hidden="true"><em className="mx-0.5 text-[8px] leading-[7px] text-[var(--site-subtle)] not-italic">少</em>
            {LIGHT_COLORS.map((color, index) => <i key={color} className="h-[7px] w-[7px] rounded-[2px] bg-[var(--legend-light)] dark:bg-[var(--legend-dark)]" style={{ '--legend-light': color, '--legend-dark': DARK_COLORS[index] } as CSSProperties} />)}
            <em className="mx-0.5 text-[8px] leading-[7px] text-[var(--site-subtle)] not-italic">多</em>
          </div>
        </aside>
      </div>
      {error && <button type="button" onClick={() => setRetry(Date.now())} className="mt-2 inline-flex items-center gap-2 text-xs font-semibold text-[var(--site-accent)]"><RefreshCw className="h-3.5 w-3.5" /> 数据加载失败，点击重试</button>}
    </div>
  </section>
}

export default GithubContributions
