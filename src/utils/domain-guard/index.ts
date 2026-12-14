/**
 * 站点域名守卫：当有人把自定义域名 DNS 指到本站（GitHub Pages）时，
 * 在页面渲染前把访问者重定向回官方域名。
 *
 * 站点是 `output: 'export'` 静态导出，没有服务端，所以只能在浏览器端拦截。
 * 这里生成的是一段「自包含」的内联脚本（不引用任何外部变量），
 * 由 root layout 以 next/script 的 beforeInteractive 策略注入到 HTML 中。
 */

/** 官方允许的域名。比较时统一转小写，避免大小写差异造成误判。 */
export const ALLOWED_HOSTNAMES = [
  'typeofnan.github.io',
  'typeofnan.cn',
  'www.typeofnan.cn',
] as const

/** 本地 / 开发主机名，同样不做跳转（生产构建在本地预览时也不会被拦截）。 */
export const LOCAL_HOSTNAMES = ['', 'localhost', '127.0.0.1', '::1'] as const

/** 非法域名统一跳转到这里。 */
export const CANONICAL_ORIGIN = 'https://typeofnan.github.io'

/**
 * 生成域名守卫的内联脚本字符串。
 *
 * 行为：
 * 1. 取 `location.hostname`（不含端口），trim + 转小写，并去掉结尾的 `.`（DNS 绝对域名写法）。
 * 2. 命中本地主机名或允许域名 → 直接放行。
 * 3. 其余一律 `location.replace` 到官方域名，并保留 pathname / query / hash。
 * 4. 用 `try/catch` 包住，任何异常都静默放行，绝不让守卫把页面搞白。
 */
export function buildDomainGuardScript(): string {
  const allowed = JSON.stringify(ALLOWED_HOSTNAMES)
  const local = JSON.stringify(LOCAL_HOSTNAMES)
  const canonical = JSON.stringify(CANONICAL_ORIGIN)

  return `;(function () {
  var allowed = ${allowed};
  var local = ${local};
  var canonical = ${canonical};
  try {
    var loc = window.location;
    var host = String(loc.hostname || '').trim().toLowerCase();
    if (host.charAt(host.length - 1) === '.') host = host.slice(0, -1);
    if (local.indexOf(host) !== -1 || allowed.indexOf(host) !== -1) return;
    window.location.replace(canonical + loc.pathname + loc.search + loc.hash);
  } catch (_) {}
})();`
}
