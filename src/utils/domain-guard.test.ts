import assert from 'node:assert/strict'
import test from 'node:test'
import vm from 'node:vm'

import { buildDomainGuardScript } from './domain-guard/index.ts'

const script = buildDomainGuardScript()

/** 在隔离上下文里执行真实注入的脚本，返回它尝试跳转到的地址（没跳转则为 null）。 */
const runGuard = (hostname: string): string | null => {
  let replaced: string | null = null

  vm.runInNewContext(script, {
    window: {
      location: {
        hostname,
        pathname: '/map',
        search: '?from=home',
        hash: '#footprints',
        replace: (url: string) => {
          replaced = url
        },
      },
    },
  })

  return replaced
}

test('允许的域名原样放行', () => {
  assert.equal(runGuard('typeofnan.github.io'), null)
  assert.equal(runGuard('typeofnan.cn'), null)
  assert.equal(runGuard('www.typeofnan.cn'), null)
})

test('域名大小写不敏感', () => {
  assert.equal(runGuard('TypeofNaN.GitHub.IO'), null)
  assert.equal(runGuard('TYPEOFNAN.CN'), null)
  assert.equal(runGuard('WwW.TypeOfNan.Cn'), null)
})

test('忽略 DNS 绝对写法结尾的点', () => {
  assert.equal(runGuard('typeofnan.cn.'), null)
  assert.equal(runGuard('www.typeofnan.cn.'), null)
})

test('本地 / 开发主机名不跳转', () => {
  assert.equal(runGuard('localhost'), null)
  assert.equal(runGuard('127.0.0.1'), null)
  assert.equal(runGuard('::1'), null)
  assert.equal(runGuard(''), null)
})

test('非法域名跳回官方域名并保留路径、查询参数与 hash', () => {
  const target = 'https://typeofnan.github.io/map?from=home#footprints'
  assert.equal(runGuard('someone-else.example.com'), target)
  assert.equal(runGuard('WWW.EVIL-SITE.COM'), target)
})

test('只允许精确的三个域名，子域名也视为非法', () => {
  const target = 'https://typeofnan.github.io/map?from=home#footprints'
  assert.equal(runGuard('blog.typeofnan.cn'), target)
  assert.equal(runGuard('evil.typeofnan.github.io'), target)
})
