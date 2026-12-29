<script setup lang="ts">
import { ref } from 'vue'
import { ChevronDown } from '@lucide/vue'
import { useNavigation } from './navigation'
import type { Report } from './playground-report'

defineProps<{ report: Report; stale: boolean }>()
defineEmits<{ jump: [line: number] }>()
const { zh } = useNavigation()
const open = ref(true)
function reveal() {
  open.value = true
}
defineExpose({ reveal })
</script>

<template>
  <section class="changes" :class="{ stale }">
    <h2>
      <button
        type="button"
        :aria-expanded="open"
        aria-controls="declaration-list"
        @click="open = !open"
      >
        <ChevronDown :size="16" />{{ zh ? '转换明细' : 'Declaration changes' }}
        <span>{{ report.total }}</span>
      </button>
    </h2>
    <div v-show="open" id="declaration-list" class="change-list">
      <p v-if="!report.total">
        {{ zh ? '没有需要转换的声明。' : 'No declarations needed conversion.' }}
      </p>
      <table v-else :aria-label="zh ? '声明转换前后对照' : 'Original and compiled declarations'">
        <thead>
          <tr>
            <th scope="col">{{ zh ? '源码' : 'Source' }}</th>
            <th scope="col">{{ zh ? '属性' : 'Property' }}</th>
            <th scope="col">{{ zh ? '原值' : 'Original' }}</th>
            <th scope="col">{{ zh ? '编译后' : 'Compiled' }}</th>
          </tr>
        </thead>
        <tbody translate="no">
          <tr v-for="(item, index) in report.changes" :key="index">
            <td>
              <button
                v-if="item.line"
                type="button"
                :disabled="stale"
                :title="zh ? '转到源代码' : 'Jump to source'"
                @click="$emit('jump', item.line)"
              >
                L{{ item.line }}
              </button>
              <code>{{ item.selector }}</code>
            </td>
            <td>
              <code>{{ item.prop }}</code>
            </td>
            <td>
              <code>{{ item.before ?? '—' }}</code>
            </td>
            <td>
              <code>{{ item.after }}</code>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-if="report.total > report.changes.length">
        {{
          zh
            ? '仅显示前 ' + report.changes.length + ' 处改动。'
            : 'Showing the first ' + report.changes.length + ' changes.'
        }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.changes {
  margin-block-start: 21px;
}
.changes.stale {
  opacity: 0.55;
}
h2 button {
  display: flex;
  align-items: center;
  gap: 8px;
  min-block-size: 36px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: -0.012em;
}
h2 button svg {
  transition: transform 0.15s;
}
h2 button[aria-expanded='false'] svg {
  transform: rotate(-90deg);
}
h2 span {
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
.change-list {
  margin-block-start: 7px;
}
table {
  border-collapse: collapse;
  text-align: start;
  inline-size: 100%;
  table-layout: fixed;
}
th,
td {
  text-align: start;
  border-block-end: 1px solid var(--vp-c-divider);
  padding: 7px 14px;
  line-height: 1.6;
  vertical-align: top;
  overflow-wrap: anywhere;
}
th {
  font-size: 13px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
th:nth-child(1) {
  inline-size: 21%;
}
th:nth-child(2) {
  inline-size: 19%;
}
th:nth-child(3) {
  inline-size: 15%;
}
td {
  font-size: 13.5px;
}
td button {
  min-inline-size: 30px;
  font: 12px/21px var(--vp-font-family-mono);
  margin-inline-end: 10px;
  border-radius: 5px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
}
td button:hover {
  background: var(--surface-active);
  color: var(--vp-c-text-1);
}
tr:hover td {
  background: var(--vp-c-bg-alt);
}
p {
  font-size: 14px;
  color: var(--vp-c-text-2);
  padding-block: 9px;
}
@container main (width < 800px) {
  .changes {
    margin-block-start: 14px;
  }
  thead {
    position: absolute;
    clip-path: inset(50%);
    block-size: 1px;
    inline-size: 1px;
    overflow: hidden;
  }
  tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 4px 12px;
    padding: 12px 3px;
    border-block-end: 1px solid var(--vp-c-divider);
  }
  td {
    border: none;
    padding: 0;
    font-size: 13px;
  }
  td:nth-child(2) {
    text-align: end;
  }
  td:nth-child(3),
  td:nth-child(4) {
    grid-column: 1 / -1;
  }
  td:nth-child(3) {
    color: var(--vp-c-text-2);
  }
  td:nth-child(4)::before {
    content: '→ ';
    color: var(--vp-c-text-3);
  }
  td button {
    line-height: 28px;
  }
}
</style>
