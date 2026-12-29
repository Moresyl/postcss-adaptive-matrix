<script setup lang="ts">
import { Check, TriangleAlert, CornerDownRight } from '@lucide/vue'
import { useNavigation } from './navigation'
import type { Report } from './playground-report'
defineProps<{ report: Report; warnings: { text: string; line?: number }[]; stale: boolean }>()
defineEmits<{ jump: [line: number] }>()
const { zh, link } = useNavigation()
</script>

<template>
  <div
    class="report"
    tabindex="0"
    role="region"
    :aria-label="zh ? '编译诊断' : 'Compiler diagnostics'"
  >
    <section v-if="warnings.length" class="notes">
      <h3>
        <TriangleAlert :size="16" />{{ zh ? '编译告警' : 'Compiler warnings' }} ({{
          warnings.length
        }})
      </h3>
      <p v-for="(item, index) in warnings" :key="index">
        <button
          v-if="item.line"
          type="button"
          :disabled="stale"
          :title="zh ? '转到源代码' : 'Jump to source'"
          @click="$emit('jump', item.line)"
        >
          L{{ item.line }}
        </button>
        {{ item.text }}
      </p>
    </section>
    <section>
      <h3>{{ zh ? '断点连续性' : 'Breakpoint continuity' }}</h3>
      <p v-if="!report.seamCount" class="ok">
        <Check :size="16" />{{
          zh
            ? '在可检测的断点处未发现尺寸回退。'
            : 'No shrinking lengths found at the sampled breakpoints.'
        }}
      </p>
      <p v-for="(issue, i) in report.seams" :key="i" class="notes">
        <code>{{ issue.selector }} · {{ issue.prop }}</code>
        {{ zh ? '在' : 'at' }} {{ issue.width }}px
        <strong>{{ +issue.below.toFixed(2) }}px → {{ +issue.above.toFixed(2) }}px</strong>
      </p>
      <p v-if="report.seamCount > report.seams.length">
        {{ zh ? '仅显示前 100 条，共' : 'Showing the first 100 of' }} {{ report.seamCount }}
      </p>
      <p class="muted">
        {{
          zh
            ? '按 16px 根字号估算，跳过无法求值的表达式。'
            : 'Assumes a 16px root font. Unresolvable expressions are skipped.'
        }}
      </p>
    </section>
    <section>
      <h3>{{ zh ? '声明变化' : 'Declaration changes' }} ({{ report.total }})</h3>
      <p v-if="!report.total">
        {{ zh ? '没有需要转换的声明。' : 'No declarations needed conversion.' }}
      </p>
      <div v-for="(item, index) in report.changes" :key="index" class="change">
        <button
          v-if="item.line"
          type="button"
          :disabled="stale"
          :title="zh ? '转到源代码' : 'Jump to source'"
          @click="$emit('jump', item.line)"
        >
          L{{ item.line }}
        </button>
        <code
          >{{ item.selector }} · {{ item.prop
          }}{{ item.before === null ? '' : ' = ' + item.before }}</code
        >
        <code><CornerDownRight :size="14" />{{ item.after }}</code>
      </div>
      <p v-if="report.total > report.changes.length">
        {{ zh ? '仅显示前 100 处改动。' : 'Showing the first 100 changes.' }}
      </p>
    </section>
    <section v-if="report.features.length">
      <h3>{{ zh ? '最低支持版本' : 'First supported versions' }}</h3>
      <div class="support-table">
        <table>
          <thead>
            <tr>
              <th>{{ zh ? '特性' : 'Feature' }}</th>
              <th>Chrome</th>
              <th>Firefox</th>
              <th>Safari</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in report.features" :key="item.title">
              <th>
                {{ item.title }}<small v-if="item.proxy">{{ item.proxy }}</small>
              </th>
              <td>{{ item.chrome }}</td>
              <td>{{ item.firefox }}</td>
              <td>{{ item.safari }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <a :href="link('/docs/compatibility')"
        >{{ zh ? '浏览器支持与降级' : 'Browser support and fallbacks' }} ↗</a
      >
    </section>
  </div>
</template>

<style scoped>
.report {
  padding: 4px 20px 18px;
  font-size: 14px;
  line-height: 1.55;
  overflow-wrap: anywhere;
}
.report:focus-visible {
  outline-offset: -3px;
}
.report section + section {
  margin-block-start: 18px;
  padding-block-start: 15px;
  border-block-start: 1px solid var(--vp-c-divider);
}
h3,
.ok {
  display: flex;
  align-items: center;
  gap: 7px;
}
h3 {
  margin-block: 0 6px;
  font-size: 15px;
  font-weight: 600;
}
.notes {
  color: var(--warning);
}
.ok svg {
  color: var(--success);
}
.muted {
  margin-block-start: 4px;
  color: var(--vp-c-text-3);
  font-size: 12px;
}
.change {
  padding-block: 6px;
}
.report button,
.report a {
  font-size: 13px;
  text-decoration: underline;
  text-underline-offset: 3px;
  color: var(--vp-c-text-2);
}
.notes button {
  margin-inline-end: 6px;
}
.change button {
  float: right;
  margin-inline-start: 8px;
}
.change code {
  font-size: 13px;
}
.change code + code {
  display: flex;
  gap: 8px;
  color: var(--vp-c-text-2);
}
.change code + code svg {
  margin-top: 3px;
}
.support-table {
  overflow-x: auto;
  margin-block-end: 12px;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
}
th,
td {
  text-align: start;
  vertical-align: top;
  padding: 6px 10px 6px 0;
}
thead th,
td {
  white-space: nowrap;
}
tbody th {
  font-weight: 400;
  min-inline-size: 100px;
}
small {
  display: block;
  color: var(--vp-c-text-2);
}
</style>
