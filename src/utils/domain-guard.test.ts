import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'

import { buildDomainGuardScript, CANONICAL_ORIGIN } from './domain-guard/index.ts'

const script = buildDomainGuardScript()

type RunResult = {
  replaced: string | null
  bodyHtml: string
  visibility: string
  domReadyCallbacks: Array<() => void>
  intervals: Array<{ fn: () => void; ms: number }>
}

/** 在隔离上下文里执行真实脚本，用最小 DOM 桩观察它的行为。 */
const runGuard = (hostname: string, readyState = 'complete'): RunResult => {
  const result: RunResult = {
    replaced: null,
    bodyHtml: '<p>盗版正文</p>',
    visibility: '',
    domReadyCallbacks: [],
    intervals: [],
  }
  const loc = {
    hostname,
    pathname: '/map',
    search: '?from=home',
    hash: '#footprints',
    replace: (url: string) => {
      result.replaced = url
    },
  }
  const doc = {
    readyState,
    documentElement: { style: { visibility: '' } as { visibility: string } },
    body: {
      get innerHTML() {
        return result.bodyHtml
      },
      set innerHTML(html: string) {
        result.bodyHtml = html
      },
    },
    getElementById: () => ({ textContent: '' }),
    addEventListener: (_type: string, cb: () => void) => {
      result.domReadyCallbacks.push(cb)
    },
  }

  vm.runInNewContext(script, {
    window: { location: loc },
    document: doc,
    setInterval: (fn: () => void, ms: number) => {
      result.intervals.push({ fn, ms })
      return result.intervals.length
    },
    clearInterval: () => {},
    String,
  })
  result.visibility = doc.documentElement.style.visibility

  return result
}

test('允许的域名完全放行：不隐藏、不清空、不跳转', () => {
  for (const host of ['typeofnan.github.io', 'typeofnan.cn', 'www.typeofnan.cn']) {
    const r = runGuard(host)
    assert.equal(r.replaced, null)
    assert.equal(r.bodyHtml, '<p>盗版正文</p>')
    assert.equal(r.visibility, '')
    assert.equal(r.intervals.length, 0)
  }
})

test('域名大小写与结尾点不影响放行', () => {
  for (const host of ['TypeofNaN.GitHub.IO', 'TYPEOFNAN.CN', 'WwW.TypeOfNan.Cn', 'typeofnan.cn.']) {
    assert.equal(runGuard(host).replaced, null)
  }
})

test('本地 / 开发主机名放行', () => {
  for (const host of ['localhost', '127.0.0.1', '::1', '']) {
    assert.equal(runGuard(host).replaced, null)
  }
})

test('非法域名：清空正文、渲染警示横幅', () => {
  const r = runGuard('marathon.sd-zeus.com')
  assert.equal(r.bodyHtml.includes('盗版正文'), false)
  assert.equal(r.bodyHtml.includes('非官方站点'), true)
  assert.equal(r.bodyHtml.includes(CANONICAL_ORIGIN), true)
  assert.equal(r.bodyHtml.includes('typeofnan.github.io'), true)
  assert.equal(r.visibility, 'visible')
})

test('非法域名：倒计时结束后跳回官方域名并保留路径/查询/hash', () => {
  const r = runGuard('someone-else.example.com')
  assert.equal(r.replaced, null)
  assert.equal(r.intervals.length, 1)
  assert.equal(r.intervals[0].ms, 1000)

  for (let i = 0; i < 10; i += 1) r.intervals[0].fn()
  assert.equal(r.replaced, 'https://typeofnan.github.io/map?from=home#footprints')
})

test('只允许精确域名，子域名同样视为非法', () => {
  for (const host of ['blog.typeofnan.cn', 'evil.typeofnan.github.io', 'WWW.EVIL-SITE.COM']) {
    assert.equal(runGuard(host).bodyHtml.includes('非官方站点'), true)
  }
})

test('DOM 尚未就绪时先隐藏文档，等 DOMContentLoaded 后再渲染横幅', () => {
  const result: RunResult = {
    replaced: null,
    bodyHtml: '<p>盗版正文</p>',
    visibility: '',
    domReadyCallbacks: [],
    intervals: [],
  }
  const loc = {
    hostname: 'marathon.sd-zeus.com',
    pathname: '/',
    search: '',
    hash: '',
    replace: (url: string) => {
      result.replaced = url
    },
  }
  const doc = {
    readyState: 'loading',
    documentElement: { style: { visibility: '' } as { visibility: string } },
    body: {
      get innerHTML() {
        return result.bodyHtml
      },
      set innerHTML(html: string) {
        result.bodyHtml = html
      },
    },
    getElementById: () => ({ textContent: '' }),
    addEventListener: (_type: string, cb: () => void) => {
      result.domReadyCallbacks.push(cb)
    },
  }
  vm.runInNewContext(script, {
    window: { location: loc },
    document: doc,
    setInterval: (fn: () => void, ms: number) => {
      result.intervals.push({ fn, ms })
      return 1
    },
    clearInterval: () => {},
    String,
  })

  assert.equal(doc.documentElement.style.visibility, 'hidden')
  assert.equal(result.bodyHtml, '<p>盗版正文</p>')
  assert.equal(result.domReadyCallbacks.length, 1)

  result.domReadyCallbacks[0]()
  assert.equal(result.bodyHtml.includes('非官方站点'), true)
  assert.equal(doc.documentElement.style.visibility, 'visible')
})
