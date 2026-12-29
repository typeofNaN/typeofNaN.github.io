import assert from 'node:assert/strict'
import test from 'node:test'

import { easeOutExpo, formatCountUp } from './count-up.ts'

test('easeOutExpo starts fast, decelerates and lands exactly on 1', () => {
  assert.equal(easeOutExpo(0), 0)
  assert.equal(easeOutExpo(1), 1)
  assert.ok(easeOutExpo(0.2) > 0.2)
  assert.ok(easeOutExpo(0.5) > 0.9)
  assert.equal(easeOutExpo(-1), 0)
  assert.equal(easeOutExpo(2), 1)
})

test('formatCountUp renders thousands separators and score decimals', () => {
  assert.equal(formatCountUp(0), '0')
  assert.equal(formatCountUp(8890), '8,890')
  assert.equal(formatCountUp(13053), '13,053')
  assert.equal(formatCountUp(12.6), '13')
  assert.equal(formatCountUp(25.075, 'score'), '25.075')
  assert.equal(formatCountUp(0, 'score'), '0.000')
})
