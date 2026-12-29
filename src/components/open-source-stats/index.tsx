'use client'

import { useEffect, useRef, useState, type ComponentType } from 'react'
import Link from 'next/link'
import {
  BadgeCheck,
  Building2,
  ChevronRight,
  CloudDownload,
  Eye,
  FolderGit2,
  Package,
  RefreshCw,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { SiGithub, SiGitee, SiJsdelivr, SiNpm } from '@icons-pack/react-simple-icons'
import { fetchAllPlatformStats, type PlatformData, type PlatformKey } from '@/src/utils/open-source-stats'
import { easeOutExpo, formatCountUp, type CountFormat } from '@/src/utils/count-up'
import { REVEAL_CLASS } from '@/src/constants/reveal'

const GITHUB_USERNAME = 'typeofNaN'
const NPM_USERNAME = process.env.NEXT_PUBLIC_NPM_USERNAME || 'typeofnan'
const GITEE_USERNAME = process.env.NEXT_PUBLIC_GITEE_USERNAME || 'typeofnan'
const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_LINK || `https://github.com/${GITHUB_USERNAME}`
const CACHE_KEY = `open-source-stats:${GITHUB_USERNAME}:${NPM_USERNAME}:${GITEE_USERNAME}:v2`
const CACHE_TTL = 15 * 60_000
const FALLBACK_TTL = 12 * 60 * 60_000

const COUNT_DURATION = 1100
/** waiting: 未进入视口；counting: 播放计数动画；static: 减少动效时直接显示终值 */
type CountMode = 'waiting' | 'counting' | 'static'

type MetricDef = {
  icon: LucideIcon
  label: string
  unit: string
  get: (data: Partial<PlatformData>) => number | null | undefined
  format?: CountFormat
  accent?: boolean
}

type PlatformDef = {
  key: PlatformKey
  title: string
  href: string
  logo: ComponentType<{ className?: string }>
  logoClass: string
  metrics: MetricDef[]
}

const PLATFORMS: PlatformDef[] = [
  {
    key: 'github',
    title: '我在 GitHub',
    href: GITHUB_URL,
    logo: SiGithub,
    logoClass: 'text-[var(--site-foreground)]',
    metrics: [
      { icon: Star, label: '共获得', unit: '个 star', get: (data) => data.github?.stars },
      { icon: FolderGit2, label: '共维护', unit: '个开源项目', get: (data) => data.github?.repos },
      { icon: Building2, label: '维护/发起', unit: '个开源组织', get: (data) => data.github?.orgs },
    ],
  },
  {
    key: 'npm',
    title: '我在 NPM',
    href: `https://www.npmjs.com/~${NPM_USERNAME}`,
    logo: SiNpm,
    logoClass: 'text-[#cb3837]',
    metrics: [
      { icon: Package, label: '发布了', unit: '个公共软件包', get: (data) => data.npm?.packages },
      { icon: CloudDownload, label: '被下载', unit: '次', get: (data) => data.npm?.downloads, accent: true },
      { icon: BadgeCheck, label: '平均评分', unit: '分', get: (data) => data.npm?.score, format: 'score' },
    ],
  },
  {
    key: 'gitee',
    title: '我在 Gitee',
    href: `https://gitee.com/${GITEE_USERNAME}`,
    logo: SiGitee,
    // Gitee 官方品牌红；暗色背景下提亮一档保证对比度
    logoClass: 'text-[#c71d23] [.dark_&]:text-[#ef5350]',
    metrics: [
      { icon: FolderGit2, label: '共维护', unit: '个开源项目', get: (data) => data.gitee?.repos },
      { icon: Star, label: '共获得', unit: '个 star', get: (data) => data.gitee?.stars },
      { icon: Eye, label: '被 watch', unit: '次', get: (data) => data.gitee?.watchers },
    ],
  },
  {
    key: 'jsdelivr',
    title: '我在 jsDelivr',
    href: 'https://www.jsdelivr.com/',
    logo: SiJsdelivr,
    logoClass: 'text-[#e84d3d]',
    metrics: [
      { icon: CloudDownload, label: '累计被请求', unit: '次', get: (data) => data.jsdelivr?.hits },
      { icon: Users, label: '近 30 天', unit: '次请求', get: (data) => data.jsdelivr?.monthly },
      { icon: Package, label: '托管', unit: '个软件包', get: (data) => data.jsdelivr?.packages },
    ],
  },
]

const CARD_CLASS = [
  'group block rounded-[10px] border border-[var(--site-border)] bg-[var(--site-surface)]',
  'px-4 py-4 transition-[transform,box-shadow,border-color] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
  'hover:-translate-y-0.5 hover:border-[color-mix(in_srgb,var(--site-border),var(--site-accent)_35%)]',
  'hover:shadow-[var(--site-shadow)] motion-reduce:hover:translate-y-0',
].join(' ')

/** 数据就绪且进入视口后，用 rAF 把数字从 0 缓动到真实值 */
const CountUpNumber = ({
  value,
  format = 'number',
  mode,
  delay,
  accent,
}: {
  value: number | null | undefined
  format?: CountFormat
  mode: CountMode
  delay: number
  accent?: boolean
}) => {
  const [display, setDisplay] = useState<number | null>(null)
  const displayRef = useRef<number | null>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    if (mode !== 'counting' || value === null || value === undefined) return
    const from = startedRef.current ? (displayRef.current ?? 0) : 0
    startedRef.current = true
    displayRef.current = from
    setDisplay(from)

    let frame = 0
    let startTime: number | null = null
    const tick = (now: number) => {
      if (startTime === null) startTime = now
      const elapsed = now - startTime - delay
      if (elapsed < 0) {
        frame = requestAnimationFrame(tick)
        return
      }
      const current = from + (value - from) * easeOutExpo(elapsed / COUNT_DURATION)
      displayRef.current = current
      setDisplay(current)
      if (elapsed < COUNT_DURATION) frame = requestAnimationFrame(tick)
      else {
        displayRef.current = value
        setDisplay(value)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mode, value, delay])

  const finalText = value === null || value === undefined ? '—' : formatCountUp(value, format)
  const text = value === null || value === undefined ? '—' : mode === 'static' ? finalText : formatCountUp(display ?? 0, format)

  return (
    <strong
      className={`text-[15px] leading-none font-bold tabular-nums ${accent ? 'text-[#cb3837]' : 'text-[var(--site-foreground)]'}`}
    >
      {/* 动画过程只对视觉可见，读屏器始终读到最终真实值 */}
      <span aria-hidden="true">{finalText === '—' ? '—' : text}</span>
      <span className="sr-only">{finalText}</span>
    </strong>
  )
}

const StatRow = ({
  metric,
  data,
  mode,
  delay,
}: {
  metric: MetricDef
  data: Partial<PlatformData>
  mode: CountMode
  delay: number
}) => {
  const RowIcon = metric.icon
  return (
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0 text-[12px] leading-[1.7] text-[var(--site-muted)]">
      <RowIcon className="h-[13px] w-[13px] shrink-0 text-[var(--site-subtle)]" strokeWidth={1.7} aria-hidden="true" />
      <span>{metric.label}</span>
      <CountUpNumber
        value={metric.get(data)}
        format={metric.format}
        mode={mode}
        delay={delay}
        accent={metric.accent}
      />
      <span>{metric.unit}</span>
    </div>
  )
}

const StatCard = ({
  platform,
  data,
  mode,
  index,
}: {
  platform: PlatformDef
  data: Partial<PlatformData>
  mode: CountMode
  index: number
}) => {
  const Logo = platform.logo
  return (
    <Link
      href={platform.href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${platform.title}（在新窗口打开）`}
      className={CARD_CLASS}
    >
      <div className="mb-3 flex items-center gap-2">
        <Logo className={`h-[19px] w-[19px] shrink-0 ${platform.logoClass}`} />
        <h3 className="text-[15px] leading-none font-semibold tracking-[-.02em] text-[var(--site-foreground)]">
          {platform.title}
        </h3>
        <ChevronRight
          className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--site-subtle)] transition-[transform,color] duration-[300ms] group-hover:translate-x-0.5 group-hover:text-[var(--site-accent)]"
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </div>
      <div className="flex flex-col gap-2">
        {platform.metrics.map((metric, metricIndex) => (
          <StatRow
            key={metric.label + metric.unit}
            metric={metric}
            data={data}
            mode={mode}
            delay={index * 90 + metricIndex * 70}
          />
        ))}
      </div>
    </Link>
  )
}

const OpenSourceStats = () => {
  const [data, setData] = useState<Partial<PlatformData>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [inView, setInView] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const mode: CountMode = reduceMotion ? 'static' : inView ? 'counting' : 'waiting'

  // 数字动画只在区块进入视口时启动；数据晚于滚动到达时由 CountUpNumber 的 value 变化自动补播
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduceMotion(media.matches)
    const element = sectionRef.current
    if (!element || media.matches) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.12 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const readCache = (storage: Storage, ttl: number) => {
      try {
        const raw = storage.getItem(CACHE_KEY)
        if (!raw) return null
        const cached = JSON.parse(raw) as { savedAt: number; data: Partial<PlatformData> }
        if (cached?.data && Date.now() - cached.savedAt < ttl) return cached.data
        storage.removeItem(CACHE_KEY)
      } catch {
        try {
          storage.removeItem(CACHE_KEY)
        } catch {
          // 隐私模式下存储不可用，忽略即可
        }
      }
      return null
    }

    const load = () => {
      setLoading(true)
      setError(false)
      const fresh = readCache(sessionStorage, CACHE_TTL)
      if (fresh) {
        setData(fresh)
        setLoading(false)
        return
      }

      fetchAllPlatformStats(
        { githubUsername: GITHUB_USERNAME, npmUsername: NPM_USERNAME, giteeUsername: GITEE_USERNAME },
        controller.signal,
      )
        .then((nextData) => {
          if (!active) return
          if (Object.keys(nextData).length === 0) {
            const saved = readCache(localStorage, FALLBACK_TTL)
            if (saved) setData(saved)
            else setError(true)
            return
          }
          setData(nextData)
          const payload = JSON.stringify({ savedAt: Date.now(), data: nextData })
          try {
            sessionStorage.setItem(CACHE_KEY, payload)
            localStorage.setItem(CACHE_KEY, payload)
          } catch {
            // 忽略存储配额或隐私模式限制
          }
        })
        .catch((reason) => {
          if (!active || reason?.name === 'AbortError') return
          const saved = readCache(localStorage, FALLBACK_TTL)
          if (saved) setData(saved)
          else setError(true)
        })
        .finally(() => {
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

  return (
    <section
      ref={sectionRef}
      data-reveal
      className={`${REVEAL_CLASS} border-b border-[var(--site-border)] py-8 max-[800px]:py-7`}
      aria-labelledby="open-source-stats-title"
      aria-busy={loading}
    >
      <h2 id="open-source-stats-title" className="sr-only">
        GitHub、NPM、Gitee 与 jsDelivr 开源数据
      </h2>
      <div className="grid grid-cols-4 gap-3 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1">
        {PLATFORMS.map((platform, index) => (
          <StatCard key={platform.key} platform={platform} data={data} mode={mode} index={index} />
        ))}
      </div>
      {error && (
        <button
          type="button"
          onClick={() => setRetry(Date.now())}
          className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-[var(--site-accent)]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> 数据加载失败，点击重试
        </button>
      )}
    </section>
  )
}

export default OpenSourceStats
