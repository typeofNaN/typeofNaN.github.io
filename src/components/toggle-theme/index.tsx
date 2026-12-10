'use client'

import { useTheme } from 'next-themes'
import { MouseEvent, useCallback, useEffect } from 'react'

import { Icon } from '@/src/components/local-icon'

const themeIcons: Record<string, string> = {
  system: 'proicons:dark-theme',
  light: 'mdi:white-balance-sunny',
  dark: 'mdi:moon-waning-crescent',
}

const getNextTheme = (theme: string) => {
  if (theme === 'system') return 'light'
  if (theme === 'light') return 'dark'
  return 'system'
}

const ToggleTheme = () => {
  const { theme = 'system', resolvedTheme, setTheme } = useTheme()

  useEffect(() => {
    document.documentElement.dataset.themeMode = theme
  }, [theme])

  const handleClick = useCallback(
    async (event: MouseEvent<HTMLDivElement>) => {
      const nextTheme = getNextTheme(theme)
      // 动画方向取决于「当前实际渲染的主题」，跟随系统时 theme 恒为 system，必须用 resolvedTheme
      const isDarkMode = resolvedTheme === 'dark'
      const x = event.clientX
      const y = event.clientY

      // 不支持 View Transitions 的浏览器（Firefox / Safari 18-）直接切换，避免抛错导致无法切换主题
      if (!document.startViewTransition) {
        document.documentElement.dataset.themeMode = nextTheme
        setTheme(nextTheme)
        return
      }

      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      )

      const transition = document.startViewTransition(() => {
        document.documentElement.dataset.themeMode = nextTheme
        setTheme(nextTheme)
      })

      await transition.ready

      const clipPath = [`circle(0px at ${x}px ${y}px)`, `circle(${endRadius}px at ${x}px ${y}px)`]

      document.documentElement.animate(
        {
          clipPath: isDarkMode ? clipPath : [...clipPath].reverse(),
        },
        {
          duration: 300,
          easing: 'ease-in',
          pseudoElement: isDarkMode ? '::view-transition-new(root)' : '::view-transition-old(root)',
        },
      )
    },
    [theme, resolvedTheme, setTheme],
  )

  return (
    <div
      className="flex h-[30px] w-[30px] cursor-pointer items-center justify-center text-[var(--site-accent)]"
      onClick={handleClick}
      title="切换主题"
      aria-label="切换主题"
      role="button"
      tabIndex={0}
    >
      <Icon icon={themeIcons.system} className="theme-mode-icon theme-mode-icon-system" />
      <Icon icon={themeIcons.light} className="theme-mode-icon theme-mode-icon-light" />
      <Icon icon={themeIcons.dark} className="theme-mode-icon theme-mode-icon-dark" />
    </div>
  )
}

export default ToggleTheme
