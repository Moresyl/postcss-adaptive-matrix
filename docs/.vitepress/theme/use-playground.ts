import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch, type Ref } from 'vue'
import { createCompilerTask, type CompilerResponse } from './compiler-task'
import { createOutputCopy, type CopyState } from './output-copy'
import {
  initialDraft,
  readDraft,
  remember,
  sharedPrefix,
  shareDraft,
  validFile,
} from './playground-state'
import { SAMPLES } from './playground-samples'
import { playgroundStatus } from './playground-status'

export function usePlayground(zh: Ref<boolean>) {
  const initial = initialDraft()
  const css = ref(initial.css)
  const options = ref(initial.options)
  const preset = ref(initial.sample)
  const width = ref(initial.width)
  const customClass = ref(initial.previewClass)
  const rootSize = ref(initial.rootSize ?? 16)
  const sample = computed(() => SAMPLES.find((item) => item.id === preset.value) ?? SAMPLES[0]!)
  const active = computed(() =>
    SAMPLES.find((item) => item.css === css.value && item.options === options.value),
  )
  const dirty = computed(
    () => css.value !== sample.value.css || options.value !== sample.value.options,
  )
  const draft = computed(() => ({
    css: css.value,
    options: options.value,
    sample: preset.value,
    width: width.value,
    previewClass: customClass.value,
    rootSize: rootSize.value,
  }))
  const share = computed(() => shareDraft(draft.value))
  const success = shallowRef<CompilerResponse>()
  const failure = ref<string | null>(null)
  const errorLine = ref<number>()
  const compiling = ref(true)
  const output = computed(() => success.value?.css ?? null)
  const report = computed(() => success.value?.report)
  const previewClass = computed({
    get: () => customClass.value ?? report.value?.previewClass ?? 'card',
    set: (name: string) => {
      customClass.value = name
    },
  })
  const warnings = computed(() => success.value?.warnings ?? [])
  const status = computed(() =>
    playgroundStatus(compiling.value, failure.value !== null, output.value),
  )
  const unavailable = computed(() => output.value === null || status.value.stale)
  const copyState = ref<CopyState>('idle')
  const notice = ref('')
  let noticeTimeout: ReturnType<typeof setTimeout> | undefined
  function notify(message: string) {
    clearTimeout(noticeTimeout)
    notice.value = message
    noticeTimeout = setTimeout(() => {
      notice.value = ''
    }, 4200)
  }
  let copyTimeout: ReturnType<typeof setTimeout> | undefined
  const outputCopy = createOutputCopy(
    (value) => navigator.clipboard.writeText(value),
    (state) => {
      copyState.value = state
      clearTimeout(copyTimeout)
      if (state === 'copied' || state === 'failed') {
        copyTimeout = setTimeout(() => outputCopy.reset(), 2500)
      }
    },
  )

  let timer: ReturnType<typeof setTimeout> | undefined
  const task = createCompilerTask(
    () => new Worker(new URL('./compiler.worker.ts', import.meta.url), { type: 'module' }),
    (result) => {
      failure.value = result.error ?? null
      errorLine.value = result.errorLine
      if (!failure.value && result.css !== undefined) success.value = result
      compiling.value = false
    },
    (reason) => {
      failure.value =
        reason instanceof Error
          ? reason.message
          : reason === 'timeout'
            ? zh.value
              ? '编译超过 5 秒，已停止。请简化输入或检查配置中的循环。'
              : 'Stopped after 5 seconds. Simplify the CSS or check for a loop in your options.'
            : zh.value
              ? '无法启动编译器。请检查浏览器支持并重试。'
              : 'Could not start the compiler. Check your browser and try again.'
      compiling.value = false
    },
  )
  function invalidate() {
    clearTimeout(timer)
    task.stop()
    outputCopy.reset()
    compiling.value = true
    failure.value = null
    errorLine.value = undefined
  }
  function run() {
    invalidate()
    task.run({ css: css.value, options: options.value })
  }

  function load(id: string) {
    const item = SAMPLES.find((entry) => entry.id === id)
    if (!item) return
    preset.value = id
    customClass.value = undefined
    rootSize.value = 16
    css.value = item.css
    options.value = item.options
  }

  let restoring = false
  function restoreLink() {
    if (!location.hash.startsWith(sharedPrefix)) return
    const shared = readDraft(location.hash)
    if (!shared) {
      notify(
        zh.value
          ? '分享链接不完整，已保留当前内容。'
          : 'Incomplete shared link. Your current draft is unchanged.',
      )
      return
    }
    restoring = true
    css.value = shared.css
    options.value = shared.options
    preset.value = shared.sample
    width.value = shared.width
    customClass.value = shared.previewClass
    rootSize.value = shared.rootSize ?? 16
    restoring = false
  }
  watch(
    draft,
    () => {
      if (restoring || !location.hash.startsWith(sharedPrefix)) return
      // Once the draft changes the old fragment no longer describes this page.
      history.replaceState(history.state, '', location.pathname + location.search)
    },
    { flush: 'sync' },
  )
  watch(
    [css, options],
    () => {
      invalidate()
      timer = setTimeout(run, 180)
    },
    { flush: 'sync' },
  )

  function download() {
    if (unavailable.value || output.value === null) return
    const url = URL.createObjectURL(new Blob([output.value], { type: 'text/css;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'adaptive.css'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function importFile(file?: File) {
    if (!file) return
    if (!validFile(file)) {
      notify(zh.value ? '请选择不超过 512 KB 的 CSS 文件。' : 'Choose a .css file up to 512 KB.')
      return
    }
    const previous = css.value
    try {
      const value = await file.text()
      if (css.value !== previous) return
      css.value = value
      notify(zh.value ? `已导入 ${file.name}` : `Imported ${file.name}`)
    } catch {
      notify(zh.value ? '无法读取文件。' : 'Could not read this file.')
    }
  }
  onMounted(() => {
    restoreLink()
    window.addEventListener('hashchange', restoreLink)
    run()
  })
  onBeforeUnmount(() => {
    remember(draft.value)
    window.removeEventListener('hashchange', restoreLink)
    outputCopy.dispose()
    clearTimeout(timer)
    clearTimeout(noticeTimeout)
    clearTimeout(copyTimeout)
    task.stop()
  })

  return {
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
    copy: () => outputCopy.copy(output.value, unavailable.value),
  }
}
