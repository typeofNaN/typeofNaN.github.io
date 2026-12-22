'use client'

import Giscus from '@giscus/react'
import { useTheme } from 'next-themes'
import { useEffect, useState } from 'react'

import { Icon } from '@/src/components/local-icon'
import { GiscusConfig, isGiscusConfigured } from '@/src/constants'

/**
 * Giscus 留言板
 * - 主题跟随站点明暗切换（resolvedTheme 挂载后确定，避免 hydration 不一致）
 * - 未配置 categoryId 时显示引导卡片，避免 Giscus 在页面上报底层错误
 */
const GiscusComments = () => {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!isGiscusConfigured) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--site-border)] bg-[var(--site-surface-soft)] px-6 py-12 text-center">
        <Icon
          icon="ri:message-line"
          className="mx-auto mb-4 text-[30px] text-[var(--site-accent)]"
        />
        <h2 className="font-serif text-[22px] font-semibold text-[var(--site-foreground)]">
          此处留白，待你来书
        </h2>
        <p className="mx-auto mt-3 max-w-[520px] text-sm leading-7 text-[var(--site-muted)]">
          留言板正在搭建中，很快就能在这里写下你的想法。在此之前，欢迎通过{' '}
          <a
            href="https://github.com/typeofNaN/typeofNaN.github.io/issues"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--site-accent)] underline underline-offset-4"
          >
            Issues
          </a>{' '}
          与我聊聊。
        </p>
      </div>
    )
  }

  // 挂载前不渲染 Giscus，避免 resolvedTheme 未就绪导致主题闪烁
  if (!mounted) return <div className="min-h-[320px]" aria-hidden="true" />

  return (
    <div className="giscus-wrap overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] p-4 sm:p-6">
      <Giscus
        id="guestbook"
        repo={GiscusConfig.repo}
        repoId={GiscusConfig.repoId}
        category={GiscusConfig.category}
        categoryId={GiscusConfig.categoryId}
        mapping={GiscusConfig.mapping}
        reactionsEnabled="1"
        emitMetadata="0"
        inputPosition="top"
        theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
        lang={GiscusConfig.lang}
        loading="lazy"
      />
    </div>
  )
}

export default GiscusComments
