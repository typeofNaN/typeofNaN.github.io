/**
 * 站点域名守卫：当有人把自定义域名指向 / 镜像本站时，
 * 在访问者浏览器里清空盗版内容、显示警示横幅，并跳回官方域名。
 *
 * 站点是 `output: 'export'` 静态导出，没有服务端，只能在浏览器端拦截。
 * root layout 会把本模块生成的内联脚本直接写进 <head>，浏览器解析阶段即同步执行，
 * 不依赖任何 Next.js 客户端 chunk（静态镜像站点尤其需要这一点）。
 */

/** 官方允许的域名。比较时统一转小写，避免大小写差异造成误判。 */
export const ALLOWED_HOSTNAMES = [
  'typeofnan.github.io',
  'typeofnan.cn',
  'www.typeofnan.cn',
  'typeofnan.pages.dev',
] as const

/** 本地 / 开发主机名，直接放行（生产构建在本地预览时也不会被拦截）。 */
export const LOCAL_HOSTNAMES = ['', 'localhost', '127.0.0.1', '::1'] as const

/** 非法域名统一跳转到这里。 */
export const CANONICAL_ORIGIN = 'https://typeofnan.cn'

/** 警示横幅停留时长（毫秒），之后自动跳回官方域名。 */
export const WARNING_DELAY_MS = 8000

/**
 * 生成域名守卫的内联脚本字符串（自包含，不引用任何外部变量）。
 *
 * 行为：
 * 1. 取 location.hostname（不含端口），trim + 转小写 + 去掉结尾的 `.`（DNS 绝对写法）。
 * 2. 命中本地主机名或允许域名 → 直接放行，不碰页面。
 * 3. 非法域名 → 立即隐藏文档防止盗版内容闪现；DOM 就绪后清空正文、渲染全屏警示牌，
 *    倒计时结束后 location.replace 到官方域名（保留 pathname / query / hash）。
 * 4. 全流程 try/catch：任何异常都退回「静默跳回官方域名」，绝不让页面白屏。
 */
export function buildDomainGuardScript(): string {
  const allowed = JSON.stringify(ALLOWED_HOSTNAMES)
  const local = JSON.stringify(LOCAL_HOSTNAMES)
  const canonical = JSON.stringify(CANONICAL_ORIGIN)
  const delay = WARNING_DELAY_MS
  const seconds = Math.ceil(delay / 1000)

  return `;(function () {
  var allowed = ${allowed};
  var local = ${local};
  var canonical = ${canonical};
  var delay = ${delay};
  var seconds = ${seconds};
  function redirect(loc) {
    window.location.replace(canonical + (loc.pathname || '/') + (loc.search || '') + (loc.hash || ''));
  }
  function renderWarning(loc) {
    try {
      var url = canonical + (loc.pathname || '/') + (loc.search || '') + (loc.hash || '');
      var root = document.documentElement;
      root.style.visibility = 'visible';
      var banner = ''
        + '<div style="position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;'
        + 'background:#0b0b0f;color:#fff;font-family:system-ui,-apple-system,Segoe UI,sans-serif;padding:24px;text-align:center">'
        + '<div style="max-width:640px">'
        + '<div style="font-size:44px;line-height:1;margin-bottom:20px">⚠️</div>'
        + '<h1 style="font-size:26px;margin:0 0 18px">非官方站点</h1>'
        + '<p style="font-size:15px;line-height:1.8;color:#c8c8d0;margin:0 0 10px">'
        + '检测到您正在访问未经授权镜像本站的域名，本站内容并非在此地址发布。'
        + '</p>'
        + '<p style="font-size:15px;line-height:1.8;color:#c8c8d0;margin:0 0 26px">'
        + '唯一官方地址：<a style="color:#7aa2ff" href="' + canonical + '">typeofnan.github.io</a>'
        + '</p>'
        + '<a id="domain-guard-go" style="display:inline-block;padding:11px 22px;border-radius:8px;'
        + 'background:#7aa2ff;color:#0b0b0f;font-weight:700;text-decoration:none" href="' + url + '">立即前往官方站点</a>'
        + '<p id="domain-guard-tip" style="font-size:13px;color:#888;margin-top:22px">' + seconds + ' 秒后自动跳转…</p>'
        + '</div></div>';
      document.body.innerHTML = banner;
      var left = seconds;
      var tip = document.getElementById('domain-guard-tip');
      var timer = setInterval(function () {
        left -= 1;
        if (tip) tip.textContent = left + ' 秒后自动跳转…';
        if (left <= 0) { clearInterval(timer); window.location.replace(url); }
      }, 1000);
    } catch (_) {
      redirect(loc);
    }
  }
  try {
    var loc = window.location;
    var host = String(loc.hostname || '').trim().toLowerCase();
    if (host.charAt(host.length - 1) === '.') host = host.slice(0, -1);
    if (local.indexOf(host) !== -1 || allowed.indexOf(host) !== -1) return;
    document.documentElement.style.visibility = 'hidden';
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { renderWarning(loc); });
    } else {
      renderWarning(loc);
    }
  } catch (_) {
    try { window.location.replace(canonical); } catch (_) {}
  }
})();`
}
