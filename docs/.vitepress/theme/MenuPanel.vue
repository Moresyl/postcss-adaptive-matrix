<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useRoute } from 'vitepress'

defineProps<{ label: string; align?: 'start' | 'end'; above?: boolean }>()
const route = useRoute()
const root = ref<HTMLElement>()
const button = ref<HTMLButtonElement>()
const opened = ref(false)

function close(restore = false) {
  if (!opened.value) return
  opened.value = false
  document.removeEventListener('pointerdown', outside, true)
  document.removeEventListener('focusin', outside)
  if (restore) button.value?.focus({ preventScroll: true })
}

function outside(event: Event) {
  if (!root.value?.contains(event.target as Node)) close()
}

function toggle() {
  if (opened.value) return close()
  opened.value = true
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside)
}

watch(
  () => route.path,
  () => close(),
)
onBeforeUnmount(() => close())
</script>

<template>
  <div ref="root" class="menu-panel" @keydown.esc.stop="close(true)">
    <button
      ref="button"
      type="button"
      class="menu-trigger"
      :aria-label="label"
      :aria-expanded="opened"
      :title="label"
      @click="toggle"
    >
      <slot name="trigger" />
    </button>
    <div
      v-show="opened"
      class="menu-sheet"
      :class="{ 'menu-start': align === 'start', 'menu-above': above }"
      @click="close(true)"
    >
      <slot />
    </div>
  </div>
</template>
