<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vitepress'
import {
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  CodeXml,
  FilePlus2,
  MonitorSmartphone,
  PanelTop,
  Plus,
  SlidersHorizontal,
} from '@lucide/vue'
import MenuPanel from './MenuPanel.vue'
import CanvasDemo from './CanvasDemo.vue'
import { useNavigation } from './navigation'
import { SAMPLES } from './playground-samples'
import { remember, validFile } from './playground-state'

const { zh, link } = useNavigation()
const router = useRouter()
const file = ref<HTMLInputElement>()
const css = ref('')
const error = ref('')
const preset = ref(SAMPLES[0]!)
const modes = computed(() =>
  SAMPLES.filter(({ id }) => ['default', 'app-pc', 'container', 'static-text'].includes(id)),
)
const valid = computed(() => css.value.trim().length > 0)
const start = computed(() => (zh.value ? '在试验场编译' : 'Compile in playground'))

async function open(id = preset.value.id) {
  const sample = SAMPLES.find((item) => item.id === id)
  if (!sample) return
  remember({
    css: valid.value ? css.value : sample.css,
    sample: sample.id,
    options: sample.options,
    width: 375,
  })
  await router.go(link('/docs/playground'))
}

async function attach() {
  const selected = file.value?.files?.[0]
  if (!selected || !file.value) return
  file.value.value = ''
  if (!validFile(selected)) {
    error.value = zh.value
      ? '请选择不超过 512 KB 的 CSS 文件。'
      : 'Choose a .css file up to 512 KB.'
    return
  }
  const original = css.value
  try {
    const loaded = await selected.text()
    if (css.value === original) css.value = loaded
    error.value = ''
  } catch {
    error.value = zh.value ? '无法读取文件。' : 'Could not read this file.'
  }
}
function enter(event: KeyboardEvent) {
  if (event.isComposing || event.shiftKey || !valid.value) return
  event.preventDefault()
  void open()
}
</script>

<template>
  <div class="home-start">
    <section class="home-prompt" aria-labelledby="home-start-title">
      <h1 id="home-start-title">
        {{ zh ? '想让哪段 CSS 自适应？' : 'What CSS would you like to scale?' }}
      </h1>
      <form class="quick-composer" @submit.prevent="open()">
        <textarea
          v-model="css"
          rows="2"
          :aria-label="zh ? '输入 CSS' : 'Input CSS'"
          :placeholder="
            zh ? '粘贴 CSS，或从下面的示例开始' : 'Paste CSS or start with an example below'
          "
          spellcheck="false"
          autocapitalize="off"
          autocorrect="off"
          @keydown.enter="enter"
          @input="error = ''"
        ></textarea>
        <div class="prompt-tools">
          <input ref="file" type="file" accept=".css,text/css" hidden @change="attach" />
          <button
            class="icon-button"
            type="button"
            :aria-label="zh ? '导入 CSS 文件' : 'Import CSS file'"
            :title="zh ? '导入 CSS 文件' : 'Import CSS file'"
            @click="file?.click()"
          >
            <Plus :size="22" />
          </button>
          <MenuPanel align="start" :label="zh ? '选择编译配置' : 'Choose a preset'">
            <template #trigger
              ><SlidersHorizontal :size="16" /><span>{{ zh ? preset.labelZh : preset.label }}</span
              ><ChevronDown :size="14"
            /></template>
            <button
              v-for="item in modes"
              :key="item.id"
              type="button"
              :aria-pressed="preset.id === item.id"
              @click="preset = item"
            >
              {{ zh ? item.labelZh : item.label
              }}<Check v-if="preset.id === item.id" class="end" :size="16" />
            </button>
          </MenuPanel>
          <button
            class="send-button"
            type="submit"
            :title="start"
            :aria-label="start"
            :disabled="!valid"
          >
            <ArrowUp :size="22" />
          </button>
        </div>
      </form>
      <p v-if="error" class="input-error" role="alert">{{ error }}</p>
      <nav class="prompt-examples" :aria-label="zh ? '示例和指南' : 'Examples and guides'">
        <button type="button" class="outline-button" @click="open('default')">
          <CodeXml :size="17" />{{ zh ? '基础换算' : 'Scale spacing' }}
        </button>
        <button type="button" class="outline-button" @click="open('app-pc')">
          <MonitorSmartphone :size="17" />{{ zh ? '移动端和桌面端' : 'App + desktop' }}
        </button>
        <button type="button" class="outline-button" @click="open('container')">
          <PanelTop :size="17" />{{ zh ? '容器缩放' : 'Container units' }}
        </button>
        <a class="outline-button" :href="link('/docs/getting-started')"
          ><BookOpen :size="17" />{{ zh ? '快速上手' : 'Get started' }}</a
        >
      </nav>
    </section>
    <section class="home-explore">
      <CanvasDemo />
      <a :href="link('/docs/integration')"
        ><FilePlus2 :size="16" />{{ zh ? '接入 PostCSS 8' : 'Add to PostCSS 8' }}</a
      >
    </section>
  </div>
</template>

<style scoped>
.home-start {
  display: flex;
  flex-direction: column;
  max-inline-size: 816px;
  min-block-size: calc(100dvh - var(--bar));
  margin-inline: auto;
  padding: 40px 24px 22px;
}
.home-prompt {
  margin-block: auto;
  padding-block-end: clamp(24px, 10dvh, 105px);
}
.home-prompt h1 {
  margin-block-end: 30px;
  font-size: clamp(26px, 3.8cqi, 32px);
  line-height: 1.3;
  font-weight: 500;
  letter-spacing: -0.025em;
  text-align: center;
  text-wrap: balance;
}
.quick-composer {
  padding: 16px 10px 10px;
  background: var(--composer-bg);
  border: 1px solid var(--composer-border);
  border-radius: 28px;
  box-shadow: var(--composer-shadow);
}
.quick-composer textarea {
  display: block;
  min-block-size: 51px;
  max-block-size: min(36dvh, 280px);
  field-sizing: content;
  inline-size: 100%;
  padding-inline: 12px;
  resize: none;
  font: 14px/1.6 var(--vp-font-family-mono);
  scrollbar-width: thin;
}
.quick-composer textarea::placeholder {
  color: var(--vp-c-text-3);
  font: 16px/1.5 var(--vp-font-family-base);
}
.quick-composer textarea:focus-visible {
  outline: none;
}
.quick-composer:has(textarea:focus-visible) {
  border-color: var(--vp-c-text-3);
}
.prompt-tools,
.prompt-examples,
.home-explore,
.home-explore > a {
  display: flex;
  align-items: center;
  gap: 6px;
}
.prompt-tools .send-button {
  margin-inline-start: auto;
}
.prompt-tools :deep(.menu-trigger) {
  font-size: 13px;
}
.prompt-tools :deep(.menu-sheet) {
  max-inline-size: calc(100vi - 105px);
}
.prompt-examples {
  flex-wrap: wrap;
  justify-content: center;
  margin-block-start: 24px;
  gap: 9px;
}
.prompt-examples .outline-button {
  padding-inline: 14px;
  min-block-size: 39px;
  color: var(--vp-c-text-2);
  font-size: 13px;
  font-weight: 400;
}
.prompt-examples .outline-button:hover {
  color: var(--vp-c-text-1);
}
.input-error {
  color: var(--danger);
  margin-block-start: 10px;
  text-align: center;
}
.home-explore {
  flex-wrap: wrap;
  justify-content: center;
  column-gap: 22px;
  color: var(--vp-c-text-3);
  font-size: 13px;
}
.home-explore > a {
  min-block-size: 34px;
}
.home-explore > a:hover {
  color: var(--vp-c-text-1);
}
@container main (width < 580px) {
  .home-start {
    padding: 20px 14px;
  }
  .home-prompt {
    padding-block-end: 7dvh;
  }
  .home-prompt h1 {
    font-size: 25px;
    margin-block-end: 24px;
  }
  .prompt-examples {
    gap: 8px;
    max-inline-size: 365px;
    margin-inline: auto;
  }
  .prompt-examples .outline-button {
    padding-inline: 10px;
  }
  .prompt-tools {
    gap: 0;
  }
}
</style>
