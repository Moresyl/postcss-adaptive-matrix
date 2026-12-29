<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Content, useData, withBase } from 'vitepress'
import { VPNavBarSearch } from 'vitepress/theme-without-fonts'
import {
  ArrowUpRight,
  ChevronDown,
  Ellipsis,
  Languages,
  Menu,
  Moon,
  Package,
  Search,
  Sun,
} from '@lucide/vue'
import { version } from '../../../package.json'
import BrandMark from './BrandMark.vue'
import CopyPage from './CopyPage.vue'
import DocPage from './DocPage.vue'
import GitHubIcon from './GitHubIcon.vue'
import HomeStart from './HomeStart.vue'
import MenuPanel from './MenuPanel.vue'
import { useNavigation, npm, repository } from './navigation'
import { installSearchFocusRestore } from './search-focus'

const { isDark, page } = useData()
const { zh, home, playground, path, link, alternate, groups, prefix } = useNavigation()
const isMac = ref(false)
const configPath = '/docs/configuration'
let disposeSearch: (() => void) | undefined
function search() {
  document.querySelector<HTMLButtonElement>('#local-search button')?.click()
}
onMounted(() => {
  isMac.value = /Mac|iPhone|iPad/.test(navigator.platform)
  disposeSearch = installSearchFocusRestore(document)
})
onBeforeUnmount(() => disposeSearch?.())
</script>

<template>
  <div class="matrix-app" :class="{ 'is-workspace': playground }">
    <a class="VPSkipLink matrix-skip" href="#main">{{ zh ? '跳到正文' : 'Skip to content' }}</a>
    <div class="search-host"><VPNavBarSearch /></div>
    <header class="app-bar">
      <div class="site-width header-row">
        <a
          class="site-brand"
          :href="link('/')"
          :aria-current="home ? 'page' : undefined"
          translate="no"
        >
          <BrandMark /> Adaptive Matrix
        </a>
        <nav class="site-links" :aria-label="zh ? '主导航' : 'Main navigation'">
          <MenuPanel
            class="docs-menu"
            :class="{ 'in-docs': !home && !playground && path !== prefix + configPath }"
            :label="zh ? '文档目录' : 'Documentation menu'"
            align="start"
          >
            <template #trigger>
              <span class="desktop-only"
                >{{ zh ? '文档' : 'Docs' }} <ChevronDown :size="14"
              /></span>
              <Menu class="mobile-only" :size="21" />
            </template>
            <div class="docs-index">
              <section v-for="group in groups" :key="group.text">
                <h2>{{ group.text }}</h2>
                <template v-for="item in group.items" :key="item.link">
                  <a
                    v-if="item.link"
                    :href="withBase(item.link)"
                    :aria-current="path === item.link ? 'page' : undefined"
                    >{{ item.text }}</a
                  >
                </template>
              </section>
            </div>
          </MenuPanel>
          <a
            class="desktop-only"
            :href="link('/docs/playground')"
            :aria-current="playground ? 'page' : undefined"
            >{{ zh ? '试验场' : 'Playground' }}</a
          >
          <a
            class="desktop-only"
            :href="link(configPath)"
            :aria-current="path === prefix + configPath ? 'page' : undefined"
            >{{ zh ? '配置参考' : 'Configuration' }}</a
          >
        </nav>
        <div class="app-tools">
          <button
            id="matrix-search"
            class="desktop-only search-action"
            type="button"
            :aria-label="zh ? '搜索文档' : 'Search docs'"
            @click="search"
          >
            <Search :size="16" /><span>{{ zh ? '搜索文档' : 'Search docs' }}</span
            ><kbd>{{ isMac ? '⌘ K' : 'Ctrl K' }}</kbd>
          </button>
          <button
            id="mobile-search"
            type="button"
            class="icon-button mobile-only"
            :aria-label="zh ? '搜索文档' : 'Search docs'"
            @click="search"
          >
            <Search :size="19" />
          </button>
          <a
            class="locale-link"
            :href="alternate"
            :hreflang="zh ? 'en' : 'zh-CN'"
            :title="zh ? 'English' : '简体中文'"
            :aria-label="zh ? 'English' : '简体中文'"
            translate="no"
          >
            <Languages :size="18" /><span>{{ zh ? 'English' : '简体中文' }}</span>
          </a>
          <button
            type="button"
            class="icon-button desktop-only"
            :aria-label="isDark ? (zh ? '浅色模式' : 'Light mode') : zh ? '深色模式' : 'Dark mode'"
            :title="isDark ? (zh ? '浅色模式' : 'Light mode') : zh ? '深色模式' : 'Dark mode'"
            @click="isDark = !isDark"
          >
            <Sun v-if="isDark" :size="19" /><Moon v-else :size="19" />
          </button>
          <a
            class="icon-button desktop-only repo-link"
            :href="repository"
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub"
            title="GitHub"
            ><GitHubIcon
          /></a>
          <MenuPanel :label="zh ? '更多操作' : 'More options'" class="more-menu">
            <template #trigger><Ellipsis :size="21" /></template>
            <button type="button" class="mobile-only" @click="isDark = !isDark">
              <Sun v-if="isDark" :size="17" /><Moon v-else :size="17" />
              {{ isDark ? (zh ? '浅色模式' : 'Light mode') : zh ? '深色模式' : 'Dark mode' }}
            </button>
            <a class="mobile-only" :href="repository" target="_blank" rel="noreferrer">
              <GitHubIcon />GitHub<ArrowUpRight class="end" :size="15" />
            </a>
            <a :href="npm" target="_blank" rel="noreferrer" translate="no">
              <Package :size="17" />npm · v{{ version }}<ArrowUpRight class="end" :size="15" />
            </a>
            <template v-if="!home && !page.isNotFound">
              <hr />
              <CopyPage />
            </template>
          </MenuPanel>
        </div>
      </div>
    </header>
    <main id="main" class="app-main" tabindex="-1">
      <div v-if="page.isNotFound" class="missing-page">
        <h1>{{ zh ? '未找到页面' : 'Page not found' }}</h1>
        <a :href="link('/')">{{ zh ? '回到首页' : 'Back to home' }} →</a>
      </div>
      <HomeStart v-else-if="home" />
      <div v-else-if="playground" class="workspace-page site-width">
        <div class="workspace-loading" role="status">
          <span>{{ zh ? '正在加载 CSS 编辑器…' : 'Loading the CSS editor…' }}</span>
        </div>
        <Content class="workspace-content" />
      </div>
      <DocPage v-else />
    </main>
  </div>
</template>
