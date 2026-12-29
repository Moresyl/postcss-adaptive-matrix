export const fontSizes = [16, 20, 24, 32]
export function validClass(name: unknown): name is string {
  return typeof name === 'string' && /^[a-z_][\w-]{0,63}$/i.test(name)
}

/** A CSS-only specimen in an opaque-origin frame. The document never interpolates user HTML. */
export function previewSource(
  css: string,
  className: string,
  zh: boolean,
  dark: boolean,
  rootSize = 16,
) {
  const name = validClass(className) ? className : 'card'
  const size = fontSizes.includes(rootSize) ? rootSize : 16
  // HTML's raw text parser treats an end tag inside a CSS string as markup.
  // Escape only that sequence so range queries and selectors stay intact.
  const safeCss = css.replace(/<\/style/gi, (match) => '\\3c ' + match.slice(1))
  return `<!doctype html>
<html lang="${zh ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<style>
  html { color-scheme: ${dark ? 'dark' : 'light'}; font-size: ${size}px; }
  body { margin: 0; padding: 20px; font-family: 'OpenAI Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Microsoft YaHei', sans-serif; color: ${dark ? '#ececec' : '#171717'}; background: ${dark ? '#1b1b1b' : '#f5f5f5'}; }
  * { box-sizing: border-box; }
  :where(main) { container-type: inline-size; }
  :where(article) { padding: 16px; border-radius: 16px; background: ${dark ? '#303030' : 'white'}; line-height: 1.5; }
  :where(strong) { display: block; font-size: 1.15em; font-weight: 600; }
  :where(p) { margin: .35em 0 0; opacity: .75; }
</style>
<style>${safeCss}</style>
</head>
<body>
  <main class="container">
    <article class="${name}">
      <strong>${zh ? '响应式卡片' : 'Responsive card'}</strong>
      <p>${zh ? '拖动视口宽度，观察文字和间距的变化。' : 'Move the viewport slider to see how type and spacing respond.'}</p>
    </article>
  </main>
</body></html>`
}
