<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  ArrowUp,
  Braces,
  Check,
  ChevronDown,
  CodeXml,
  Copy,
  Download,
  FileUp,
  ListChecks,
  Maximize2,
  Monitor,
  Plus,
  RotateCcw,
  Share,
  SlidersHorizontal,
  TriangleAlert,
} from '@lucide/vue'
import CodeEditor from './CodeEditor.vue'
import MenuPanel from './MenuPanel.vue'
import ModalWindow from './ModalWindow.vue'
import PlaygroundPreview from './PlaygroundPreview.vue'
import PlaygroundReport from './PlaygroundReport.vue'
import { useNavigation } from './navigation'
import { SAMPLES } from './playground-samples'
import { usePlayground } from './use-playground'
import './playground.css'

const { zh, link } = useNavigation()
const {
  css,
  options,
  sample,
  active,
  width,
  previewClass,
  rootSize,
  dirty,
  share,
  success,
  failure,
  errorLine,
  compiling,
  output,
  report,
  warnings,
  status,
  unavailable,
  copyState,
  notice,
  notify,
  run,
  load,
  download,
  importFile,
  copy,
} = usePlayground(zh)
const editor = ref<'css' | 'options'>('css')
const optionsOpened = ref(false)
const view = ref<'code' | 'preview' | 'report'>('code')
const cssEditor = ref<InstanceType<typeof CodeEditor>>()
const optionsEditor = ref<InstanceType<typeof CodeEditor>>()
const file = ref<HTMLInputElement>()
const expanded = ref<InstanceType<typeof ModalWindow>>()
type ExpandedView = 'css' | 'options' | 'output' | 'preview'
const expandedType = ref<ExpandedView>()
const expandedEditor = ref<InstanceType<typeof CodeEditor>>()
const sharing = ref<InstanceType<typeof ModalWindow>>()
const shared = ref(false)
const linkInput = ref<HTMLInputElement>()
const sharedUrl = computed(() =>
  share.value ? location.origin + location.pathname + share.value.hash : '',
)
const presetName = computed(() =>
  active.value
    ? zh.value
      ? active.value.labelZh
      : active.value.label
    : zh.value
      ? '自定义'
      : 'Custom',
)
const issueCount = computed(() => warnings.value.length + (report.value?.seamCount ?? 0))
const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ ↵' : 'Ctrl ↵'
const inputLabel = computed(() => (zh.value ? '输入 CSS' : 'Input CSS'))
const optionsLabel = computed(() => (zh.value ? 'JavaScript 配置' : 'JavaScript options'))
const outputLabel = computed(() => (zh.value ? '编译结果' : 'Compiled CSS'))
const previewLabel = computed(() => (zh.value ? '预览' : 'Preview'))
const expandResultLabel = computed(() =>
  view.value === 'preview'
    ? zh.value
      ? '展开预览'
      : 'Expand preview'
    : zh.value
      ? '展开结果'
      : 'Expand result',
)
const expandLabel = computed(() => (zh.value ? '展开编辑器' : 'Expand editor'))
const dialogTitle = computed(() =>
  expandedType.value === 'preview'
    ? previewLabel.value
    : expandedType.value === 'output'
      ? outputLabel.value
      : expandedType.value === 'options'
        ? optionsLabel.value
        : inputLabel.value,
)
const copyLabel = computed(() => {
  if (copyState.value === 'copied') return zh.value ? '已复制' : 'Copied'
  if (copyState.value === 'copying') return zh.value ? '复制中…' : 'Copying…'
  if (copyState.value === 'failed') return zh.value ? '复制失败' : 'Copy failed'
  return zh.value ? '复制代码' : 'Copy code'
})
const buttons = computed(
  () =>
    [
      { id: 'code', icon: CodeXml, label: zh.value ? '编译结果' : 'Compiled CSS' },
      { id: 'preview', icon: Monitor, label: previewLabel.value },
      { id: 'report', icon: ListChecks, label: zh.value ? '诊断' : 'Diagnostics' },
    ] as const,
)
function choose(id: string) {
  load(id)
  editor.value = 'css'
  view.value = 'code'
}
function clearCss() {
  css.value = ''
  void edit('css')
}
async function edit(which: 'css' | 'options', line = 0) {
  if (which === 'options') optionsOpened.value = true
  editor.value = which
  await nextTick()
  if (which === 'css') cssEditor.value?.focus(line)
  else optionsEditor.value?.focus()
}
async function expand(which: ExpandedView) {
  expandedType.value = which
  await expanded.value?.open()
  expandedEditor.value?.focus()
}
async function pickFile() {
  const selected = file.value?.files?.[0]
  if (!selected || !file.value) return
  file.value.value = ''
  await importFile(selected)
  await edit('css')
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(sharedUrl.value)
    shared.value = true
  } catch {
    linkInput.value?.select()
    notify(
      zh.value ? '复制失败，请手动复制选中的链接。' : 'Use the selected link to copy manually.',
    )
  }
}
watch(sharedUrl, () => {
  shared.value = false
})
</script>

<template>
  <div class="play-workspace">
    <Teleport to="#workspace-tools">
      <button
        class="outline-button share-trigger"
        type="button"
        :aria-label="zh ? '分享' : 'Share'"
        :title="zh ? '分享试验场' : 'Share playground'"
        @click="sharing?.open()"
      >
        <Share :size="16" /><span>{{ zh ? '分享' : 'Share' }}</span>
      </button>
    </Teleport>
    <div class="work-heading">
      <h1>{{ zh ? 'CSS 试验场' : 'CSS Playground' }}</h1>
      <MenuPanel class="sample-list" :label="zh ? '选择示例' : 'Choose example'">
        <template #trigger
          ><span>{{ presetName }}</span
          ><ChevronDown :size="15"
        /></template>
        <span class="menu-label">{{ zh ? '示例' : 'Examples' }}</span>
        <button
          v-for="item in SAMPLES"
          :key="item.id"
          type="button"
          :aria-pressed="active?.id === item.id"
          @click="choose(item.id)"
        >
          {{ zh ? item.labelZh : item.label
          }}<Check v-if="active?.id === item.id" class="end" :size="16" />
        </button>
      </MenuPanel>
    </div>

    <section class="response-block" :aria-label="outputLabel">
      <div class="response-tabs">
        <div class="editor-tabs" role="group" :aria-label="zh ? '结果视图' : 'Result view'">
          <button
            v-for="tab in buttons"
            :key="tab.id"
            type="button"
            :aria-pressed="view === tab.id"
            @click="view = tab.id"
          >
            <component :is="tab.icon" :size="17" />{{ tab.label }}
            <span v-if="tab.id === 'report' && issueCount && !unavailable" class="issue-count">{{
              issueCount
            }}</span>
          </button>
        </div>
        <div class="response-actions">
          <button
            v-if="view !== 'report'"
            class="icon-button"
            type="button"
            :title="expandResultLabel"
            :aria-label="expandResultLabel"
            :disabled="unavailable"
            @click="expand(view === 'preview' ? 'preview' : 'output')"
          >
            <Maximize2 :size="16" />
          </button>
          <button
            type="button"
            class="icon-button"
            :disabled="unavailable"
            :aria-label="zh ? '下载 CSS' : 'Download CSS'"
            :title="zh ? '下载 CSS' : 'Download CSS'"
            @click="download"
          >
            <Download :size="17" />
          </button>
          <button
            type="button"
            class="soft-button copy-code"
            :aria-label="copyLabel"
            :title="copyLabel"
            :disabled="unavailable || copyState === 'copying'"
            @click="copy"
          >
            <Check v-if="copyState === 'copied'" :size="16" /><Copy v-else :size="16" /><span>{{
              copyLabel
            }}</span>
          </button>
        </div>
      </div>
      <div class="result-body" :class="{ stale: status.stale }" :aria-busy="compiling">
        <p v-if="output === null" class="empty-result">
          {{
            compiling
              ? zh
                ? '正在编译…'
                : 'Compiling…'
              : zh
                ? '尚无成功的编译结果。'
                : 'No successful compilation yet.'
          }}
        </p>
        <template v-else>
          <CodeEditor v-if="view === 'code'" readonly :model-value="output" :label="outputLabel" />
          <PlaygroundPreview
            v-else-if="view === 'preview'"
            v-model:width="width"
            v-model:preview-class="previewClass"
            v-model:root-size="rootSize"
            :css="output"
          />
          <PlaygroundReport
            v-else-if="report"
            :report="report"
            :warnings="warnings"
            :stale="unavailable"
            @jump="edit('css', $event)"
          />
        </template>
      </div>
    </section>

    <div class="response-status" role="status">
      <span v-if="compiling">{{ zh ? '正在编译…' : 'Compiling…' }}</span>
      <span v-else-if="failure" class="error-text"
        ><TriangleAlert :size="15" />{{ zh ? '编译未完成' : 'Compilation failed' }}</span
      >
      <template v-else-if="success">
        <span
          ><Check class="status-check" :size="16" />{{ zh ? '编译完成' : 'Compiled'
          }}<template v-if="success.duration !== undefined">
            · {{ success.duration.toFixed(1) }} ms</template
          ></span
        >
        <button v-if="report" type="button" @click="view = 'report'">
          {{
            zh
              ? report.total + ' 处改动'
              : report.total + (report.total === 1 ? ' change' : ' changes')
          }}
        </button>
        <button v-if="issueCount" type="button" class="warn-text" @click="view = 'report'">
          <TriangleAlert :size="14" />{{
            zh ? issueCount + ' 条提示' : issueCount + (issueCount === 1 ? ' issue' : ' issues')
          }}
        </button>
      </template>
      <span v-if="status.stale">{{
        zh ? '当前显示上次成功结果' : 'Showing the last successful output'
      }}</span>
      <span v-if="copyState === 'failed'" class="error-text">{{
        zh ? '请手动选择并复制代码。' : 'Select and copy the code manually.'
      }}</span>
      <span v-if="copyState === 'copied'" class="sr-only">{{ copyLabel }}</span>
    </div>
    <div v-if="failure" role="alert" class="compile-error">
      <button
        v-if="errorLine"
        type="button"
        :title="zh ? '转到源代码' : 'Jump to source'"
        @click="edit('css', errorLine)"
      >
        L{{ errorLine }}</button
      >{{ failure }}
    </div>

    <section class="composer" :aria-label="zh ? '源代码' : 'Source editor'">
      <div class="composer-head">
        <div class="editor-tabs" role="group" :aria-label="zh ? '编辑内容' : 'Editor mode'">
          <button type="button" :aria-pressed="editor === 'css'" @click="edit('css')">
            <Braces :size="16" />{{ inputLabel }}
          </button>
          <button type="button" :aria-pressed="editor === 'options'" @click="edit('options')">
            <SlidersHorizontal :size="16" />{{ zh ? '配置' : 'Options' }}
          </button>
        </div>
        <button
          type="button"
          class="icon-button"
          :title="expandLabel"
          :aria-label="expandLabel"
          @click="expand(editor)"
        >
          <Maximize2 :size="16" />
        </button>
      </div>
      <div class="composer-editor">
        <CodeEditor
          v-show="editor === 'css'"
          ref="cssEditor"
          v-model="css"
          :label="inputLabel"
          @run="run"
        />
        <CodeEditor
          v-if="optionsOpened"
          v-show="editor === 'options'"
          ref="optionsEditor"
          v-model="options"
          language="javascript"
          :label="optionsLabel"
          @run="run"
        />
      </div>
      <div v-if="editor === 'options'" class="options-trust">
        {{ zh ? '仅运行可信的 JavaScript 表达式。' : 'Run only JavaScript expressions you trust.' }}
        <a :href="link('/docs/configuration')"
          >{{ zh ? '配置参考' : 'Configuration reference' }} ↗</a
        >
      </div>
      <div class="composer-tools">
        <input ref="file" type="file" accept=".css,text/css" hidden @change="pickFile" />
        <MenuPanel :label="zh ? '添加内容' : 'Add content'" class="add-menu" above align="start">
          <template #trigger><Plus :size="22" /></template>
          <button type="button" @click="file?.click()">
            <FileUp :size="17" />{{ zh ? '导入 CSS 文件' : 'Import CSS file' }}
          </button>
          <button type="button" @click="clearCss">
            <Braces :size="17" />{{ zh ? '清空 CSS' : 'Clear CSS' }}
          </button>
        </MenuPanel>
        <button
          type="button"
          class="soft-button reset-button"
          :disabled="!dirty"
          :title="zh ? '还原当前示例' : 'Reset current example'"
          @click="choose(sample.id)"
        >
          <RotateCcw :size="15" />{{ zh ? '重置' : 'Reset' }}
        </button>
        <kbd>{{ shortcut }}</kbd>
        <button
          class="send-button"
          type="button"
          :disabled="compiling"
          :title="(zh ? '重新编译' : 'Compile again') + ' · ' + shortcut"
          :aria-label="zh ? '重新编译' : 'Compile again'"
          @click="run"
        >
          <ArrowUp :size="22" />
        </button>
      </div>
    </section>

    <ModalWindow ref="expanded" wide :title="dialogTitle" @close="expandedType = undefined">
      <CodeEditor
        v-if="expandedType === 'css'"
        ref="expandedEditor"
        v-model="css"
        :label="inputLabel"
        expanded
        @run="run"
      />
      <CodeEditor
        v-else-if="expandedType === 'options'"
        ref="expandedEditor"
        v-model="options"
        language="javascript"
        :label="optionsLabel"
        expanded
        @run="run"
      />
      <CodeEditor
        v-else-if="expandedType === 'output'"
        ref="expandedEditor"
        :model-value="output ?? ''"
        :label="outputLabel"
        readonly
        expanded
      />
      <PlaygroundPreview
        v-else-if="expandedType === 'preview'"
        v-model:width="width"
        v-model:preview-class="previewClass"
        v-model:root-size="rootSize"
        :css="output ?? ''"
      />
      <div class="modal-actions">
        <span v-if="expandedType === 'options'">{{
          zh ? '仅运行可信的 JavaScript。' : 'Only run trusted JavaScript.'
        }}</span>
        <button
          v-if="expandedType === 'output'"
          type="button"
          class="outline-button"
          :disabled="unavailable"
          @click="copy"
        >
          {{ copyLabel }}
        </button>
        <button type="button" class="solid-action" @click="expanded?.close()">
          {{ zh ? '完成' : 'Done' }}
        </button>
      </div>
    </ModalWindow>
    <ModalWindow
      ref="sharing"
      :title="zh ? '分享试验场' : 'Share playground'"
      @close="shared = false"
    >
      <template v-if="share">
        <p>
          {{
            zh
              ? '链接包含 CSS、预览设置和内置配置。拿到链接的人都能查看其中的 CSS。'
              : 'Anyone with the link can see the CSS, preview settings and built-in preset.'
          }}
        </p>
        <p v-if="share.custom" class="warn-text">
          {{
            zh
              ? '自定义 JavaScript 不会分享。接收者将使用默认配置。'
              : 'Custom JavaScript is excluded. The link will use default options.'
          }}
        </p>
        <input
          ref="linkInput"
          class="share-link"
          :value="sharedUrl"
          readonly
          :aria-label="zh ? '分享链接' : 'Share link'"
          @focus="linkInput?.select()"
        />
        <div class="modal-actions">
          <button type="button" class="solid-action" @click="copyLink">
            <Check v-if="shared" :size="16" /><Copy v-else :size="16" />
            {{ shared ? (zh ? '已复制链接' : 'Link copied') : zh ? '复制链接' : 'Copy link' }}
          </button>
        </div>
      </template>
      <p v-else>
        {{
          zh
            ? '这份样式表太长，无法放入链接。请下载 CSS 文件。'
            : 'This stylesheet is too large for a link. Download the CSS instead.'
        }}
      </p>
    </ModalWindow>
    <div v-if="notice" role="status" class="matrix-toast">{{ notice }}</div>
  </div>
</template>
