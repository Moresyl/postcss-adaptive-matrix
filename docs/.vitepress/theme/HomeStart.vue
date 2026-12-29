<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useData, useRouter } from 'vitepress'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CodeXml,
  Copy,
  FileUp,
  MonitorSmartphone,
  PanelTop,
  Terminal,
} from '@lucide/vue'
import CanvasDemo from './CanvasDemo.vue'
import { useNavigation } from './navigation'
import { SAMPLES } from './playground-samples'
import { remember, validFile } from './playground-state'
import { createOutputCopy, type CopyState } from './output-copy'

const { zh, link } = useNavigation()
const { frontmatter } = useData()
const router = useRouter()
const file = ref<HTMLInputElement>()
const error = ref('')
const install = 'npm i -D postcss postcss-adaptive-matrix'
const copyState = ref<CopyState>('idle')
let timer: ReturnType<typeof setTimeout> | undefined
let disposed = false

const copier = createOutputCopy(
  (value) => navigator.clipboard.writeText(value),
  (state) => {
    copyState.value = state
    clearTimeout(timer)
    if (state === 'copied' || state === 'failed') timer = setTimeout(() => copier.reset(), 3200)
  },
)
const copyLabel = computed(() => {
  if (copyState.value === 'copied') return zh.value ? '已复制' : 'Copied'
  if (copyState.value === 'failed')
    return zh.value ? '请选择命令并手动复制' : 'Select and copy the command manually'
  return zh.value ? '复制安装命令' : 'Copy install command'
})
onBeforeUnmount(() => {
  disposed = true
  copier.dispose()
  clearTimeout(timer)
})

const examples = computed(() => [
  {
    id: 'default',
    icon: CodeXml,
    name: zh.value ? '基础换算' : 'Spacing and text',
    description: zh.value
      ? '用 375px 设计稿换算内边距、圆角和字号，保留 1px 边框。'
      : 'Scale padding, radius and text from a 375px design and keep a 1px border.',
  },
  {
    id: 'app-pc',
    icon: MonitorSmartphone,
    name: zh.value ? '移动端和桌面端' : 'Mobile and desktop',
    description: zh.value
      ? '在 768px 断点切换设计稿，分别按 375px 和 1440px 换算。'
      : 'Switch from a 375px design to a 1440px design at the 768px breakpoint.',
  },
  {
    id: 'container',
    icon: PanelTop,
    name: zh.value ? '容器内缩放' : 'Container units',
    description: zh.value
      ? '让卡片间距跟随所在容器的宽度，在侧栏和主栏中复用同一组件。'
      : 'Use cqi to size a card by its container so it works in narrow and wide columns.',
  },
])

async function openSample(id: string, source?: string) {
  const sample = SAMPLES.find((item) => item.id === id)
  if (!sample || disposed) return
  remember({ css: source ?? sample.css, sample: sample.id, options: sample.options, width: 375 })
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
  error.value = ''
  try {
    await openSample('default', await selected.text())
  } catch {
    error.value = zh.value ? '无法打开文件。' : 'Could not open this file.'
  }
}
</script>

<template>
  <div class="home-start site-width">
    <div class="home-intro">
      <section aria-labelledby="home-heading">
        <a class="package" :href="link('/docs/integration')" translate="no"
          >postcss-adaptive-matrix <ArrowUpRight :size="15"
        /></a>
        <h1 id="home-heading">{{ frontmatter.hero.text }}</h1>
        <p>
          {{
            zh
              ? '为页面和组件指定各自的设计宽度。这个 PostCSS 8 插件按对应比例把 px 转为响应式 CSS，并控制间距和字号的缩放范围。'
              : 'Give each page and component its own design width. This PostCSS 8 plugin scales px values into responsive CSS with optional limits for spacing and type.'
          }}
        </p>
        <div class="install">
          <Terminal :size="17" /><code translate="no">{{ install }}</code>
          <button
            class="icon-button"
            type="button"
            :aria-label="copyLabel"
            :title="copyLabel"
            :disabled="copyState === 'copying'"
            @click="copier.copy(install, false)"
          >
            <Check v-if="copyState === 'copied'" :size="17" /><Copy v-else :size="16" />
          </button>
        </div>
        <span role="status" :class="{ 'sr-only': copyState !== 'failed' }">{{
          ['failed', 'copied'].includes(copyState) ? copyLabel : ''
        }}</span>
        <div class="home-actions">
          <a class="solid-action" :href="link('/docs/getting-started')"
            >{{ zh ? '快速上手' : 'Get started' }}<ArrowRight :size="16"
          /></a>
          <a class="outline-button" :href="link('/docs/playground')">{{
            zh ? '打开试验场' : 'Open playground'
          }}</a>
        </div>
      </section>
      <CanvasDemo />
    </div>
    <section aria-labelledby="examples-title">
      <div class="examples-title">
        <h2 id="examples-title">{{ zh ? '试运行示例' : 'Try an example' }}</h2>
        <input ref="file" type="file" accept=".css,text/css" hidden @change="attach" />
        <button class="soft-button" type="button" @click="file?.click()">
          <FileUp :size="17" />{{ zh ? '导入 CSS 文件' : 'Import CSS file' }}
        </button>
      </div>
      <p v-if="error" class="input-error" role="alert">{{ error }}</p>
      <div class="example-grid">
        <button v-for="item in examples" :key="item.id" type="button" @click="openSample(item.id)">
          <strong
            ><component :is="item.icon" :size="19" />{{ item.name }}<ArrowRight :size="16"
          /></strong>
          <span>{{ item.description }}</span>
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home-start {
  max-inline-size: 1160px;
  padding-block: clamp(46px, 6cqi, 92px) 64px;
}
.home-intro {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 1.06fr) minmax(0, 1fr);
  gap: clamp(40px, 7cqi, 108px);
  margin-block-end: clamp(52px, 6cqi, 92px);
}
.package,
.install,
.home-actions,
.examples-title,
.example-grid strong {
  display: flex;
  align-items: center;
  gap: 10px;
}
.package {
  display: inline-flex;
  gap: 6px;
  font: 14px/1.6 var(--vp-font-family-mono);
  color: var(--vp-c-text-2);
}
.package:hover {
  text-decoration: underline;
}
h1 {
  font-size: clamp(40px, 4.4cqi, 62px);
  line-height: 1.1;
  font-weight: 600;
  letter-spacing: -0.045em;
  text-wrap: balance;
  margin-block: 15px 20px;
}
h1:lang(zh) {
  font-size: clamp(37px, 3.95cqi, 54px);
  line-height: 1.23;
  letter-spacing: -0.035em;
}
.home-intro p {
  max-inline-size: 50ch;
  color: var(--vp-c-text-2);
  font-size: 17px;
  line-height: 1.65;
  text-wrap: pretty;
}
.install {
  margin-block-start: 24px;
  padding: 5px 6px 5px 14px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--vp-c-text-2);
  background: var(--vp-c-bg-soft);
  border-radius: 10px;
  inline-size: fit-content;
  max-inline-size: 100%;
}
.install code {
  color: var(--vp-c-text-1);
  user-select: all;
  overflow-wrap: anywhere;
  margin-inline-end: 5px;
}
.home-actions {
  flex-wrap: wrap;
  margin-block-start: 24px;
}
.home-actions a {
  padding-inline: 18px;
  border-radius: 22px;
  min-block-size: 42px;
}
.examples-title {
  justify-content: space-between;
  padding-block-end: 16px;
  border-block-end: 1px solid var(--vp-c-divider);
}
h2 {
  font-size: clamp(20px, 2cqi, 24px);
  line-height: 1.3;
  font-weight: 600;
  letter-spacing: -0.025em;
}
.examples-title button {
  color: var(--vp-c-text-2);
  margin-inline-end: -10px;
}
.input-error {
  color: var(--danger);
}
.example-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(24px, 4.5cqi, 72px);
  margin-block-start: 12px;
}
.example-grid button {
  display: block;
  padding-block: 14px;
  line-height: 1.65;
  text-align: start;
  align-self: start;
  font-size: 15px;
  border-radius: 6px;
}
.example-grid strong {
  font-size: 17px;
  font-weight: 600;
  margin-block-end: 8px;
}
.example-grid strong svg:last-child {
  margin-inline-start: auto;
  transition: transform 140ms;
}
.example-grid button:hover svg:last-child {
  transform: translateX(4px);
}
.example-grid span {
  color: var(--vp-c-text-2);
}
@container main (width < 920px) {
  .home-start {
    max-inline-size: 650px;
  }
  .home-intro,
  .example-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .example-grid {
    gap: 0;
  }
  .example-grid button + button {
    border-block-start: 1px solid var(--vp-c-divider);
  }
}
@container main (width < 500px) {
  .home-start {
    padding-block-start: 32px;
  }
  h1,
  h1:lang(zh) {
    font-size: 36px;
  }
  .home-intro p {
    font-size: 16px;
  }
  .home-actions a {
    padding-inline: 13px;
  }
  .install {
    font-size: 12px;
    gap: 6px;
  }
  .example-grid strong {
    font-size: 16px;
  }
  .examples-title button {
    font-size: 13px;
  }
}
</style>
