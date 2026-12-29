<script setup lang="ts">
import { computed, ref } from 'vue'
import { MoveHorizontal, ArrowRight } from '@lucide/vue'
import { useNavigation } from './navigation'
import ModalWindow from './ModalWindow.vue'

const { zh, link } = useNavigation()
const demo = ref<InstanceType<typeof ModalWindow>>()
const width = ref(375)
const bounded = ref(true)
const size = computed(
  () => (24 * (bounded.value ? Math.min(600, Math.max(320, width.value)) : width.value)) / 375,
)
const title = computed(() => (zh.value ? '间距如何随视口变化？' : 'How does spacing scale?'))
</script>

<template>
  <button class="demo-launcher" type="button" @click="demo?.open()">
    <MoveHorizontal :size="17" />{{ title }}
  </button>
  <ModalWindow ref="demo" :title="title">
    <p>
      {{
        zh
          ? '拖动视口宽度，查看 375px 设计稿上的 24px 内边距在不同屏幕上的大小。'
          : 'Move the slider to see how 24px of padding on a 375px design scales with the viewport.'
      }}
    </p>
    <div class="canvas-workbench">
      <div class="canvas-readings">
        <span>24px</span><ArrowRight :size="20" /><strong>{{ Number(size.toFixed(2)) }}px</strong>
      </div>
      <code>padding: {{ bounded ? 'clamp(20.48px, 6.4vw, 38.4px)' : '6.4vw' }};</code>
    </div>
    <label class="canvas-label" for="canvas-viewport"
      >{{ zh ? '视口宽度' : 'Viewport width' }}
      <output for="canvas-viewport">{{ width }}px</output>
    </label>
    <input
      id="canvas-viewport"
      v-model.number="width"
      type="range"
      min="240"
      max="1440"
      step="1"
      :aria-valuetext="width + 'px'"
    />
    <label class="canvas-toggle">
      <input v-model="bounded" type="checkbox" />{{
        zh ? '将缩放范围限制在 320–600px' : 'Limit scaling to 320–600px'
      }}
    </label>
    <div class="modal-actions">
      <a class="soft-button" :href="link('/docs/architecture')">{{
        zh ? '公式原理' : 'View formulas'
      }}</a>
      <a class="solid-action" :href="link('/docs/playground')">{{
        zh ? '打开试验场' : 'Open playground'
      }}</a>
    </div>
  </ModalWindow>
</template>

<style scoped>
.demo-launcher,
.canvas-label,
.canvas-toggle,
.canvas-readings {
  display: flex;
  align-items: center;
  gap: 8px;
}
.demo-launcher {
  min-block-size: 34px;
}
.demo-launcher:hover {
  color: var(--vp-c-text-1);
}
.canvas-workbench {
  padding: 20px 14px;
  border-radius: 16px;
  text-align: center;
  background: var(--vp-c-bg-soft);
  overflow-wrap: anywhere;
  margin-block-end: 20px;
}
.canvas-readings {
  justify-content: center;
  gap: 20px;
  margin-block-end: 12px;
  font-size: 24px;
  line-height: 32px;
}
.canvas-label {
  justify-content: space-between;
}
.canvas-label,
.canvas-toggle {
  font-size: 14px;
}
.canvas-label output,
.canvas-readings {
  font-variant-numeric: tabular-nums;
}
input {
  accent-color: var(--vp-c-text-1);
  cursor: pointer;
}
#canvas-viewport {
  margin-block: 12px;
  inline-size: 100%;
}
.canvas-toggle {
  min-block-size: 32px;
  cursor: pointer;
}
</style>
