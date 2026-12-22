'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw, X } from 'lucide-react'

/**
 * PWA 注册组件
 * - 生产环境注册 /sw.js，开发环境跳过，避免缓存干扰 HMR
 * - 发现新版本时显示更新提示，用户点击后再让新 SW 接管并刷新
 * - 首次安装（clients.claim）不算更新，不触发刷新
 * - theme-color 跟随站点明暗主题，让浏览器地址栏与页面一致
 */
const PwaRegister = () => {
  // 用户是否已主动确认更新：只有主动更新后的 controllerchange 才刷新页面
  const updateConfirmed = useRef(false)
  const [hasUpdate, setHasUpdate] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // 静态导出 + 多域名部署，仅在浏览器支持且生产环境注册
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return

    let cancelled = false

    const onControllerChange = () => {
      if (!updateConfirmed.current) return
      updateConfirmed.current = false
      window.location.reload()
    }
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register('/sw.js')
        if (cancelled) return

        // 页面打开时已存在等待中的新 SW
        if (registration.waiting && navigator.serviceWorker.controller) {
          setHasUpdate(true)
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing
          if (!installing) return
          installing.addEventListener('statechange', () => {
            // installed 且存在旧 controller，说明是版本更新而非首次安装
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              setHasUpdate(true)
            }
          })
        })
      } catch {
        // 注册失败不影响站点正常使用（如非 HTTPS、受限浏览器）
      }
    }

    // 等页面加载完成再注册，避免与首屏资源抢占带宽
    if (document.readyState === 'complete') {
      register()
    } else {
      window.addEventListener('load', register, { once: true })
    }

    return () => {
      cancelled = true
      window.removeEventListener('load', register)
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange)
    }
  }, [])

  // theme-color 跟随 next-themes 切换的 class，保持浏览器 chrome 与页面一致
  useEffect(() => {
    const applyThemeColor = () => {
      const isDark = document.documentElement.classList.contains('dark')
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute('content', isDark ? '#0d1212' : '#f6f8f7')
    }
    applyThemeColor()
    const observer = new MutationObserver(applyThemeColor)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  const handleUpdate = useCallback(() => {
    updateConfirmed.current = true
    navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.waiting?.postMessage({ type: 'SKIP_WAITING' }))
      .catch(() => {
        // 通知失败则直接刷新，避免用户卡在提示上
        updateConfirmed.current = false
        window.location.reload()
      })
  }, [])

  if (!hasUpdate || dismissed) return null

  return (
    <div
      role="status"
      className="fixed bottom-5 left-1/2 z-[90] flex w-[min(360px,calc(100vw-32px))] -translate-x-1/2 items-center gap-3 rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] px-4 py-3 text-[13px] text-[var(--site-foreground)] shadow-[var(--site-shadow)]"
    >
      <RefreshCw className="h-4 w-4 shrink-0 text-[var(--site-accent)]" aria-hidden="true" />
      <span className="min-w-0 flex-1">发现新版本，更新后即可查看最新内容</span>
      <button
        type="button"
        onClick={handleUpdate}
        className="shrink-0 rounded-md bg-[var(--site-accent)] px-3 py-1.5 font-medium text-white transition hover:bg-[var(--site-accent-hover)]"
      >
        立即更新
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="稍后再说"
        className="shrink-0 rounded-md p-1 text-[var(--site-subtle)] transition hover:text-[var(--site-foreground)]"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}

export default PwaRegister
