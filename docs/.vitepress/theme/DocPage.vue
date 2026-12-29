<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Content, getScrollOffset, useData, withBase } from 'vitepress'
import { ArrowLeft, ArrowRight, Pencil } from '@lucide/vue'
import { repository, useNavigation } from './navigation'
import { currentHeading, revealHeading } from './outline'

const { page } = useData()
const { path, pages, zh } = useNavigation()
const active = ref('')
const outline = ref<HTMLElement>()
const position = computed(() => pages.value.findIndex((item) => item.link === path.value))
const previous = computed(() => pages.value[position.value - 1])
const next = computed(() => (position.value >= 0 ? pages.value[position.value + 1] : undefined))
const headings = computed(() => page.value.headers.flatMap((item) => [item, ...item.children]))
const modified = computed(() =>
  page.value.lastUpdated ? new Date(page.value.lastUpdated).toISOString().slice(0, 10) : '',
)
let elements: HTMLElement[] = []
function scroll() {
  if (!outline.value?.clientHeight) return
  const end = document.documentElement.scrollHeight - window.innerHeight
  active.value = currentHeading(
    elements,
    getScrollOffset(),
    end > 0 && window.scrollY >= end - 1,
    location.hash,
  )
}
function reveal() {
  if (outline.value) revealHeading(outline.value)
}
function resize() {
  scroll()
  reveal()
}
function update() {
  elements = Array.from(document.querySelectorAll<HTMLElement>('.doc-body :is(h2,h3)[id]'))
  if (outline.value) outline.value.scrollTop = 0
  scroll()
}
onMounted(() => {
  update()
  window.addEventListener('scroll', scroll, { passive: true })
  window.addEventListener('hashchange', scroll)
  window.addEventListener('resize', resize)
})
watch(path, update, { flush: 'post' })
watch(active, reveal, { flush: 'post' })
onBeforeUnmount(() => {
  window.removeEventListener('scroll', scroll)
  window.removeEventListener('hashchange', scroll)
  window.removeEventListener('resize', resize)
})
</script>

<template>
  <div class="VPDoc reading">
    <article class="doc-body">
      <Content class="vp-doc" />
      <footer class="VPDocFooter">
        <div class="doc-meta">
          <a
            class="edit-link"
            :href="repository + '/edit/main/' + page.filePath"
            target="_blank"
            rel="noreferrer"
          >
            <Pencil :size="14" />{{ zh ? '在 GitHub 上编辑' : 'Edit on GitHub' }}
          </a>
          <span v-if="modified">{{ zh ? '最后更新' : 'Last updated' }} {{ modified }}</span>
        </div>
        <nav class="pager" :aria-label="zh ? '相邻文档' : 'Adjacent pages'">
          <a v-if="previous?.link" :href="withBase(previous.link)"
            ><ArrowLeft :size="17" />{{ previous.text }}</a
          >
          <a v-if="next?.link" class="pager-next" :href="withBase(next.link)"
            >{{ next.text }}<ArrowRight :size="17"
          /></a>
        </nav>
      </footer>
    </article>
    <aside v-if="headings.length" ref="outline" class="aside">
      <nav :aria-label="zh ? '本页目录' : 'On this page'">
        <div class="outline-title">{{ zh ? '本页目录' : 'On this page' }}</div>
        <a
          v-for="heading in headings"
          :key="heading.slug"
          :href="heading.link"
          class="outline-link"
          :class="{ sub: heading.level === 3 }"
          :aria-current="active === heading.slug ? 'location' : undefined"
          >{{ heading.title }}</a
        >
      </nav>
    </aside>
  </div>
</template>
