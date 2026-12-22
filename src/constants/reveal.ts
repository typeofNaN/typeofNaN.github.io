/** 滚动进入视口时的渐显工具类，配合 site-motion 的 data-reveal / data-visible。 */
export const REVEAL_CLASS =
  'opacity-0 translate-y-7 transition-[opacity,transform] duration-[720ms] ease-[cubic-bezier(0.22,1,0.36,1)] delay-[var(--reveal-delay,0ms)] data-[visible=true]:opacity-100 data-[visible=true]:translate-y-0 motion-reduce:opacity-100 motion-reduce:translate-y-0 motion-reduce:transition-none'

/** 渐显延迟档位，替代原先的 reveal-delay-1 / 2 / 3 */
export const REVEAL_DELAY = {
  1: '[--reveal-delay:90ms]',
  2: '[--reveal-delay:170ms]',
  3: '[--reveal-delay:250ms]',
} as const

/** 页面标题下沿的渐变装饰线，渐显后从左侧展开 */
export const PAGE_INTRO_CLASS =
  'relative after:absolute after:right-0 after:-bottom-px after:left-0 after:h-px after:bg-[linear-gradient(90deg,var(--site-accent),transparent_38%)] after:origin-left after:scale-x-0 after:transition-[transform] after:duration-[900ms] after:delay-[180ms] data-[visible=true]:after:scale-x-100'
