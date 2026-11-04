import assert from 'node:assert/strict'
import test from 'node:test'

import {
  aggregateCommitsByDay,
  buildContributionWeeks,
  contributionLevel,
  contributionSummary,
  getContributionAtPoint,
  getResponsiveCanvasGrid,
  positionCanvasLabel,
} from './github-contributions.ts'

test('aggregateCommitsByDay counts public commits by UTC calendar day', () => {
  const commits = [
    { commit: { author: { date: '2026-11-03T01:00:00Z' } } },
    { commit: { author: { date: '2026-11-03T23:00:00Z' } } },
    { commit: { author: { date: '2026-11-04T01:00:00Z' } } },
  ]

  assert.deepEqual(aggregateCommitsByDay(commits), {
    '2026-11-03': 2,
    '2026-11-04': 1,
  })
})

test('buildContributionWeeks creates 53 Sunday-first weeks ending on today', () => {
  const weeks = buildContributionWeeks({}, new Date('2026-11-04T08:00:00Z'))

  assert.equal(weeks.length, 53)
  assert.equal(weeks.every((week) => week.length === 7), true)
  assert.equal(weeks.at(-1)?.[3].date, '2026-11-04')
  assert.equal(weeks.at(-1)?.[4].future, true)
})

test('contributionLevel maps counts to five GitHub-style levels', () => {
  assert.deepEqual([0, 1, 3, 6, 10].map(contributionLevel), [0, 1, 2, 3, 4])
})

test('getContributionAtPoint returns the cell under the pointer', () => {
  const weeks = buildContributionWeeks({ '2026-11-04': 7 }, new Date('2026-11-04T08:00:00Z'))
  const cell = getContributionAtPoint(weeks, 10 + 52 * 14 + 5, 20 + 3 * 14 + 5, {
    left: 10,
    top: 20,
    step: 14,
    cellSize: 10,
  })

  assert.equal(cell?.date, '2026-11-04')
  assert.equal(cell?.count, 7)
  assert.equal(getContributionAtPoint(weeks, 9, 20, { left: 10, top: 20, step: 14, cellSize: 10 }), null)
})

test('positionCanvasLabel keeps month text fully inside the canvas', () => {
  assert.equal(positionCanvasLabel(380, 390, 24, 4), 362)
  assert.equal(positionCanvasLabel(-3, 390, 24, 4), 4)
  assert.equal(positionCanvasLabel(120, 390, 24, 4), 120)
})

test('getResponsiveCanvasGrid caps and centers an extra-wide desktop grid', () => {
  const grid = getResponsiveCanvasGrid(1320, false)
  assert.equal(grid.step, 14)
  assert.equal(grid.left, 289)
  assert.equal(grid.cellSize, 11)
})

test('contributionSummary returns total commits and active days', () => {
  assert.deepEqual(contributionSummary([
    { date: '2026-11-01', count: 3, future: false },
    { date: '2026-11-02', count: 0, future: false },
    { date: '2026-11-03', count: 7, future: false },
    { date: '2026-11-04', count: 99, future: true },
  ]), { total: 10, activeDays: 2 })
})
