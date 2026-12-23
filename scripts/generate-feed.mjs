#!/usr/bin/env node
/**
 * 构建期生成 RSS 2.0 订阅源与 sitemap.xml。
 *
 * 设计约束：
 * - 站点为 Next.js 静态导出（output: 'export'），无 API Routes，故必须在构建前生成 public/ 静态文件；
 * - 数据源是公开远程 API，异常时保留上一次的 feed.xml 快照，避免 CI 因接口抖动中断；
 * - 只发布公开内容（标题、描述、图片、站内链接），不输出经纬度等坐标数据；
 * - 支持通过 NEXT_PUBLIC_SITE_URL / NEXT_PUBLIC_API_BASE_URL / NEXT_PUBLIC_OSS_URL 覆盖默认值。
 */
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PUBLIC_DIR = path.join(ROOT, 'public')
const FEED_PATH = path.join(PUBLIC_DIR, 'feed.xml')
const SITEMAP_PATH = path.join(PUBLIC_DIR, 'sitemap.xml')

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.typeofnan.cn/api/v1/web'
).replace(/\/$/, '')
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://typeofnan.cn').replace(/\/$/, '')
const OSS_HOST = (
  process.env.NEXT_PUBLIC_OSS_URL || 'https://typeofnan.oss-cn-guangzhou.aliyuncs.com/'
).replace(/\/$/, '')
const FEED_LIMIT = 60
const TIMEOUT_MS = 12000

const escapeXml = (value) =>
  String(value ?? '')
    // 移除 XML 1.0 非法控制字符
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

/** CDATA 内容需要转义结束标记，防止描述文本提前闭合 */
const cdata = (value) =>
  `<![CDATA[${String(value ?? '').replace(/]]>/g, ']]]]><![CDATA[>')}]]>`

/** 归一化各种日期格式为 ISO，无法解析时返回 null */
const toIsoDate = (value) => {
  const raw = String(value ?? '').trim()
  if (!raw) return null
  // 相册使用「2019年5月」这类中文年月
  const cn = raw.match(/^(\d{4})年(\d{1,2})月?/)
  if (cn) return `${cn[1]}-${cn[2].padStart(2, '0')}-01`
  const date = new Date(raw.replace(' ', 'T'))
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const resolveMediaUrl = (raw) => {
  const first = String(raw || '')
    .split('|')
    .filter(Boolean)[0]
  if (!first) return ''
  return /^(https?:)?\/\//i.test(first) ? first : `${OSS_HOST}/${first}`
}

const fetchList = async (endpoint) => {
  const response = await fetch(`${API_BASE}/${endpoint}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`${endpoint}: HTTP ${response.status}`)
  const json = await response.json()
  if (json.code !== 200 || !Array.isArray(json.data)) {
    throw new Error(`${endpoint}: 响应格式异常`)
  }
  return json.data
}

const buildItems = ([points, albums, groups]) => {
  const items = []

  ;(points || []).forEach((point) => {
    if (!point.title?.trim()) return
    const cover = resolveMediaUrl(point.mediaUrl)
    const image = cover ? `<p><img src="${escapeXml(cover)}" alt="${escapeXml(point.title)}" /></p>` : ''
    items.push({
      title: point.title,
      link: `${SITE_URL}/map?point=${point.mapPointId}`,
      guid: `urn:typeofnan:map-point:${point.mapPointId}`,
      date: toIsoDate(point.occurredTime) || toIsoDate(point.createdTime),
      category: '足迹',
      description: `<p>在时光足迹中留下的一处坐标：${escapeXml(point.title)}。</p>${image}`,
    })
  })

  ;(groups || []).forEach((group) => {
    ;(group.projectList || []).forEach((project) => {
      if (!project.projectName?.trim()) return
      const summary = project.projectDescription || project.projectBackground || ''
      const cover = resolveMediaUrl(project.projectIconUrl)
      const image = cover ? `<p><img src="${escapeXml(cover)}" alt="${escapeXml(project.projectName)}" /></p>` : ''
      items.push({
        title: `${project.projectName} · 项目`,
        link: `${SITE_URL}/project?id=${project.projectId}`,
        guid: `urn:typeofnan:project:${project.projectId}`,
        date: toIsoDate(project.createdTime),
        category: '项目',
        description: `${summary ? `<p>${escapeXml(summary)}</p>` : ''}${image}`,
      })
    })
  })

  ;(albums || []).forEach((album) => {
    if (!album.photoAlbumName?.trim()) return
    const summary = album.story || album.tags || ''
    const cover = resolveMediaUrl(album.cover)
    const image = cover ? `<p><img src="${escapeXml(cover)}" alt="${escapeXml(album.photoAlbumName)}" /></p>` : ''
    items.push({
      title: `相册 · ${album.photoAlbumName}`,
      link: `${SITE_URL}/album`,
      guid: `urn:typeofnan:photo-album:${album.photoAlbumId}`,
      date: toIsoDate(album.dateTime) || toIsoDate(album.createdTime),
      category: '相册',
      description: `${summary ? `<p>${escapeXml(summary)}</p>` : ''}${image}`,
    })
  })

  return items
    .filter((item) => item.date)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, FEED_LIMIT)
}

const renderRss = (items) => {
  const now = new Date().toUTCString()
  const entries = items
    .map(
      (item) => `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(item.link)}</link>
      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>
      <pubDate>${new Date(item.date).toUTCString()}</pubDate>
      <category>${escapeXml(item.category)}</category>
      <description>${cdata(item.description)}</description>
    </item>`,
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>typeofNaN · 时光与代码</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>软件开发工程师，记录代码、项目与生活。</description>
    <language>zh-CN</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${escapeXml(SITE_URL)}/feed.xml" rel="self" type="application/rss+xml" />
    <image>
      <url>${escapeXml(SITE_URL)}/icons/icon-192.png</url>
      <title>typeofNaN</title>
      <link>${escapeXml(SITE_URL)}</link>
    </image>
${entries}
  </channel>
</rss>
`
}

const renderSitemap = (items) => {
  const routes = ['/', '/map', '/album', '/project', '/guestbook']
  const lastmod = items[0]?.date?.slice(0, 10) || new Date().toISOString().slice(0, 10)
  const urls = routes
    .map(
      (route) => `  <url>
    <loc>${escapeXml(SITE_URL)}${route}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
}

const main = async () => {
  const results = await Promise.allSettled([
    fetchList('map-point'),
    fetchList('photo-album'),
    fetchList('project-group'),
  ])

  const failed = results
    .map((result, index) => (result.status === 'rejected' ? ['map-point', 'photo-album', 'project-group'][index] : null))
    .filter(Boolean)

  if (failed.length === results.length) {
    // 全部数据源不可用时保留已有快照，不阻塞构建
    try {
      await readFile(FEED_PATH)
      console.warn(`[feed] 数据源全部不可用 (${failed.join(', ')})，保留已有 feed.xml 快照`)
    } catch {
      console.warn(`[feed] 数据源全部不可用 (${failed.join(', ')})，且无已有快照，跳过生成`)
    }
    return
  }

  if (failed.length) console.warn(`[feed] 部分数据源不可用 (${failed.join(', ')})，使用其余数据生成`)

  const items = buildItems(results.map((result) => (result.status === 'fulfilled' ? result.value : [])))
  await writeFile(FEED_PATH, renderRss(items), 'utf8')
  await writeFile(SITEMAP_PATH, renderSitemap(items), 'utf8')
  console.log(`[feed] 已生成 feed.xml (${items.length} 条) 与 sitemap.xml`)
}

main().catch((error) => {
  console.warn(`[feed] 生成失败：${error.message}，保留已有快照`)
})
