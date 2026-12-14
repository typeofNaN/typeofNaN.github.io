import type { Metadata } from 'next'
import Script from 'next/script'

import { CommonFooter, CommonHeader } from './components'
import LoveHeart from '@/src/components/heart-animate'
import ThemeProvider from '@/src/components/theme-provider'
import SiteMotion from '@/src/components/site-motion'
import OpeningIntro from '@/src/components/opening-intro'
import { buildDomainGuardScript } from '@/src/utils/domain-guard'
import './globals.css'

export const metadata: Metadata = {
  title: 'typeofNaN',
  keywords: 'typeofNaN、六碗面、个人网站、前端技术开发、JavaScript 技术',
  description: '喜欢就是信仰，热爱会是力量',
}

const RootLayout = ({ children }: { children: React.ReactNode }) => (
  <html lang="zh-CN" suppressHydrationWarning>
    <head>
      {/* 原生内联脚本：HTML 解析阶段立即同步执行，不依赖 Next.js 客户端 JS 加载。
          仅生产环境注入；非法域名在页面渲染前跳回官方域名，开发环境不限制。 */}
      {process.env.NODE_ENV === 'production' && (
        <script id="domain-guard" dangerouslySetInnerHTML={{ __html: buildDomainGuardScript() }} />
      )}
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
        <div className="site-background fixed inset-0 -z-1" />
        <SiteMotion />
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
