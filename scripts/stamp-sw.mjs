#!/usr/bin/env node
/**
 * 构建后注入 Service Worker 版本号。
 *
 * 读取产物目录中的 sw.js，把占位符 __BUILD_VERSION__ 替换为构建时间戳
 * （形如 20261222T195200），写回原文件。源文件 public/sw.js 保持不变。
 *
 * 用法：node scripts/stamp-sw.mjs <产物目录>
 * 产物目录由各构建命令传入：Next.js 为 out，Vinext 为 dist/client。
 */

import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const PLACEHOLDER = '__BUILD_VERSION__'
const dir = process.argv[2]

if (!dir) {
  console.error('[stamp-sw] 缺少产物目录参数')
  process.exit(1)
}

const swPath = resolve(process.cwd(), dir, 'sw.js')

const pad = (value) => String(value).padStart(2, '0')
const now = new Date()
const version = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}T${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`

let source
try {
  source = await readFile(swPath, 'utf8')
} catch (error) {
  console.error(`[stamp-sw] 读取失败：${swPath}`, error.message)
  process.exit(1)
}

if (!source.includes(PLACEHOLDER)) {
  console.error(`[stamp-sw] 未找到占位符 ${PLACEHOLDER}，请确认 ${swPath} 来自含占位符的源文件`)
  process.exit(1)
}

const stamped = source.replace(PLACEHOLDER, version)
await writeFile(swPath, stamped)
console.log(`[stamp-sw] ${swPath} -> ${version}`)
