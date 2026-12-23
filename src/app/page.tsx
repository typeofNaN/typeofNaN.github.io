'use client'

import { useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { Avatar } from '@heroui/react'
import { ArrowRight, MapPin, Images, FolderKanban, MessageCircle } from 'lucide-react'
import Typeit from 'typeit-react'
import { SkillPackList, LifeTrajectory, OssHost } from '@/src/constants'
import { Icon } from '@/src/components/local-icon'
import HeroArtScene from '@/src/components/hero-three-scene'
import WechatApplet from '../components/wechat-applet'
import GithubContributions from '@/src/components/github-contributions'
import OpenSourceStats from '@/src/components/open-source-stats'
import { REVEAL_CLASS, REVEAL_DELAY } from '@/src/constants/reveal'

const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_LINK || 'https://github.com/typeofNaN'
const BLOG_URL = 'https://typeofNaN.github.io/vuepress-blog/'
const OLD_BOY_URL = 'https://30.typeofnan.cn'
const AUTHOR_NAME = process.env.NEXT_PUBLIC_AUTHOR_NAME || 'typeofNaN'
const SOCIAL_LINK_CLASS = [
  'flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm',
  'border border-[var(--hero-button-border)] bg-[var(--hero-button-background)] text-[var(--hero-accent)]',
  'transition-[transform,border-color,background-color,box-shadow] duration-[280ms]',
  'ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:scale-[1.06]',
  'hover:border-[var(--hero-accent)] hover:bg-[color-mix(in_srgb,var(--hero-button-background),white_18%)]',
  'hover:shadow-[0_10px_26px_rgba(39,118,111,0.14)]',
].join(' ')

// Tailwind 需要静态完整的类名，故四个入场延迟写成字面量而非模板拼接
const ENTER_CLASS = {
  1: 'opacity-0 animate-[hero-enter_800ms_cubic-bezier(0.22,1,0.36,1)_100ms_forwards] motion-reduce:opacity-100 motion-reduce:animate-none',
  2: 'opacity-0 animate-[hero-enter_800ms_cubic-bezier(0.22,1,0.36,1)_230ms_forwards] motion-reduce:opacity-100 motion-reduce:animate-none',
  3: 'opacity-0 animate-[hero-enter_800ms_cubic-bezier(0.22,1,0.36,1)_340ms_forwards] motion-reduce:opacity-100 motion-reduce:animate-none',
  4: 'opacity-0 animate-[hero-enter_800ms_cubic-bezier(0.22,1,0.36,1)_440ms_forwards] motion-reduce:opacity-100 motion-reduce:animate-none',
} as const
const TOGGLE_CLASS =
  'group mt-3 inline-flex cursor-pointer items-center gap-2.5 border-b border-current py-2.5 text-[13px] leading-none font-bold text-[var(--site-accent)] transition-all hover:gap-3.5 hover:text-[var(--site-accent-hover)] [&_svg]:h-4 [&_svg]:w-4 [&_svg]:transition-transform aria-expanded:[&_svg]:-rotate-90'

const getHelloStr = () => {
  const hour = new Date().getHours()
  if (hour >= 3 && hour < 8) return '早上好'
  if (hour >= 8 && hour < 12) return '上午好'
  if (hour >= 12 && hour < 14) return '中午好'
  if (hour >= 14 && hour < 18) return '下午好'
  return '晚上好'
}

const typeitOptions = {
  strings: [
    `Hello，${getHelloStr()}！我是 typeofNaN，一名软件开发工程师。欢迎来到我的个人空间。这里展示了一些我的足迹、博客、项目、生活。如你所见，我有着还不错的设计灵感和编码能力，我会经常在 Github 上开源一些「有用」或「没用」的小物件。如果有些输出恰好帮助了你，也期待你的 Follow 和 Star。茫茫人海，很幸运，在这里，遇见你 ❤️`,
  ],
  lifeLike: true,
  speed: 120,
  loop: false,
}

const Home = () => {
  const [timelineExpanded, setTimelineExpanded] = useState(false)
  const [skillsExpanded, setSkillsExpanded] = useState(false)
  const visibleTimeline = timelineExpanded ? LifeTrajectory : LifeTrajectory.slice(0, 6)
  const visibleSkills = skillsExpanded ? SkillPackList : SkillPackList.slice(0, 12)

  return (
    <div className="bg-[var(--site-background)] text-[var(--site-foreground)] transition-colors duration-300">
      <section className="home-hero relative h-[clamp(390px,54vh,540px)] min-h-[390px] w-full overflow-hidden max-[800px]:h-auto max-[800px]:min-h-0">
        <div className="absolute inset-0 bg-[var(--hero-background)]">
          <div
            className={[
              'absolute inset-0 bg-[radial-gradient(ellipse_at_78%_52%,var(--hero-fallback-glow),transparent_40%),var(--hero-background)]',
              'after:absolute after:inset-0 after:opacity-[0.23] after:bg-[var(--grain-texture-fine)]',
            ].join(' ')}
            aria-hidden="true"
          />
          <HeroArtScene />
        </div>
        <div
          className={[
            'pointer-events-none absolute inset-0',
            'bg-[linear-gradient(90deg,var(--hero-overlay-strong)_0%,var(--hero-overlay-mid)_37%,transparent_61%),linear-gradient(0deg,var(--hero-overlay-bottom),transparent_24%)]',
            'max-[800px]:bg-[linear-gradient(90deg,var(--hero-overlay-strong)_0%,var(--hero-overlay-mid)_48%,transparent_88%),linear-gradient(0deg,var(--hero-overlay-strong)_0%,transparent_54%)]',
          ].join(' ')}
        />
        <div className="relative mx-auto flex h-full w-full max-w-[1200px] min-w-0 items-center px-4 sm:px-6 max-[800px]:min-h-[430px] max-[800px]:items-end max-[800px]:px-[18px] max-[800px]:pt-[190px] max-[800px]:pb-[42px]">
          <div className="hero-copy min-w-0 w-[min(610px,100%)] max-w-full text-[var(--hero-text)] max-[800px]:w-full max-[800px]:max-w-[320px]">
            <div className={`${ENTER_CLASS[1]} flex items-center gap-[14px]`}>
              <Avatar size="lg" className="shrink-0">
                <Avatar.Image src={OssHost + 'web/images/avatar.jpg'} alt={AUTHOR_NAME} />
                <Avatar.Fallback>NaN</Avatar.Fallback>
              </Avatar>
              <div className="min-w-0">
                <p className="mb-[2px] text-[11px] font-bold tracking-[.14em] text-[var(--hero-muted)]">
                  HELLO, I AM
                </p>
                <h1 className="max-w-full text-[clamp(30px,4vw,48px)] leading-[1.12] font-bold [overflow-wrap:anywhere] max-[800px]:text-[28px]">
                  {AUTHOR_NAME}
                </h1>
              </div>
            </div>
            <p
              className={`${ENTER_CLASS[2]} mt-7 max-w-full text-[clamp(22px,3vw,34px)] leading-[1.35] font-semibold [overflow-wrap:anywhere] max-[800px]:mt-[22px] max-[800px]:text-[22px]`}
            >
              <span className="max-[800px]:block">喜欢就是信仰，</span>
              <span className="max-[800px]:block">热爱会是力量</span>
            </p>
            <p
              className={`${ENTER_CLASS[3]} mt-[10px] max-w-full text-[15px] text-[var(--hero-muted)] [overflow-wrap:anywhere] max-[800px]:max-w-[18rem] max-[800px]:text-sm max-[800px]:leading-[1.65]`}
            >
              软件开发工程师，记录代码、项目与生活。
            </p>
            <div
              className={`${ENTER_CLASS[4]} mt-[26px] flex max-w-full flex-wrap items-center gap-[10px] max-[360px]:gap-2`}
            >
              <Link
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className={SOCIAL_LINK_CLASS}
                title="Github"
              >
                <Icon icon="ri:github-fill" fontSize={24} />
              </Link>
              <Link
                href={BLOG_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="博客"
                className={SOCIAL_LINK_CLASS}
                title="博客"
              >
                <Icon icon="ri:blogger-line" fontSize={24} />
              </Link>
              <Link
                href={OLD_BOY_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="老男孩"
                className={SOCIAL_LINK_CLASS}
                title="老男孩"
              >
                <Icon icon="fluent-emoji-high-contrast:boy" fontSize={24} />
              </Link>
              <WechatApplet className={SOCIAL_LINK_CLASS} />
              <Link
                href="mailto:dmdefine6@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="电子邮件"
                className={SOCIAL_LINK_CLASS}
                title="Email"
              >
                <Icon icon="mynaui:envelope" fontSize={24} />
              </Link>
              <Link
                href="/feed.xml"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="RSS 订阅"
                className={SOCIAL_LINK_CLASS}
                title="RSS 订阅"
              >
                <Icon icon="ri:rss-line" fontSize={24} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto w-[min(1320px,calc(100%_-_80px))] max-[800px]:w-[calc(100%_-_36px)]">
        <section
          data-reveal
          className={`${REVEAL_CLASS} min-h-[150px] border-b border-[var(--site-border)] py-[34px] max-sm:min-h-[138px] max-sm:py-7`}
        >
          <p className="mb-2 text-[11px] font-bold tracking-[0.08em] text-[var(--site-accent)]">
            A FEW WORDS
          </p>
          <Typeit
            options={typeitOptions}
            className="block text-base leading-[1.85] text-[var(--site-foreground)] italic opacity-[80]"
          />
        </section>

        <GithubContributions />

        <OpenSourceStats />

        <section
          data-reveal
          className={`${REVEAL_CLASS} group grid grid-cols-[220px_1fr_330px] gap-[46px] border-b border-[var(--site-border)] py-[54px] max-[800px]:grid-cols-1 max-[800px]:gap-[38px]`}
        >
          <div data-reveal className={`${REVEAL_CLASS} ${REVEAL_DELAY[1]}`}>
            <span className="mb-5 block h-0.5 w-[34px] bg-[var(--site-accent)]" />
            <h2 className="text-[29px] tracking-[-.03em]">人生轨迹</h2>
            <p className="mt-2.5 text-[9px] leading-[1.7] tracking-[.24em] text-[var(--site-subtle)]">
              SOME MOMENTS
              <br />
              IN MY LIFE
            </p>
          </div>
          <div data-reveal className={`${REVEAL_CLASS} ${REVEAL_DELAY[2]} group`}>
            <ol className="list-none pt-[7px]">
              {visibleTimeline.map(({ date, content }, index) => {
                const isCurrent = index === visibleTimeline.length - 1 && date === '今天'
                return (
                  <li
                    key={`${date}-${content}`}
                    className={[
                      'relative grid grid-cols-[92px_1fr] gap-5 border-l border-[var(--site-border)] pb-[26px] pl-7',
                      'opacity-0 [transform:translateX(-10px)]',
                      'group-data-[visible=true]:animate-[timeline-enter_520ms_cubic-bezier(0.22,1,0.36,1)_var(--row-delay,120ms)_forwards]',
                      'max-sm:grid-cols-[78px_1fr] max-sm:gap-3',
                    ].join(' ')}
                    style={{ '--row-delay': `${index * 55 + 120}ms` } as CSSProperties}
                  >
                    <span
                      className={`absolute rounded-full ${isCurrent ? 'top-[3px] -left-2 h-[15px] w-[15px] bg-[#ef6c65] shadow-[0_0_0_5px_var(--site-background)] transition-[box-shadow] duration-300 ease-[ease]' : 'top-1.5 -left-[5px] h-[9px] w-[9px] bg-[var(--site-muted)]'}`}
                    />
                    <time className="text-xs text-[var(--site-foreground)]">{date}</time>
                    <p className="text-xs leading-[1.55] text-[var(--site-muted)]">{content}</p>
                  </li>
                )
              })}
            </ol>
            <button
              className={TOGGLE_CLASS}
              type="button"
              onClick={() => setTimelineExpanded((value) => !value)}
              aria-expanded={timelineExpanded}
            >
              {timelineExpanded ? '收起人生轨迹' : `展开全部 ${LifeTrajectory.length} 条轨迹`}{' '}
              <ArrowRight />
            </button>
          </div>
          <figure
            className={[
              'group/figure relative m-0 h-[340px] overflow-hidden max-[800px]:h-[280px]',
              `${REVEAL_DELAY[3]} [clip-path:inset(0_100%_0_0)]`,
              'transition-[clip-path] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[var(--reveal-delay,0ms)]',
              'group-data-[visible=true]:[clip-path:inset(0_0_0_0)]',
            ].join(' ')}
          >
            {/* The static export serves this remote OSS image directly. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="h-full w-full object-cover [transform:scale(1.04)] transition-[transform,filter] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/figure:[transform:scale(1.09)] group-hover/figure:[filter:saturate(1.06)_contrast(1.02)]"
              src={OssHost + 'web/images/mountain-field-note.png'}
              alt="云雾漫过群山与森林"
            />
            <figcaption className="absolute right-[22px] bottom-6 text-[17px] leading-[1.6] text-white italic [text-shadow:0_2px_8px_#000]">
              山高路远，
              <br />
              但一直在路上。
            </figcaption>
          </figure>
        </section>

        <section
          data-reveal
          className={`${REVEAL_CLASS} group grid grid-cols-[220px_1fr] gap-[46px] border-b border-[var(--site-border)] py-[54px] max-[800px]:grid-cols-1 max-[800px]:gap-[38px]`}
        >
          <div data-reveal className={`${REVEAL_CLASS} ${REVEAL_DELAY[1]}`}>
            <span className="mb-5 block h-0.5 w-[34px] bg-[var(--site-accent)]" />
            <h2 className="text-[29px] tracking-[-.03em]">技能与工具</h2>
            <p className="mt-2.5 text-[9px] leading-[1.7] tracking-[.24em] text-[var(--site-subtle)]">
              SKILLS &amp; TOOLS
            </p>
            <span className="mt-8 block text-[13px] leading-[1.7] text-[var(--site-muted)]">
              持续学习，
              <br />
              用喜欢的工具创造有价值的东西。
            </span>
          </div>
          <div>
            <div className="grid grid-cols-2 gap-x-14 gap-y-7 py-2 max-[800px]:grid-cols-1">
              {visibleSkills.map(({ skillName, icon, proficiency }) => (
                <div className="group/row grid grid-cols-[38px_1fr] gap-x-3.5" key={skillName}>
                  {/* Skill icons have dynamic remote URLs and are rendered as-is. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    className="row-span-2 h-[30px] w-[30px] self-center transition-[transform] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/row:[transform:translateY(-2px)_rotate(-4deg)_scale(1.08)]"
                    src={icon}
                    alt=""
                  />
                  <div className="flex justify-between text-[13px]">
                    <span>{skillName}</span>
                    <span>{proficiency}%</span>
                  </div>
                  <div className="mt-[9px] h-1 bg-[var(--site-surface-soft)]">
                    <span
                      className="block h-full w-0 origin-left bg-[var(--site-accent)] transition-[width] duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[visible=true]:w-[var(--skill-value)]"
                      style={{ '--skill-value': `${proficiency}%` } as CSSProperties}
                    />
                  </div>
                </div>
              ))}
            </div>
            <button
              className={TOGGLE_CLASS}
              type="button"
              onClick={() => setSkillsExpanded((value) => !value)}
              aria-expanded={skillsExpanded}
            >
              {skillsExpanded ? '收起技能列表' : `展开全部 ${SkillPackList.length} 项技能`}{' '}
              <ArrowRight />
            </button>
          </div>
        </section>

        <nav
          data-reveal
          className={`${REVEAL_CLASS} grid grid-cols-4 py-[42px] max-[800px]:grid-cols-1`}
          aria-label="探索更多"
        >
          {[
            {
              href: '/map',
              icon: MapPin,
              title: '去看看走过的地方',
              detail: 'FOOTPRINTS · 用脚步感受这个世界',
            },
            {
              href: '/project',
              icon: FolderKanban,
              title: '浏览项目',
              detail: 'PROJECTS · 把想法变成现实',
            },
            {
              href: '/album',
              icon: Images,
              title: '翻翻相册',
              detail: 'PHOTOS · 定格生活中的美好',
            },
            {
              href: '/guestbook',
              icon: MessageCircle,
              title: '留言互动',
              detail: 'GUESTBOOK · 留下你的只言片语',
            },
          ].map(({ href, icon: DestinationIcon, title, detail }, index) => (
            <Link
              key={href}
              href={href}
              className={[
                'relative flex min-h-[92px] items-center gap-5 overflow-hidden border-[var(--site-border)] px-9',
                'transition-[color,transform] duration-[300ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
                'hover:-translate-y-0.75 hover:text-[var(--site-accent-hover)]',
                'before:absolute before:inset-2 before:inset-x-2.5 before:-z-1 before:bg-[linear-gradient(120deg,transparent,var(--site-accent-soft))]',
                'before:opacity-0 before:[transform:translateX(-18px)] before:transition-[opacity,transform] before:duration-[360ms]',
                'before:ease-[cubic-bezier(0.22,1,0.36,1)] hover:before:opacity-100 hover:before:[transform:translateX(0)]',
                '[&_svg]:transition-[transform,color] [&_svg]:duration-[320ms] [&_svg]:ease-[cubic-bezier(0.22,1,0.36,1)]',
                'hover:[&_svg]:translate-x-1 hover:[&_svg]:text-[var(--site-accent-hover)]',
                'max-[800px]:border-b max-[800px]:px-0 max-[800px]:py-6',
                index < 3 ? 'border-r max-[800px]:border-r-0' : '',
                index === 0 ? 'pl-0' : '',
              ].join(' ')}
            >
              <DestinationIcon
                className="h-[42px] w-[42px] text-[var(--site-accent)]"
                strokeWidth={1.2}
              />
              <span>
                <strong className="flex items-center gap-3 text-[17px]">
                  {title} <ArrowRight className="h-[18px] w-[18px]" />
                </strong>
                <small className="mt-2 block text-[9px] tracking-[.14em] text-[var(--site-subtle)]">
                  {detail}
                </small>
              </span>
            </Link>
          ))}
        </nav>
      </main>
    </div>
  )
}

export default Home
