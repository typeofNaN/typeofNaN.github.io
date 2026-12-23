import type { Metadata } from 'next'
import Script from 'next/script'

import { CommonFooter, CommonHeader } from './components'
import LoveHeart from '@/src/components/heart-animate'
import ThemeProvider from '@/src/components/theme-provider'
import SiteMotion from '@/src/components/site-motion'
import OpeningIntro from '@/src/components/opening-intro'
import { INTRO_GUARD_SCRIPT } from '@/src/components/opening-intro/guard'
import PwaRegister from '@/src/components/pwa-register'
import { buildDomainGuardScript } from '@/src/utils/domain-guard'
import './globals.css'
import './animations.css'

export const metadata: Metadata = {
  title: 'typeofNaN',
  keywords: 'typeofNaN、六碗面、个人网站、前端技术开发、JavaScript 技术',
  description: '喜欢就是信仰，热爱会是力量',
}

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="zh-CN" suppressHydrationWarning>
    <head>
      {/* PWA: manifest 与图标，静态导出时 public/ 下文件原样输出到站点根路径 */}
      <link rel="manifest" href="/manifest.webmanifest" />
      <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      <meta name="theme-color" content="#f6f8f7" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="apple-mobile-web-app-title" content="typeofNaN" />
      {/* RSS 订阅源：构建期由 scripts/generate-feed.mjs 生成 */}
      <link rel="alternate" type="application/rss+xml" title="typeofNaN" href="/feed.xml" />
      {/* 原生内联脚本：HTML 解析阶段立即同步执行，不依赖 Next.js 客户端 JS 加载。
          仅生产环境注入；非法域名在页面渲染前跳回官方域名，开发环境不限制。 */}
      {process.env.NODE_ENV === 'production' && (
        <script id="domain-guard" dangerouslySetInnerHTML={{ __html: buildDomainGuardScript() }} />
      )}
      {/* 与开场动画同步的首帧守卫：站内整页跳转 / 前进后退时不播放 */}
      <script id="intro-guard" dangerouslySetInnerHTML={{ __html: INTRO_GUARD_SCRIPT }} />
    </head>
    <body>
      <OpeningIntro />
      <Script id="theme-mode" strategy="beforeInteractive">
        {`try {
          const theme = localStorage.getItem('theme')
          document.documentElement.dataset.themeMode = ['light', 'dark'].includes(theme || '')
            ? theme
            : 'system'
        } catch (_) {
          document.documentElement.dataset.themeMode = 'system'
        }`}
      </Script>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <div
          className="fixed inset-0 -z-1 bg-[linear-gradient(var(--site-background),var(--site-background)),url(../assets/images/background.png)] bg-[position:top_center] bg-repeat"
          aria-hidden="true"
        />
        <SiteMotion />
        <PwaRegister />
        <LoveHeart>
          <CommonHeader />
          <main className="pt-[60px]">{children}</main>
          <CommonFooter />
        </LoveHeart>
      </ThemeProvider>
    </body>
  </html>
)

export default RootLayout
