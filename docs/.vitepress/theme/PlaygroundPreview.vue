<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { useData } from 'vitepress'
import { Monitor, Smartphone, Tablet } from '@lucide/vue'
import { fontSizes, previewSource, validClass } from './preview'
import { useNavigation } from './navigation'

const props = defineProps<{ css: string }>()
const width = defineModel<number>('width', { required: true })
const rootSize = defineModel<number>('rootSize', { required: true })
const selectedClass = defineModel<string>('previewClass', { required: true })
const sliderId = useId()
const { zh } = useNavigation()
const { isDark } = useData()
const viewport = ref<HTMLElement>()
const available = ref(0)
const scale = computed(() => Math.min(1, (available.value || width.value) / width.value))
const valid = computed(() => validClass(selectedClass.value))
const html = computed(() =>
  previewSource(props.css, selectedClass.value, zh.value, isDark.value, rootSize.value),
)
const devices = [
  { icon: Smartphone, value: 375 },
  { icon: Tablet, value: 768 },
  { icon: Monitor, value: 1440 },
]
let resize: ResizeObserver | undefined
onMounted(() => {
  resize = new ResizeObserver(([entry]) => {
    if (entry) available.value = entry.contentRect.width
  })
  resize.observe(viewport.value!)
})
onBeforeUnmount(() => resize?.disconnect())
</script>

<template>
  <div class="preview">
    <div class="viewport-bar">
      <button
        v-for="device in devices"
        :key="device.value"
        class="icon-button"
        type="button"
        :aria-label="device.value + ' px'"
        :title="device.value + ' px'"
        :aria-pressed="width === device.value"
        @click="width = device.value"
      >
        <component :is="device.icon" :size="17" />
      </button>
      <input
        :id="sliderId"
        v-model.number="width"
        type="range"
        min="240"
        max="1920"
        step="1"
        :aria-label="zh ? '视口宽度' : 'Viewport width'"
        :aria-valuetext="width + ' px'"
      />
      <output :for="sliderId">{{ width }} px</output>
    </div>
    <div ref="viewport" class="viewport-stage">
      <iframe
        v-if="valid"
        :title="zh ? '编译样式预览' : 'Compiled CSS preview'"
        sandbox=""
        referrerpolicy="no-referrer"
        :srcdoc="html"
        :style="{
          width: width + 'px',
          height: 100 / scale + '%',
          transform: 'scale(' + scale + ')',
        }"
      />
      <span v-else role="status">{{
        zh ? '请输入单个类名，不含点号。' : 'Enter a single class name without the dot.'
      }}</span>
    </div>
    <div class="viewport-caption">
      <label
        >{{ zh ? '示例元素' : 'Sample element' }} <span>.</span
        ><input v-model="selectedClass" maxlength="64" spellcheck="false" :aria-invalid="!valid"
      /></label>
      <span>{{ Math.round(scale * 100) }}%</span>
      <label
        >1rem =
        <select
          v-model.number="rootSize"
          :aria-label="zh ? '预览根字号' : 'Preview root font size'"
        >
          <option v-for="size in fontSizes" :key="size" :value="size">{{ size }}px</option>
        </select>
      </label>
    </div>
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-block-size: 250px;
  padding-inline: 17px;
}
.viewport-bar,
.viewport-caption {
  display: flex;
  align-items: center;
  gap: 4px;
  padding-block: 6px 10px;
}
.viewport-bar .icon-button {
  min-block-size: 31px;
  inline-size: 31px;
  border-radius: 8px;
}
.viewport-bar .icon-button[aria-pressed='true'] {
  background: var(--surface-active);
}
.viewport-bar input {
  flex: 1;
  min-width: 44px;
  margin-inline: 10px;
  cursor: pointer;
  accent-color: var(--vp-c-text-1);
}
.viewport-bar output {
  min-width: 56px;
  font-size: 13px;
  text-align: end;
  font-variant-numeric: tabular-nums;
}
.viewport-stage {
  display: flex;
  flex: 1;
  min-block-size: 165px;
  overflow: hidden;
  align-items: flex-start;
  justify-content: center;
  border-radius: 12px;
  background-image: radial-gradient(var(--scroll-thumb) 0.8px, transparent 0.8px);
  background-size: 12px 12px;
}
.viewport-stage iframe {
  max-width: none;
  flex: none;
  transform-origin: top center;
  border: 0;
  border-radius: 12px;
}
.viewport-caption {
  gap: 10px;
  justify-content: space-between;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--vp-c-text-2);
  padding-block: 10px;
}
.viewport-caption label {
  display: inline-flex;
  align-items: center;
}
.viewport-caption select {
  appearance: auto;
  margin-inline-start: 4px;
  cursor: pointer;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
}
.viewport-caption label span {
  margin-inline-start: 8px;
}
.viewport-caption input {
  width: 10ch;
  color: var(--vp-c-text-1);
  border-block-end: 1px solid var(--scroll-thumb);
  font-family: var(--vp-font-family-mono);
}
</style>
