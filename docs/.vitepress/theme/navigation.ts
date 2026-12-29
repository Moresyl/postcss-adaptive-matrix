import { computed } from 'vue'
import { useData, withBase, type DefaultTheme } from 'vitepress'

export const repository = 'https://github.com/Moresyl/postcss-adaptive-matrix'
export const npm = 'https://www.npmjs.com/package/postcss-adaptive-matrix'

export function useNavigation() {
  const { theme, lang, page, frontmatter } = useData<DefaultTheme.Config>()
  const zh = computed(() => lang.value.startsWith('zh'))
  const prefix = computed(() => (zh.value ? '/zh' : ''))
  const path = computed(
    () => '/' + page.value.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, ''),
  )
  const home = computed(() => frontmatter.value.layout === 'home')
  const playground = computed(() => path.value === prefix.value + '/docs/playground')
  const alternate = computed(() => {
    if (page.value.isNotFound) return withBase(zh.value ? '/' : '/zh/')
    return withBase(zh.value ? path.value.slice(3) : '/zh' + path.value)
  })
  const groups = computed(() => (Array.isArray(theme.value.sidebar) ? theme.value.sidebar : []))
  const pages = computed(() => groups.value.flatMap((group) => group.items ?? []))
  function link(path: string) {
    return withBase(prefix.value + path)
  }

  return { zh, prefix, path, alternate, groups, pages, home, playground, link }
}
