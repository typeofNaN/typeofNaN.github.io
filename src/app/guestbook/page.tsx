'use client'

import { Icon } from '@/src/components/local-icon'
import GiscusComments from '@/src/components/giscus-comments'
import { PAGE_INTRO_CLASS, REVEAL_CLASS } from '@/src/constants/reveal'

const Guestbook = () => (
  <div className="mx-auto flex min-h-[calc(100vh-121px)] w-full max-w-[1280px] flex-col px-5 pt-12 pb-20 sm:px-8 lg:px-10">
    <header
      data-reveal
      className={`${PAGE_INTRO_CLASS} ${REVEAL_CLASS} mb-10 grid grid-cols-[1fr_auto] items-end border-b border-[var(--site-border)] pb-8 max-md:grid-cols-1`}
    >
      <div>
        <h1 className="font-serif text-[46px] leading-none font-semibold tracking-[-.04em]">
          留言
        </h1>
        <p className="mt-3 text-[20px] tracking-[.08em] text-[var(--site-muted)]">
          很高兴，在这里遇见你 ❤️
        </p>
      </div>
      <p className="max-w-[190px] border-l border-[var(--site-border)] pl-6 text-sm leading-7 text-[var(--site-subtle)] max-md:hidden">
        山海自有归期，
        <br />
        风雨自有相逢。
      </p>
    </header>

    <section data-reveal className={REVEAL_CLASS}>
      <div className="mb-5 flex items-center gap-[10px]">
        <div className="h-5 w-1 shrink-0 rounded-sm bg-[var(--site-accent)]" />
        <h2 className="flex items-center gap-2 text-[18px] font-bold">
          <Icon icon="ri:message-line" className="text-[var(--site-accent)]" />
          说点什么吧
        </h2>
      </div>

      <GiscusComments />

      <p className="mt-5 flex items-center gap-2 text-xs leading-6 text-[var(--site-subtle)]">
        <Icon icon="ri:github-fill" />
        需要 GitHub 账号留言，内容公开可见；每一条我都会认真读。
      </p>
    </section>
  </div>
)

export default Guestbook
