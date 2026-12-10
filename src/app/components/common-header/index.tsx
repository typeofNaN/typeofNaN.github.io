'use client'

import React, { memo } from 'react'
import Link from 'next/link'
import { Separator } from '@heroui/react'

import { CommonNav } from '..'
import ToggleTheme from '@/src/components/toggle-theme'
import logo from '@/src/assets/images/logo.png'

// 静态图片在 Next.js 下导入为含 src 的对象，在 Vite 下为 URL 字符串，统一取出 src
const resolveAssetSrc = (asset: unknown): string =>
  typeof asset === 'string' ? asset : (asset as { src: string }).src

const logoSrc = resolveAssetSrc(logo)

const CommonHeader: React.FC = () => (
  <header className="fixed top-0 left-0 z-[99] h-[60px] w-full border-b border-[var(--site-border)] bg-[var(--site-header-bg)] backdrop-blur-[16px] backdrop-saturate-[1.4]">
    <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
      <div className="flex h-full items-center select-none">
        <Link
          href="/"
          className="site-brand flex items-center gap-2 text-[19px] leading-none font-bold text-[var(--site-foreground)] sm:text-[22px]"
        >
          <img
            src={logoSrc}
            alt="logo"
            className="h-[26px] w-[26px] object-contain sm:h-[30px] sm:w-[30px]"
          />
          typeofNaN
        </Link>
      </div>
      <div className="flex items-center gap-[2px] text-[18px] sm:gap-[8px] sm:text-[20px]">
        <CommonNav />
        <span className="flex h-[18px] max-sm:hidden">
          <Separator orientation="vertical" />
        </span>
        <ToggleTheme />
      </div>
    </div>
  </header>
)

export default memo(CommonHeader)
