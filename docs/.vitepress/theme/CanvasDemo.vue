<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowRight, MoveHorizontal } from '@lucide/vue'
import { useNavigation } from './navigation'

const { zh, link } = useNavigation()
const width = ref(414)
const bounded = ref(true)
const size = computed(() => {
  const scaled = bounded.value ? Math.min(480, Math.max(320, width.value)) : width.value
  return Number(((24 * scaled) / 375).toFixed(2))
})
</script>

<template>
  <section class="scale-demo" aria-labelledby="scale-title">
    <div class="demo-title">
      <h2 id="scale-title"><MoveHorizontal :size="18" />{{ zh ? '间距预览' : 'Live spacing' }}</h2>
      <a :href="link('/docs/architecture')"
        >{{ zh ? '查看公式' : 'View formulas' }}<ArrowRight :size="14"
      /></a>
    </div>
    <div class="padding-box" :style="{ '--padding': size + 'px' }">
      <div class="demo-content" translate="no">
        <code>padding: 24px</code><ArrowRight :size="17" /><strong>{{ size }}px</strong>
      </div>
    </div>
    <code class="demo-rule" translate="no"
      >padding: <span>{{ bounded ? 'clamp(20.48px, 6.4vw, 30.72px)' : 'calc(6.4vw)' }}</span
      >;</code
    >
    <label class="width-label" for="canvas-viewport">
      {{ zh ? '视口宽度' : 'Viewport width' }}
      <output for="canvas-viewport">{{ width }}px</output>
    </label>
    <input
      id="canvas-viewport"
      v-model.number="width"
      type="range"
      min="240"
      max="768"
      step="1"
      :aria-valuetext="width + 'px'"
    />
    <label class="bounds">
      <input v-model="bounded" type="checkbox" />
      {{ zh ? '将缩放范围限制在 320–480px' : 'Limit scaling to 320–480px' }}
    </label>
  </section>
</template>

<style scoped>
.scale-demo {
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  padding: clamp(16px, 2cqi, 26px);
  font-size: 14px;
}
.demo-title,
.demo-title :is(h2, a),
.demo-content,
.width-label,
.bounds {
  display: flex;
  align-items: center;
  gap: 8px;
}
.demo-title,
.width-label {
  justify-content: space-between;
}
.demo-title h2 {
  font-size: 16px;
  font-weight: 600;
}
.demo-title a {
  font-size: 13px;
  color: var(--vp-c-text-2);
  gap: 5px;
}
.demo-title a:hover {
  color: var(--vp-c-text-1);
  text-decoration: underline;
}
.padding-box {
  margin-block-start: 20px;
  block-size: 154px;
  padding: var(--padding);
  border-radius: 9px;
  background: repeating-linear-gradient(135deg, transparent 0 5px, var(--vp-c-divider) 5px 6px)
    var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  container-type: inline-size;
}
.demo-content {
  block-size: 100%;
  justify-content: center;
  flex-wrap: wrap;
  align-content: center;
  gap: 4px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 5px;
  background: var(--vp-c-bg);
  font-size: 14px;
  color: var(--vp-c-text-2);
}
.demo-content strong {
  font-size: 22px;
  line-height: 1.2;
  color: var(--vp-c-text-1);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
@container (width < 275px) {
  .demo-content {
    flex-direction: column;
    font-size: 12px;
  }
  .demo-content strong {
    font-size: 17px;
  }
  .demo-content svg {
    display: none;
  }
}
.demo-rule {
  display: block;
  font-size: 13px;
  margin: 13px auto 18px;
  text-align: center;
  line-height: 1.6;
  overflow-wrap: anywhere;
}
.demo-rule span {
  color: var(--success);
}
.width-label output {
  font: 14px var(--vp-font-family-mono);
}
input {
  accent-color: var(--vp-c-text-1);
  cursor: pointer;
}
#canvas-viewport {
  display: block;
  margin-block: 6px;
  block-size: 24px;
  inline-size: 100%;
}
.bounds {
  min-block-size: 28px;
  font-size: 13px;
  color: var(--vp-c-text-2);
  cursor: pointer;
}
.bounds input {
  appearance: auto;
  inline-size: 15px;
  block-size: 15px;
}
</style>
