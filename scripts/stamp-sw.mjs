#!/usr/bin/env node
/**
 * 构建后注入 Service Worker 版本号。
 *
 * 版本号取「源码 + 配置 + 依赖锁文件」的内容哈希，而不是构建时间戳或产物哈希：
 * - 仍由构建流程自动生成，无需手动维护；
 * - 源码未变时版本号稳定，避免重复构建误报「发现新版本」；
 * - Next.js 每次构建会生成新 buildId 导致产物文件名变化，故不能对产物目录做哈希；
 * - 排除 public/ 下构建期动态生成的文件（feed.xml、sitemap.xml）；
 *   源 public/sw.js 需计入哈希，否则修改 SW 逻辑时老用户收不到更新。
 *
 * 用法：node scripts/stamp-sw.mjs <产物目录>
 * 产物目录由各构建命令传入：Next.js 为 out，Vinext 为 dist/client。
 */

import { createHash } from 'node:crypto'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

const PLACEHOLDER = '__BUILD_VERSION__'
const EXCLUDED = new Set(['feed.xml', 'sitemap.xml', '.DS_Store'])
const SOURCE_ENTRIES = [
  'src',
  'scripts',
  'public',
  'package.json',
  'pnpm-lock.yaml',
  'next.config.ts',
  'vite.config.ts',
  'postcss.config.mjs',
  'tsconfig.json',
  'eslint.config.mjs',
]

const dir = process.argv[2]
if (!dir) {
  console.error('[stamp-sw] 缺少产物目录参数')
  process.exit(1)
}

const projectRoot = process.cwd()
const root = resolve(projectRoot, dir)
const swPath = resolve(root, 'sw.js')

const collectFiles = async (fullPath) => {
  const entry = await readdir(fullPath, { withFileTypes: true })
  const files = []
  for (const item of entry) {
    if (EXCLUDED.has(item.name)) continue
    const child = resolve(fullPath, item.name)
    if (item.isDirectory()) files.push(...(await collectFiles(child)))
    else if (item.isFile()) files.push(child)
  }
  return files
}

const sha256 = (data) => createHash('sha256').update(data).digest('hex')

let source
let files
try {
  source = await readFile(swPath, 'utf8')
  const collected = await Promise.all(
    SOURCE_ENTRIES.map(async (name) => {
      const full = resolve(projectRoot, name)
      const info = await stat(full).catch(() => null)
      if (!info) return []
      return info.isDirectory() ? collectFiles(full) : [full]
    }),
  )
  files = collected.flat()
} catch (error) {
  console.error(`[stamp-sw] 读取失败：${root}`, error.message)
  process.exit(1)
}

if (!source.includes(PLACEHOLDER)) {
  console.error(`[stamp-sw] 未找到占位符 ${PLACEHOLDER}，请确认 ${swPath} 来自含占位符的源文件`)
  process.exit(1)
}

// 按相对路径排序后计入「路径 + 内容哈希」，保证跨环境结果稳定
const digest = sha256(
  (
    await Promise.all(
      files.sort().map(async (file) => {
        const name = relative(projectRoot, file).split(sep).join('/')
        return `${name}\0${sha256(await readFile(file))}\n`
      }),
    )
  ).join(''),
)
const version = `c${digest.slice(0, 12)}`

await writeFile(swPath, source.replace(PLACEHOLDER, version))
console.log(`[stamp-sw] ${swPath} -> ${version} (${files.length} 个源文件)`)
