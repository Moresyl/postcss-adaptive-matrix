<script setup lang="ts">
import GitHubIcon from './GitHubIcon.vue'
import { onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { ArrowUpRight, BookOpen, ChevronRight, PanelLeft, Search, SquarePen, X } from '@lucide/vue'
import { version } from '../../../package.json'
import BrandMark from './BrandMark.vue'
import { repository, useNavigation } from './navigation'

defineProps<{ collapsed?: boolean; mobile?: boolean }>()
const emit = defineEmits<{ toggle: []; search: []; navigate: [] }>()
const { groups, path, prefix, link, zh, playground } = useNavigation()
const closed = ref(new Set<number>())
const isMac = ref(false)
onMounted(() => {
  isMac.value = /Mac|iPhone|iPad/.test(navigator.platform)
})
function toggleGroup(index: number) {
  if (closed.value.has(index)) closed.value.delete(index)
  else closed.value.add(index)
}
function showInGroup(url?: string) {
  return url && url !== prefix.value + '/docs/playground' && url !== prefix.value + '/docs/'
}
</script>

<template>
  <div class="matrix-sidebar" :class="{ 'is-rail': collapsed }">
    <div class="sidebar-head">
      <a
        class="icon-button home-icon"
        :href="link('/')"
        :aria-label="zh ? '回到首页' : 'Home'"
        :title="zh ? '首页' : 'Home'"
        @click="emit('navigate')"
      >
        <BrandMark />
      </a>
      <button
        type="button"
        class="icon-button sidebar-toggle"
        :aria-label="
          collapsed ? (zh ? '展开侧栏' : 'Open sidebar') : zh ? '收起侧栏' : 'Close sidebar'
        "
        :title="collapsed ? (zh ? '展开侧栏' : 'Open sidebar') : zh ? '收起侧栏' : 'Close sidebar'"
        @click="emit('toggle')"
      >
        <X v-if="mobile" :size="20" /><PanelLeft v-else :size="20" />
      </button>
    </div>

    <nav class="sidebar-quick" :aria-label="zh ? '快捷入口' : 'Shortcuts'">
      <a
        class="side-row"
        :href="link('/docs/playground')"
        :aria-current="playground ? 'page' : undefined"
        :title="zh ? '试验场' : 'Playground'"
        :aria-label="zh ? '试验场' : 'Playground'"
        @click="emit('navigate')"
      >
        <SquarePen :size="19" /><span>{{ zh ? '试验场' : 'Playground' }}</span>
      </a>
      <button
        type="button"
        :id="mobile ? 'drawer-search' : 'matrix-search'"
        class="side-row"
        :title="zh ? '搜索文档' : 'Search docs'"
        :aria-label="zh ? '搜索文档' : 'Search docs'"
        @click="emit('search')"
      >
        <Search :size="19" /><span>{{ zh ? '搜索文档' : 'Search docs' }}</span
        ><kbd>{{ isMac ? '⌘ K' : 'Ctrl K' }}</kbd>
      </button>
      <a
        class="side-row"
        :href="link('/docs/')"
        :aria-current="path === prefix + '/docs/' ? 'page' : undefined"
        :title="zh ? '文档' : 'Documentation'"
        :aria-label="zh ? '文档' : 'Documentation'"
        @click="emit('navigate')"
      >
        <BookOpen :size="19" /><span>{{ zh ? '文档' : 'Documentation' }}</span>
      </a>
    </nav>

    <nav
      v-if="!collapsed"
      class="sidebar-scroll"
      :aria-label="zh ? '文档导航' : 'Documentation navigation'"
    >
      <div v-for="(group, i) in groups" :key="group.text" class="sidebar-section">
        <button
          type="button"
          :aria-expanded="!closed.has(i)"
          class="sidebar-group"
          @click="toggleGroup(i)"
        >
          {{ group.text }} <ChevronRight :size="13" />
        </button>
        <div v-show="!closed.has(i)">
          <template v-for="item in group.items" :key="item.link">
            <a
              v-if="showInGroup(item.link)"
              :href="withBase(item.link!)"
              class="side-row"
              :aria-current="path === item.link ? 'page' : undefined"
              @click="emit('navigate')"
              >{{ item.text }}</a
            >
          </template>
        </div>
      </div>
    </nav>

    <a
      class="sidebar-project side-row"
      :href="repository"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Adaptive Matrix · GitHub"
      title="GitHub"
    >
      <span class="project-avatar"><GitHubIcon /></span>
      <span class="project-name"
        >Adaptive Matrix<small>v{{ version }} · GitHub</small></span
      >
      <ArrowUpRight :size="16" />
    </a>
  </div>
</template>
