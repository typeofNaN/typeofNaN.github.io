/**
 * @description Giscus 留言板配置
 *
 * 启用步骤（一次性）：
 * 1. 在 https://github.com/typeofNaN/typeofNaN.github.io/settings 打开 Discussions
 * 2. 在 https://github.com/apps/giscus 为仓库安装 Giscus App
 * 3. 打开 https://giscus.app/ 用仓库地址生成配置，拿到 category 与 categoryId
 * 4. 把 category / categoryId 填入环境变量或本文件（见下方 env 变量）
 *
 * 已通过 GitHub API 确认：仓库 node_id 即下方 repoId，仓库公开、可承载 Discussions。
 * 当 categoryId 为空时，页面显示配置引导而非让 Giscus 报错。
 */

type GiscusConfig = {
  repo: `${string}/${string}`
  repoId: string
  category: string
  categoryId: string
  mapping: 'pathname'
  lang: 'zh-CN'
}

const repo = process.env.NEXT_PUBLIC_GISCUS_REPO || 'typeofNaN/typeofNaN.github.io'
const repoId = process.env.NEXT_PUBLIC_GISCUS_REPO_ID || 'MDEwOlJlcG9zaXRvcnkxMjkwNTEzNzg='
const category = process.env.NEXT_PUBLIC_GISCUS_CATEGORY || 'General'
const categoryId = process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID || 'DIC_kwDOB7Eq8s4DOFus'

export const GiscusConfig: GiscusConfig = {
  repo: repo as GiscusConfig['repo'],
  repoId,
  category,
  categoryId,
  mapping: 'pathname',
  lang: 'zh-CN',
}

/** 是否已完成配置（categoryId 是关键必填项） */
export const isGiscusConfigured = Boolean(repoId && categoryId)
