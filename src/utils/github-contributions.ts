export type CommitSearchItem = { commit: { author: { date: string | null } | null } }
export type ContributionDay = { date: string; count: number; future: boolean }
export type CanvasGrid = { left: number; top: number; step: number; cellSize: number }

const DAY = 86_400_000
const isoDay = (date: Date) => date.toISOString().slice(0, 10)

export const aggregateCommitsByDay = (commits: CommitSearchItem[]) =>
  commits.reduce<Record<string, number>>((days, item) => {
    const date = item.commit.author?.date?.slice(0, 10)
    if (date) days[date] = (days[date] ?? 0) + 1
    return days
  }, {})

export const buildContributionWeeks = (counts: Record<string, number>, today = new Date()): ContributionDay[][] => {
  const end = new Date(`${isoDay(today)}T00:00:00Z`)
  const first = new Date(end.getTime() - 52 * 7 * DAY - end.getUTCDay() * DAY)
  return Array.from({ length: 53 }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const current = new Date(first.getTime() + (week * 7 + weekday) * DAY)
      const date = isoDay(current)
      return { date, count: counts[date] ?? 0, future: current > end }
    }),
  )
}

export const contributionLevel = (count: number) => {
  if (count === 0) return 0
  if (count < 3) return 1
  if (count < 6) return 2
  if (count < 10) return 3
  return 4
}

export const contributionSummary = (days: ContributionDay[]) => {
  const values = days.filter((day) => !day.future).map((day) => day.count)
  return {
    total: values.reduce((sum, count) => sum + count, 0),
    activeDays: values.filter((count) => count > 0).length,
  }
}

export const positionCanvasLabel = (x: number, canvasWidth: number, labelWidth: number, padding = 4) =>
  Math.max(padding, Math.min(canvasWidth - labelWidth - padding, x))

export const getResponsiveCanvasGrid = (width: number, compact: boolean): CanvasGrid => {
  const available = width - (compact ? 8 : 36)
  const step = Math.min(14, available / 53)
  const gridWidth = step * 53
  const left = compact ? 4 : Math.max(32, (width - gridWidth) / 2)
  const cellSize = Math.max(3, Math.min(11, step - Math.max(1.5, step * 0.2)))
  return { left, top: compact ? 25 : 28, step, cellSize }
}

export const getContributionAtPoint = (weeks: ContributionDay[][], x: number, y: number, grid: CanvasGrid) => {
  const column = Math.floor((x - grid.left) / grid.step)
  const row = Math.floor((y - grid.top) / grid.step)
  const cellX = x - grid.left - column * grid.step
  const cellY = y - grid.top - row * grid.step
  if (column < 0 || column >= weeks.length || row < 0 || row > 6 || cellX < 0 || cellY < 0 || cellX > grid.cellSize || cellY > grid.cellSize) return null
  const day = weeks[column][row]
  return day.future ? null : day
}

export const fetchPublicCommitCounts = async (username: string, signal?: AbortSignal) => {
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 370)
  const query = encodeURIComponent(`author:${username} committer-date:>=${isoDay(since)}`)
  const commits: CommitSearchItem[] = []
  for (let page = 1; page <= 10; page += 1) {
    const response = await fetch(`https://api.github.com/search/commits?q=${query}&sort=committer-date&order=desc&per_page=100&page=${page}`, {
      signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!response.ok) throw new Error(`GitHub API ${response.status}`)
    const data = (await response.json()) as { items: CommitSearchItem[] }
    commits.push(...data.items)
    if (data.items.length < 100) break
  }
  return aggregateCommitsByDay(commits)
}
