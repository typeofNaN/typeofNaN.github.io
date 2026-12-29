const NUMBER_FORMAT = new Intl.NumberFormat('en-US')

export type CountFormat = 'number' | 'score'

/** 计数动画缓动：起步快、尾段减速，结束时精确落到 1 */
export const easeOutExpo = (progress: number) => {
  const t = Math.min(1, Math.max(0, progress))
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t)
}

/** 把动画中间值格式化成展示文本；整数用千分位，评分保留 3 位小数 */
export const formatCountUp = (value: number, format: CountFormat = 'number') =>
  format === 'score' ? value.toFixed(3) : NUMBER_FORMAT.format(Math.round(value))
