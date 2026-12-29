<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useNavigation } from './navigation'
import { splitPosition, splitKey } from './playground-split'

defineProps<{ single?: 'source' | 'result' }>()
const { zh } = useNavigation()
const container = ref<HTMLDivElement>()
const width = ref(0)
const preferred = ref(50)
const dragging = ref(false)
const split = computed(() => splitPosition(width.value, preferred.value))
let observer: ResizeObserver | undefined
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width
  })
  observer.observe(container.value!)
})
onBeforeUnmount(() => observer?.disconnect())

function move(value: number) {
  preferred.value = splitPosition(width.value, value).value
}
function grab(event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return
  const bar = event.currentTarget as HTMLElement
  bar.setPointerCapture(event.pointerId)
  bar.focus({ preventScroll: true })
  dragging.value = true
}
function drag(event: PointerEvent) {
  if (!dragging.value || !container.value || !event.isPrimary) return
  const box = container.value.getBoundingClientRect()
  if (box.width > 0) move(((event.clientX - box.left) / box.width) * 100)
}
function keydown(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey) return
  const next = splitKey(split.value, event.key, event.shiftKey)
  if (next === undefined) return
  preferred.value = next
  event.preventDefault()
}
</script>

<template>
  <div
    ref="container"
    class="split-editors"
    :class="{ single, dragging }"
    :style="{ '--source-width': split.value + '%' }"
  >
    <div id="source-panel" v-show="single !== 'result'" class="editor-pane source-pane">
      <slot name="source" />
    </div>
    <div
      v-show="!single"
      class="split-grip"
      role="separator"
      aria-orientation="vertical"
      aria-controls="source-panel"
      tabindex="0"
      :aria-label="zh ? '调整源码面板宽度' : 'Resize source panel'"
      :title="zh ? '拖动调整栏宽，双击恢复等宽' : 'Drag to resize, double-click for equal widths'"
      :aria-valuemin="split.min"
      :aria-valuemax="split.max"
      :aria-valuenow="split.value"
      :aria-valuetext="split.value + '%'"
      @pointerdown="grab"
      @pointermove="drag"
      @lostpointercapture="dragging = false"
      @dblclick="move(50)"
      @keydown="keydown"
    ></div>
    <div v-show="single !== 'source'" class="editor-pane output-pane">
      <slot name="result" />
    </div>
  </div>
</template>

<style scoped>
.split-editors {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, var(--source-width)) minmax(0, 1fr);
}
.editor-pane {
  display: flex;
  flex-direction: column;
  min-inline-size: 0;
  block-size: clamp(338px, 100svh - 506px, 680px);
  container: pane / inline-size;
}
.split-grip {
  position: absolute;
  z-index: 3;
  inset-block: 0;
  inset-inline-start: var(--source-width);
  inline-size: 14px;
  transform: translateX(-50%);
  cursor: col-resize;
  touch-action: none;
}
.split-grip::before,
.split-grip::after {
  content: '';
  position: absolute;
  inset-inline-start: 50%;
  transform: translateX(-50%);
  background: var(--vp-c-divider);
}
.split-grip::before {
  inset-block: 0;
  inline-size: 1px;
}
.split-grip::after {
  inset-block-start: calc(50% - 18px);
  border-radius: 3px;
  inline-size: 4px;
  block-size: 36px;
  background: var(--scroll-thumb);
}
.split-grip:is(:hover, :focus-visible)::after,
.dragging .split-grip::after {
  background: var(--vp-c-text-2);
}
.split-grip:focus-visible {
  outline-offset: -3px;
}
.dragging {
  user-select: none;
}
.dragging .editor-pane {
  pointer-events: none;
}
.split-editors.single {
  grid-template-columns: minmax(0, 1fr);
}
.split-editors.single .editor-pane {
  block-size: max(380px, 100svh - 230px);
}
@container main (width < 801px) {
  .split-editors {
    grid-template-columns: minmax(0, 1fr);
  }
  .split-grip {
    display: none;
  }
  .editor-pane {
    block-size: clamp(218px, 35svh, 420px);
  }
  .source-pane {
    block-size: clamp(204px, 30svh, 350px);
  }
  .split-editors:not(.single) .output-pane {
    border-block-start: 1px solid var(--vp-c-divider);
  }
  .output-pane:has(.preview) {
    min-block-size: 365px;
  }
  .split-editors.single .editor-pane {
    block-size: max(365px, 100svh - 240px);
  }
}
</style>
