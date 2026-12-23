export type PlatformKey = 'github' | 'npm' | 'gitee' | 'jsdelivr'

export type GitHubStats = { stars: number; repos: number; orgs: number | null }
export type NpmStats = { packages: number; downloads: number; score: number }
export type GiteeStats = { repos: number; stars: number; watchers: number; followers: number }
export type JsDelivrStats = { hits: number; monthly: number; packages: number }

export type PlatformData = {
  github: GitHubStats
  npm: NpmStats
  gitee: GiteeStats
  jsdelivr: JsDelivrStats
}

export type GitHubRepo = { stargazers_count: number; fork?: boolean }
export type NpmSearchObject = { package: { name: string }; score?: { final?: number } }
export type NpmDownloadResult = { downloads?: number }
export type GiteeRepo = { stargazers_count?: number; watchers_count?: number }
export type JsDelivrHits = { hits?: { total?: number; dates?: Record<string, number> } }

const GITHUB_API = 'https://api.github.com'
const NPM_REGISTRY = 'https://registry.npmjs.org'
const NPM_DOWNLOADS = 'https://api.npmjs.org/downloads/point'
const GITEE_API = 'https://gitee.com/api/v5'
const JSDELIVR_API = 'https://data.jsdelivr.com/v1/stats/packages/npm'
const MAX_REPO_PAGES = 10
const CONCURRENCY = 4

class HttpError extends Error {
  status: number
  constructor(status: number, url: string) {
    super(`HTTP ${status} for ${url}`)
    this.name = 'HttpError'
    this.status = status
  }
}

const isoDay = (date: Date) => date.toISOString().slice(0, 10)

export const getYesterdayISO = (today = new Date()) => {
  const yesterday = new Date(`${isoDay(today)}T00:00:00Z`)
  yesterday.setUTCDate(yesterday.getUTCDate() - 1)
  return isoDay(yesterday)
}

export const summarizeGitHubRepos = (repos: GitHubRepo[], fallbackCount?: number) => ({
  stars: repos.reduce((total, repo) => total + (repo.stargazers_count || 0), 0),
  repos: fallbackCount || repos.length,
})

export const averageNpmScore = (objects: NpmSearchObject[]) => {
  const scores = objects
    .map((item) => item.score?.final)
    .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  if (scores.length === 0) return 0
  const average = scores.reduce((total, value) => total + value, 0) / scores.length
  return Math.round(average * 1000) / 1000
}

export const sumNpmDownloads = (results: NpmDownloadResult[]) =>
  results.reduce((total, result) => total + (result.downloads || 0), 0)

export const summarizeGiteeRepos = (repos: GiteeRepo[]) => ({
  stars: repos.reduce((total, repo) => total + (repo.stargazers_count || 0), 0),
  watchers: repos.reduce((total, repo) => total + (repo.watchers_count || 0), 0),
})

/** 统计最近 30 天（含昨天）的 CDN 命中数 */
export const recentHits = (dates: Record<string, number> | undefined, end: string) => {
  if (!dates) return 0
  const start = new Date(`${end}T00:00:00Z`)
  start.setUTCDate(start.getUTCDate() - 29)
  const from = isoDay(start)
  return Object.entries(dates)
    .filter(([date]) => date >= from && date <= end)
    .reduce((total, [, count]) => total + count, 0)
}

export const summarizeJsDelivr = (results: JsDelivrHits[], end: string) => {
  const active = results.filter((item) => (item.hits?.total || 0) > 0)
  return {
    hits: active.reduce((total, item) => total + (item.hits?.total || 0), 0),
    monthly: results.reduce((total, item) => total + recentHits(item.hits?.dates, end), 0),
    packages: active.length,
  }
}

const fetchJson = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
  const response = await fetch(url, {
    signal,
    headers: { Accept: 'application/json' },
  })
  if (!response.ok) throw new HttpError(response.status, url)
  return (await response.json()) as T
}

/** 并发池：逐项抓取，单个请求失败可按需忽略 */
const mapWithConcurrency = async <T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
  skipErrors: boolean,
): Promise<R[]> => {
  let cursor = 0
  const results: R[] = []
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (cursor < items.length) {
        const item = items[cursor]
        cursor += 1
        try {
          results.push(await worker(item))
        } catch (error) {
          if (!skipErrors || (error as { name?: string })?.name === 'AbortError') throw error
        }
      }
    }),
  )
  return results
}

const fetchGitHubCoreStats = async (username: string, signal?: AbortSignal): Promise<GitHubStats> => {
  const encoded = encodeURIComponent(username)
  const [orgs, firstPage] = await Promise.all([
    fetchJson<unknown[]>(`${GITHUB_API}/users/${encoded}/orgs?per_page=100`, signal),
    fetchJson<GitHubRepo[]>(`${GITHUB_API}/users/${encoded}/repos?type=owner&per_page=100&page=1`, signal),
  ])
  const repos = [...firstPage]
  for (let page = 2; page <= MAX_REPO_PAGES && firstPage.length === 100; page += 1) {
    const batch = await fetchJson<GitHubRepo[]>(
      `${GITHUB_API}/users/${encoded}/repos?type=owner&per_page=100&page=${page}`,
      signal,
    )
    repos.push(...batch)
    if (batch.length < 100) break
  }
  return { stars: summarizeGitHubRepos(repos).stars, repos: repos.length, orgs: orgs.length }
}

// 未认证的 GitHub Core API 每小时仅 60 次，共享出口 IP 容易触顶；
// 此时改用独立配额的 Search API 获取 star 与仓库数，组织数留空而不是编造。
const fetchGitHubSearchFallback = async (username: string, signal?: AbortSignal): Promise<GitHubStats> => {
  const query = encodeURIComponent(`user:${username}`)
  let stars = 0
  let repos = 0
  for (let page = 1; page <= MAX_REPO_PAGES; page += 1) {
    const result = await fetchJson<{ total_count?: number; items?: GitHubRepo[] }>(
      `${GITHUB_API}/search/repositories?q=${query}&per_page=100&page=${page}`,
      signal,
    )
    const items = result.items ?? []
    if (page === 1) repos = result.total_count ?? items.length
    stars += summarizeGitHubRepos(items).stars
    if (items.length < 100) break
  }
  return { stars, repos, orgs: null }
}

const fetchGitHubStats = async (username: string, signal?: AbortSignal): Promise<GitHubStats> => {
  try {
    return await fetchGitHubCoreStats(username, signal)
  } catch (error) {
    if (error instanceof HttpError && (error.status === 403 || error.status === 429)) {
      return fetchGitHubSearchFallback(username, signal)
    }
    throw error
  }
}

type NpmSearchResult = { total: number; names: string[]; objects: NpmSearchObject[] }

const fetchNpmSearch = async (npmUsername: string, signal?: AbortSignal): Promise<NpmSearchResult> => {
  const query = encodeURIComponent(`maintainer:${npmUsername}`)
  const search = await fetchJson<{ total?: number; objects?: NpmSearchObject[] }>(
    `${NPM_REGISTRY}/-/v1/search?text=${query}&size=250`,
    signal,
  )
  const objects = search.objects ?? []
  const names = objects.map((item) => item.package.name)
  return { total: search.total ?? names.length, names, objects }
}

const fetchNpmStats = async (search: NpmSearchResult, signal?: AbortSignal): Promise<NpmStats> => {
  const end = getYesterdayISO()
  const results = await mapWithConcurrency(
    search.names,
    CONCURRENCY,
    (name) => fetchJson<NpmDownloadResult>(`${NPM_DOWNLOADS}/2010-01-01:${end}/${encodeURIComponent(name)}`, signal),
    true,
  )
  return { packages: search.total, downloads: sumNpmDownloads(results), score: averageNpmScore(search.objects) }
}

const fetchGiteeStats = async (giteeUsername: string, signal?: AbortSignal): Promise<GiteeStats> => {
  const encoded = encodeURIComponent(giteeUsername)
  const [user, repos] = await Promise.all([
    fetchJson<{ public_repos?: number; followers?: number }>(`${GITEE_API}/users/${encoded}`, signal),
    fetchJson<GiteeRepo[]>(`${GITEE_API}/users/${encoded}/repos?per_page=100&page=1`, signal),
  ])
  const summary = summarizeGiteeRepos(repos)
  return {
    repos: user.public_repos ?? repos.length,
    stars: summary.stars,
    watchers: summary.watchers,
    followers: user.followers ?? 0,
  }
}

const fetchJsDelivrStats = async (names: string[], signal?: AbortSignal): Promise<JsDelivrStats> => {
  const results = await mapWithConcurrency(
    names,
    CONCURRENCY,
    (name) => fetchJson<JsDelivrHits>(`${JSDELIVR_API}/${encodeURIComponent(name)}?period=all`, signal),
    true,
  )
  return summarizeJsDelivr(results, getYesterdayISO())
}

export type FetchOptions = {
  githubUsername: string
  npmUsername: string
  giteeUsername: string
}

/** 四个平台并行抓取；单个平台失败时其余平台照常返回 */
export const fetchAllPlatformStats = async (
  { githubUsername, npmUsername, giteeUsername }: FetchOptions,
  signal?: AbortSignal,
): Promise<Partial<PlatformData>> => {
  const [github, search, gitee] = await Promise.all([
    fetchGitHubStats(githubUsername, signal).catch(() => null),
    fetchNpmSearch(npmUsername, signal).catch(() => null),
    fetchGiteeStats(giteeUsername, signal).catch(() => null),
  ])
  const [npm, jsdelivr] = await Promise.all([
    search ? fetchNpmStats(search, signal).catch(() => null) : Promise.resolve(null),
    search ? fetchJsDelivrStats(search.names, signal).catch(() => null) : Promise.resolve(null),
  ])
  const data: Partial<PlatformData> = {}
  if (github) data.github = github
  if (npm) data.npm = npm
  if (gitee) data.gitee = gitee
  if (jsdelivr) data.jsdelivr = jsdelivr
  return data
}
