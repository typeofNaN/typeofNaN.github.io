# typeofNaN · 个人主页

> 喜欢就是信仰，热爱会是力量

typeofNaN 的个人网站，记录代码、项目、足迹与生活。基于 Next.js App Router 构建，产出**纯静态站点**，托管在 GitHub Pages，可安装为 PWA。

**在线访问**：[typeofnan.cn](https://typeofnan.cn)（主域名） · [typeofnan.github.io](https://typeofnan.github.io) · [typeofnan.pages.dev](https://typeofnan.pages.dev)

[![Deploy to GitHub Pages](https://github.com/typeofNaN/typeofNaN.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/typeofNaN/typeofNaN.github.io/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)
[![pnpm](https://img.shields.io/badge/pnpm-9.14.2-f69220.svg)](https://pnpm.io/)

---

## 页面与特性

| 路由 | 内容 |
| --- | --- |
| `/` | 首页：打字机自我介绍、Three.js 3D 场景、技能栈、人生轨迹、GitHub 贡献热力图与开源数据 |
| `/project` | 项目展示：分组、标签、技术栈、截图预览（灯箱） |
| `/album` | 相册：翻页书式相册、媒体预览、轮播 |
| `/map` | 足迹地图：MapLibre GL 打点、时间轴、图集、主题适配 |
| `/guestbook` | 留言板：Giscus（GitHub Discussions）评论 |

其他能力：

- **主题**：亮色 / 暗色 / 跟随系统，`next-themes` + 首帧内联脚本避免闪烁
- **动效**：开场引导动画、滚动入场、点击爱心、`TypeIt` 打字机，兼容 `prefers-reduced-motion`
- **PWA**：`manifest.webmanifest` + 原生 Service Worker，导航 network-first、同源静态资源 stale-while-revalidate、跨域请求不缓存；发现新版本时提示用户确认后刷新
- **域名守卫**：生产环境在 `<head>` 注入自包含内联脚本，非白名单域名（镜像站）显示警示并跳回官方域名
- **响应式**：Tailwind CSS v4，移动端到桌面端自适应

## 技术栈

| 层面 | 选型 |
| --- | --- |
| 框架 | Next.js 15.5（App Router，`output: 'export'`）、React 19 |
| 开发链路 | [Vinext](https://vinext.dev/) + Vite 8（`vite.config.ts`） |
| 语言 / 规范 | TypeScript 5、ESLint 9（`next/core-web-vitals`）、Prettier 3 |
| 样式 | Tailwind CSS v4、PostCSS、CSS 变量主题 |
| UI / 交互 | HeroUI v3、lucide-react + react-simple-icons（本地图标映射）、Embla Carousel、page-flip、yet-another-react-lightbox |
| 图形 / 地图 | Three.js、MapLibre GL |
| 数据 | Axios 请求封装（`src/service`）、GitHub 公开数据、Giscus |
| 包管理 | pnpm 9.14.2（含 `pnpm.overrides` 锁定传递依赖版本） |

## 环境要求

- **Node.js ≥ 22**：测试脚本使用 `node --experimental-strip-types --test`，CI 固定为 Node 22
- **pnpm 9.14.2**：由 `package.json` 的 `packageManager` 指定，可通过 `corepack enable` 启用

## 快速开始

```bash
pnpm install
pnpm dev
```

打开 [http://localhost:4000](http://localhost:4000)。默认走 Vinext + Vite，HMR 更快。

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` / `pnpm dev:vinext` | Vinext + Vite 开发服务器（端口 4000），**日常推荐** |
| `pnpm dev:next` | 原 Next.js + Turbopack 开发服务器（端口 4000），用于对比排查 |
| `pnpm build` | **生产构建**：Next.js 静态导出 → `out/`，并注入 SW 版本号 |
| `pnpm build:vinext` | 验证 Vinext 生产构建 → `dist/client/`，同样注入 SW 版本号 |
| `pnpm test` | 运行 `src/**/*.test.ts` 单元测试（`node --test`） |
| `pnpm lint` | ESLint 检查 |
| `pnpm format` | Prettier 格式化 `src/` |
| `pnpm start` | Next.js 服务启动脚本，**不适用于静态导出产物**（见下方「常见坑」） |
| `pnpm start:vinext` | 启动 Vinext 产物 |

### 双构建链路

| | Vinext + Vite | Next.js |
| --- | --- | --- |
| 配置 | `vite.config.ts` | `next.config.ts` |
| 开发 | `pnpm dev`（默认） | `pnpm dev:next` |
| 产物 | `dist/client/` | `out/` |
| 定位 | 本地开发提速、验证新链路 | **线上 GitHub Pages 构建** |

GitHub Actions 始终执行 `pnpm build` 并以 Pages artifact 发布 `out/`，因此 Vinext 只影响本地开发体验，**不改变线上托管路径**。

## 环境变量

项目使用 `.env`、`.env.development`、`.env.production` 三个文件，按环境加载；`next.config.ts` 另从 `package.json` 注入作者相关信息。所有 `NEXT_PUBLIC_*` 变量会被打进客户端产物，**只能放公开信息，不要放密钥**。

| 变量 | 用途 | 来源 |
| --- | --- | --- |
| `NEXT_PUBLIC_API_BASE_URL` | 项目 / 相册 / 地图点位的后端 API 地址 | `.env.*` |
| `NEXT_PUBLIC_OSS_URL` | 图片等媒体资源的 OSS 前缀 | `.env.*` |
| `NEXT_PUBLIC_APP_NAME` | 应用名（预留） | `.env` |
| `NEXT_PUBLIC_GISCUS_REPO` / `_REPO_ID` / `_CATEGORY` / `_CATEGORY_ID` | Giscus 留言板配置，覆盖 `src/constants/giscus.ts` 默认值 | 可选 |
| `NEXT_PUBLIC_AUTHOR_NAME` / `NEXT_PUBLIC_GITHUB_LINK` | 作者名与 GitHub 链接 | `next.config.ts` ← `package.json` |
| `NEXT_PUBLIC_NPM_USERNAME` / `NEXT_PUBLIC_GITEE_USERNAME` | 开源数据展示用账号 | `next.config.ts` |

> Giscus 需要仓库开启 Discussions 并安装 [giscus app](https://github.com/apps/giscus)；未配置 `categoryId` 时页面显示配置引导而不是报错。

## 目录结构

```text
src/
├── app/                 # App Router 页面、布局、全局样式
│   ├── album/           # 相册
│   ├── guestbook/       # 留言
│   ├── map/             # 足迹地图
│   ├── project/         # 项目展示
│   └── components/      # 页头、导航、页脚（站点级组件）
├── components/          # 业务组件（3D 场景、相册书、地图灯箱、PWA 注册、主题等）
├── config/              # 请求配置、地图样式
├── constants/           # 技能栈、人生轨迹、Giscus、OSS 等静态数据
├── service/             # Axios 封装与 API 模块
├── typings/             # 全局类型声明
└── utils/               # 工具函数、域名守卫、GitHub 数据、错误处理
public/                  # manifest、图标、sw.js（静态导出原样输出）
scripts/stamp-sw.mjs     # 构建后把 __BUILD_VERSION__ 替换为时间戳
.github/workflows/deploy.yml  # GitHub Pages 部署流水线
```

## 构建与部署

使用 GitHub 官方 `actions/deploy-pages` **直接从 Actions 部署**，不再需要 `gh-pages` 分支。

1. 推送到 `main`（或在 Actions 页手动触发 `workflow_dispatch`）启动 [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)。
2. `build` job：Setup pnpm（读 `packageManager`）→ Node 22 → `actions/configure-pages@v5` → `pnpm install --frozen-lockfile` → `pnpm build` → `touch out/.nojekyll` → `actions/upload-pages-artifact@v3` 把 `out/` 上传为 Pages artifact。
3. `deploy` job：在 `github-pages` environment 下由 `actions/deploy-pages@v4` 发布产物。不再向分支推送文件，权限改为 `pages: write` + `id-token: write` 的 OIDC 令牌；`concurrency: pages` 保证同一时间只有一个部署且不被打断。

> **一次性配置（必做）**：仓库 `Settings → Pages → Build and deployment → Source` 需选 **GitHub Actions**（而非 "Deploy from a branch"），否则 `deploy-pages` 会失败。自定义域名 `typeofnan.cn` 在 `Settings → Pages → Custom domain` 配置，不依赖 `CNAME` 文件。

本地验证生产产物：

```bash
pnpm build
npx serve out        # 任意静态文件服务器即可
```

`scripts/stamp-sw.mjs` 会把产物中 `sw.js` 的 `__BUILD_VERSION__` 替换为构建时间戳（如 `20261222T195200`），使缓存名随每次构建变化；源文件 `public/sw.js` 保持不变。两条构建命令都会调用它。

### 验证清单

```bash
pnpm test       # 单元测试
pnpm lint       # 静态检查
pnpm build      # 静态导出 + SW 版本号
grep "const CACHE_VERSION" out/sw.js   # 应显示时间戳，而非 __BUILD_VERSION__
```

### 常见坑

- **`pnpm start` 不适用于本项目**：`output: 'export'` 只产出静态文件，请用静态服务器预览 `out/`，或 `pnpm start:vinext` 预览 Vinext 产物。
- **无服务端**：静态导出不支持服务端 API 路由与 SSR 动态特性；图片已设 `unoptimized: true`。
- **数据依赖外部服务**：项目 / 相册 / 地图内容来自 `NEXT_PUBLIC_API_BASE_URL` 与 `NEXT_PUBLIC_OSS_URL`，Fork 后未配置对应服务时这些页面会无数据，其余页面仍可正常运行。
- **域名白名单**：新增自定义域名需同步更新 `src/utils/domain-guard/index.ts` 的 `ALLOWED_HOSTNAMES`，否则生产构建下会被守卫跳转到 `https://typeofnan.cn`；域名守卫仅在 `NODE_ENV=production` 注入。
- **PWA 缓存**：开发环境不注册 Service Worker；本地调试若遇缓存干扰，先检查浏览器 Application → Service Workers / Cache Storage。跨域的 API、OSS 图片、地图瓦片一律不缓存。
- **依赖版本**：`pnpm.overrides` 固定了多个传递依赖，更新 `pnpm-lock.yaml` 前先跑 `pnpm build` 与 `pnpm test`。
- **Pages 来源**：改由 Actions 部署后，若 `Settings → Pages → Source` 仍是 "Deploy from a branch"，`deploy-pages` 会因拿不到部署环境而报错；旧 `gh-pages` 分支可在确认新流水线部署成功后删除（`git push origin --delete gh-pages`），删除前先确认自定义域名 DNS 与 Pages 设置无误。
- **Git 远程**：除 GitHub `origin` 外还配置了 Gitee 镜像推送地址，推送时注意目标仓库。

## 许可证与联系

[MIT](./LICENSE) © typeofNaN · [GitHub](https://github.com/typeofNaN) · [Issues](https://github.com/typeofNaN/typeofNaN.github.io/issues)
