import assert from 'node:assert/strict'
import test from 'node:test'

import {
  averageNpmScore,
  fetchAllPlatformStats,
  getYesterdayISO,
  recentHits,
  sumNpmDownloads,
  summarizeGiteeRepos,
  summarizeGitHubRepos,
  summarizeJsDelivr,
} from './open-source-stats.ts'

const options = { githubUsername: 'typeofNaN', npmUsername: 'typeofnan', giteeUsername: 'typeofnan' }

const mockFetch = (responses: Record<string, unknown>, statuses: Record<string, number> = {}) => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    if (statuses[url]) return new Response('error', { status: statuses[url] })
    const data = responses[url]
    if (data === undefined) return new Response(`Unexpected URL: ${url}`, { status: 404 })
    return new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }) as typeof fetch
  return () => {
    globalThis.fetch = originalFetch
  }
}

const baseResponses = (end: string): Record<string, unknown> => ({
  'https://api.github.com/users/typeofNaN/orgs?per_page=100': [{ login: 'org-a' }],
  'https://api.github.com/users/typeofNaN/repos?type=owner&per_page=100&page=1': [
    { stargazers_count: 10 },
    { stargazers_count: 5 },
  ],
  'https://registry.npmjs.org/-/v1/search?text=maintainer%3Atypeofnan&size=250': {
    total: 2,
    objects: [
      { package: { name: 'pkg-a' }, score: { final: 30 } },
      { package: { name: '@scope/pkg-b' }, score: { final: 40 } },
    ],
  },
  [`https://api.npmjs.org/downloads/point/2010-01-01:${end}/pkg-a`]: { downloads: 120 },
  [`https://api.npmjs.org/downloads/point/2010-01-01:${end}/%40scope%2Fpkg-b`]: { downloads: 380 },
  'https://gitee.com/api/v5/users/typeofnan': { public_repos: 2, followers: 3 },
  'https://gitee.com/api/v5/users/typeofnan/repos?per_page=100&page=1': [
    { stargazers_count: 1, watchers_count: 4 },
    { stargazers_count: 0, watchers_count: 9 },
  ],
  'https://data.jsdelivr.com/v1/stats/packages/npm/pkg-a?period=all': {
    hits: { total: 100, dates: { [end]: 7 } },
  },
  'https://data.jsdelivr.com/v1/stats/packages/npm/%40scope%2Fpkg-b?period=all': {
    hits: { total: 50, dates: { '2020-01-01': 50 } },
  },
})

test('getYesterdayISO returns the previous UTC day', () => {
  assert.equal(getYesterdayISO(new Date('2026-12-23T01:00:00Z')), '2026-12-22')
  assert.equal(getYesterdayISO(new Date('2026-01-01T00:00:00Z')), '2025-12-31')
})

test('summarizeGitHubRepos sums stars and respects public repo count', () => {
  assert.deepEqual(
    summarizeGitHubRepos([{ stargazers_count: 16 }, { stargazers_count: 9, fork: true }], 41),
    { stars: 25, repos: 41 },
  )
})

test('averageNpmScore rounds mean registry score to three decimals', () => {
  assert.equal(
    averageNpmScore([
      { package: { name: 'a' }, score: { final: 32.96646 } },
      { package: { name: 'b' }, score: { final: 30.29787 } },
    ]),
    31.632,
  )
  assert.equal(averageNpmScore([]), 0)
})

test('sumNpmDownloads adds per-package totals', () => {
  assert.equal(sumNpmDownloads([{ downloads: 3526 }, {}, { downloads: 806 }]), 4332)
})

test('summarizeGiteeRepos sums stars and watchers', () => {
  assert.deepEqual(summarizeGiteeRepos([{ stargazers_count: 2, watchers_count: 3 }, {}]), {
    stars: 2,
    watchers: 3,
  })
})

test('recentHits counts only the last 30 days', () => {
  const dates = { '2026-12-22': 5, '2026-12-01': 3, '2026-10-01': 100 }
  assert.equal(recentHits(dates, '2026-12-22'), 8)
  assert.equal(recentHits(undefined, '2026-12-22'), 0)
})

test('summarizeJsDelivr aggregates CDN hits, monthly hits and active packages', () => {
  assert.deepEqual(
    summarizeJsDelivr(
      [
        { hits: { total: 100, dates: { '2026-12-22': 7, '2026-01-01': 93 } } },
        { hits: { total: 0, dates: {} } },
      ],
      '2026-12-22',
    ),
    { hits: 100, monthly: 7, packages: 1 },
  )
})

test('fetchAllPlatformStats aggregates four real API sources', async () => {
  const restore = mockFetch(baseResponses(getYesterdayISO()))
  try {
    const data = await fetchAllPlatformStats(options)
    assert.deepEqual(data, {
      github: { stars: 15, repos: 2, orgs: 1 },
      npm: { packages: 2, downloads: 500, score: 35 },
      gitee: { repos: 2, stars: 1, watchers: 13, followers: 3 },
      jsdelivr: { hits: 150, monthly: 7, packages: 2 },
    })
  } finally {
    restore()
  }
})

test('fetchAllPlatformStats isolates a failing platform and falls back to GitHub Search', async () => {
  const end = getYesterdayISO()
  const responses = baseResponses(end)
  responses['https://api.github.com/search/repositories?q=user%3AtypeofNaN&per_page=100&page=1'] = {
    total_count: 3,
    items: [{ stargazers_count: 10 }, { stargazers_count: 5 }],
  }
  const statuses = {
    'https://api.github.com/users/typeofNaN/orgs?per_page=100': 403,
    'https://data.jsdelivr.com/v1/stats/packages/npm/pkg-a?period=all': 500,
    'https://data.jsdelivr.com/v1/stats/packages/npm/%40scope%2Fpkg-b?period=all': 500,
  }
  const restore = mockFetch(responses, statuses)
  try {
    const data = await fetchAllPlatformStats(options)
    assert.deepEqual(data.github, { stars: 15, repos: 3, orgs: null })
    assert.deepEqual(data.jsdelivr, { hits: 0, monthly: 0, packages: 0 })
    assert.ok(data.npm && data.gitee)
  } finally {
    restore()
  }
})

test('fetchAllPlatformStats keeps other platforms when npm search fails', async () => {
  const statuses = { 'https://registry.npmjs.org/-/v1/search?text=maintainer%3Atypeofnan&size=250': 500 }
  const restore = mockFetch(baseResponses(getYesterdayISO()), statuses)
  try {
    const data = await fetchAllPlatformStats(options)
    assert.ok(data.github && data.gitee)
    assert.equal(data.npm, undefined)
    assert.equal(data.jsdelivr, undefined)
  } finally {
    restore()
  }
})
