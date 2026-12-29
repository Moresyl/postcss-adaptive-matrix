<script setup lang="ts">
import GitHubIcon from './GitHubIcon.vue'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Content, useData } from 'vitepress'
import { VPNavBarSearch } from 'vitepress/theme-without-fonts'
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Ellipsis,
  House,
  Languages,
  Menu,
  Moon,
  Package,
  Search,
  SquarePen,
  Sun,
} from '@lucide/vue'
import AppSidebar from './AppSidebar.vue'
import CopyPage from './CopyPage.vue'
import DocPage from './DocPage.vue'
import HomeStart from './HomeStart.vue'
import MenuPanel from './MenuPanel.vue'
import { useNavigation, npm, repository } from './navigation'
import { installSearchFocusRestore } from './search-focus'

const { isDark, page } = useData()
const { zh, home, playground, path, link, alternate } = useNavigation()
const collapsed = ref(false)
const drawer = ref<HTMLDialogElement>()
const sidebarKey = 'matrix:sidebar'
let disposeSearch: (() => void) | undefined
let mobile: MediaQueryList
function closeDrawer() {
  drawer.value?.close()
}
function search() {
  closeDrawer()
  document.querySelector<HTMLButtonElement>('#local-search button')?.click()
}
function toggle() {
  collapsed.value = !collapsed.value
  try {
    localStorage.setItem(sidebarKey, collapsed.value ? 'rail' : 'open')
  } catch {
    // Storage can be disabled. The sidebar still works for this visit.
  }
}
function keydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') closeDrawer()
}
onMounted(() => {
  try {
    collapsed.value = localStorage.getItem(sidebarKey) === 'rail'
  } catch {
    // Use the expanded sidebar by default.
  }
  disposeSearch = installSearchFocusRestore(document)
  mobile = matchMedia('(max-width: 800px)')
  mobile.addEventListener('change', closeDrawer)
  window.addEventListener('keydown', keydown, true)
})
watch(path, closeDrawer)
onBeforeUnmount(() => {
  disposeSearch?.()
  mobile?.removeEventListener('change', closeDrawer)
  window.removeEventListener('keydown', keydown, true)
})
</script>

<template>
  <div class="matrix-app" :class="{ 'rail-mode': collapsed, 'is-workspace': playground }">
    <a class="VPSkipLink matrix-skip" href="#main">{{ zh ? '跳到正文' : 'Skip to content' }}</a>
    <div class="search-host"><VPNavBarSearch /></div>
    <aside class="desktop-nav">
      <AppSidebar :collapsed="collapsed" @toggle="toggle" @search="search" />
    </aside>
    <dialog
      ref="drawer"
      class="navigation-drawer"
      :aria-label="zh ? '导航' : 'Navigation'"
      @click.self="closeDrawer"
    >
      <AppSidebar mobile @toggle="closeDrawer" @navigate="closeDrawer" @search="search" />
    </dialog>
    <div class="app-main">
      <header class="app-bar">
        <button
          class="icon-button mobile-only"
          type="button"
          :aria-label="zh ? '打开导航' : 'Open navigation'"
          @click="drawer?.showModal()"
        >
          <Menu :size="21" />
        </button>
        <MenuPanel class="product-menu" label="Adaptive Matrix" align="start">
          <template #trigger>Adaptive Matrix <ChevronDown :size="16" /></template>
          <a :href="link('/')"><House :size="17" />{{ zh ? '首页' : 'Home' }}</a>
          <a :href="link('/docs/playground')"
            ><SquarePen :size="17" />{{ zh ? '试验场' : 'Playground' }}</a
          >
          <a :href="link('/docs/getting-started')"
            ><BookOpen :size="17" />{{ zh ? '快速上手' : 'Getting started' }}</a
          >
          <hr />
          <a :href="repository" target="_blank" rel="noreferrer"
            ><GitHubIcon />GitHub<ArrowUpRight class="end" :size="15"
          /></a>
          <a :href="npm" target="_blank" rel="noreferrer"
            ><Package :size="17" />npm<ArrowUpRight class="end" :size="15"
          /></a>
        </MenuPanel>
        <div class="app-tools">
          <span v-if="playground" id="workspace-tools"></span>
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
            class="icon-button desktop-only"
            :href="alternate"
            :hreflang="zh ? 'en' : 'zh-CN'"
            :title="zh ? 'English' : '简体中文'"
            :aria-label="zh ? 'English' : '简体中文'"
            ><Languages :size="20"
          /></a>
          <button
            class="icon-button desktop-only"
            type="button"
            :aria-label="isDark ? (zh ? '浅色模式' : 'Light mode') : zh ? '深色模式' : 'Dark mode'"
            :title="isDark ? (zh ? '浅色模式' : 'Light mode') : zh ? '深色模式' : 'Dark mode'"
            @click="isDark = !isDark"
          >
            <Sun v-if="isDark" :size="20" /><Moon v-else :size="19" />
          </button>
          <MenuPanel :label="zh ? '更多操作' : 'More options'" class="more-menu">
            <template #trigger><Ellipsis :size="22" /></template>
            <a :href="alternate" :hreflang="zh ? 'en' : 'zh-CN'"
              ><Languages :size="17" />{{ zh ? 'English' : '简体中文' }}</a
            >
            <button type="button" @click="isDark = !isDark">
              <Sun v-if="isDark" :size="17" /><Moon v-else :size="17" />
              {{ isDark ? (zh ? '浅色模式' : 'Light mode') : zh ? '深色模式' : 'Dark mode' }}
            </button>
            <template v-if="!home && !page.isNotFound">
              <hr />
              <CopyPage />
            </template>
          </MenuPanel>
        </div>
      </header>
      <main id="main" tabindex="-1">
        <div v-if="page.isNotFound" class="missing-page">
          <h1>{{ zh ? '未找到页面' : 'Page not found' }}</h1>
          <a :href="link('/')">{{ zh ? '回到首页' : 'Back to home' }} →</a>
        </div>
        <HomeStart v-else-if="home" />
        <Content v-else-if="playground" class="workspace-page" />
        <DocPage v-else />
      </main>
    </div>
  </div>
</template>
