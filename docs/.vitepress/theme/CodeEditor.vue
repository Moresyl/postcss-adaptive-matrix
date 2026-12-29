<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Compartment, EditorState, EditorSelection, Transaction } from '@codemirror/state'
import { EditorView, keymap, lineNumbers, highlightSpecialChars } from '@codemirror/view'
import { history, defaultKeymap, historyKeymap } from '@codemirror/commands'
import { bracketMatching, HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { css } from '@codemirror/lang-css'
import {
  closeBrackets,
  closeBracketsKeymap,
  autocompletion,
  completionKeymap,
} from '@codemirror/autocomplete'
import { search, searchKeymap } from '@codemirror/search'
import { tags } from '@lezer/highlight'
import { useNavigation } from './navigation'

const props = defineProps<{
  modelValue: string
  label: string
  language?: 'css' | 'javascript'
  readonly?: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  run: []
  cursor: [position: [number, number]]
}>()
const host = ref<HTMLElement>()
const { zh } = useNavigation()
let editor: EditorView | undefined

const searchLabels = {
  Find: '查找',
  Replace: '替换',
  next: '下一个',
  previous: '上一个',
  all: '全选',
  'match case': '区分大小写',
  regexp: '正则表达式',
  'by word': '全字匹配',
  replace: '替换',
  'replace all': '全部替换',
  close: '关闭',
  'Go to line': '跳转到行',
  go: '跳转',
  'current match': '当前匹配项',
  'on line': '位于行',
  'replaced $ matches': '已替换 $ 个匹配项',
  'replaced match on line $': '已替换第 $ 行的匹配项',
}

const highlight = HighlightStyle.define([
  {
    tag: [tags.className, tags.tagName, tags.attributeName, tags.definition(tags.variableName)],
    color: 'var(--syntax-selector)',
  },
  {
    tag: [tags.propertyName, tags.variableName, tags.standard(tags.propertyName)],
    color: 'var(--syntax-property)',
  },
  {
    tag: [tags.keyword, tags.modifier, tags.operatorKeyword, tags.controlKeyword],
    color: 'var(--syntax-keyword)',
  },
  { tag: [tags.string, tags.regexp, tags.special(tags.string)], color: 'var(--syntax-string)' },
  {
    tag: [tags.number, tags.unit, tags.color, tags.bool, tags.null],
    color: 'var(--syntax-literal)',
  },
  {
    tag: [tags.function(tags.variableName), tags.function(tags.propertyName)],
    color: 'var(--syntax-function)',
  },
  { tag: tags.comment, color: 'var(--syntax-comment)', fontStyle: 'italic' },
])

onMounted(() => {
  const editing = [
    history(),
    bracketMatching(),
    closeBrackets(),
    autocompletion({ activateOnTyping: false }),
    keymap.of([
      {
        key: 'Mod-Enter',
        run: () => {
          emit('run')
          return true
        },
      },
      ...completionKeymap,
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...historyKeymap,
    ]),
    EditorView.updateListener.of((update) => {
      if (update.docChanged || update.selectionSet) {
        const head = update.state.selection.main.head
        const line = update.state.doc.lineAt(head)
        emit('cursor', [line.number, head - line.from + 1])
      }
      if (!update.docChanged) return
      const value = update.state.doc.toString()
      if (value !== props.modelValue) emit('update:modelValue', value)
    }),
  ]
  const language = new Compartment()
  editor = new EditorView({
    parent: host.value,
    state: EditorState.create({
      doc: props.modelValue,
      extensions: [
        language.of(props.language === 'javascript' ? [] : css()),
        syntaxHighlighting(highlight),
        highlightSpecialChars(),
        lineNumbers(),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          'aria-label': props.label,
          'aria-readonly': String(Boolean(props.readonly)),
          'aria-multiline': 'true',
          role: 'textbox',
          tabindex: '0',
          spellcheck: 'false',
          translate: 'no',
          autocapitalize: 'off',
          autocorrect: 'off',
        }),
        keymap.of(searchKeymap),
        EditorState.phrases.of(zh.value ? searchLabels : {}),
        search({ top: true }),
        props.readonly ? [EditorState.readOnly.of(true), EditorView.editable.of(false)] : editing,
      ],
    }),
  })
  if (props.language === 'javascript') {
    // The optional grammar should never block editing or loading CSS.
    void import('@codemirror/lang-javascript')
      .then(({ javascript }) => editor?.dispatch({ effects: language.reconfigure(javascript()) }))
      .catch(() => {
        /* Plain-text editing remains available offline. */
      })
  }
})

watch(
  () => props.modelValue,
  (value) => {
    if (!editor || editor.state.doc.toString() === value) return
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: value },
      selection: EditorSelection.cursor(0),
      annotations: Transaction.addToHistory.of(!props.readonly),
      effects: EditorView.scrollIntoView(0, { y: 'start' }),
    })
  },
)

function focus(line = 0) {
  if (!editor) return
  editor.focus()
  if (line > 0) {
    const position = editor.state.doc.line(Math.min(line, editor.state.doc.lines)).from
    editor.dispatch({
      selection: { anchor: position },
      effects: EditorView.scrollIntoView(position, { y: 'center' }),
    })
  }
}
defineExpose({ focus })
onBeforeUnmount(() => {
  editor?.destroy()
  editor = undefined
})
</script>

<template>
  <div ref="host" class="matrix-code" :class="{ 'is-output': readonly }"></div>
</template>

<style>
.matrix-code {
  --syntax-selector: #8a4b13;
  --syntax-property: #116391;
  --syntax-keyword: #a92964;
  --syntax-string: #057052;
  --syntax-literal: #af3652;
  --syntax-function: #7041a3;
  --syntax-comment: #657178;
  min-inline-size: 0;
  block-size: 100%;
  font-family: var(--vp-font-family-mono);
  font-size: 14px;
  line-height: 1.65;
  text-align: start;
  color: var(--vp-c-text-1);
}
.dark .matrix-code {
  --syntax-selector: #e4ca8f;
  --syntax-property: #93cdf0;
  --syntax-keyword: #ff9da4;
  --syntax-string: #8edcbe;
  --syntax-literal: #ffa29a;
  --syntax-function: #c7a9f9;
  --syntax-comment: #a5a5a5;
}
.matrix-code .cm-editor {
  block-size: 100%;
  min-inline-size: 0;
  background: none;
}
.matrix-code .cm-editor.cm-focused {
  outline: 2px solid color-mix(in srgb, var(--focus) 50%, transparent);
  outline-offset: -2px;
}
.matrix-code .cm-editor .cm-scroller {
  font: inherit;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: var(--scroll-thumb) transparent;
  overflow: auto;
  tab-size: 2;
}
.matrix-code .cm-content {
  font: inherit;
  caret-color: currentColor;
  padding-block: 15px;
  padding-inline-end: 16px;
  min-block-size: 100%;
}
.matrix-code .cm-content:focus-visible {
  outline: none;
}
.matrix-code .cm-gutters .cm-gutter .cm-gutterElement {
  color: var(--vp-c-text-3);
}
.matrix-code .cm-editor .cm-line {
  padding: 0;
}
.matrix-code.is-output .cm-content {
  user-select: text;
  cursor: text;
}
.matrix-code .cm-gutters {
  border-inline-end: 0;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-3);
  font-size: 12px;
  line-height: 23.1px;
  font-variant-numeric: tabular-nums;
}
.matrix-code .cm-lineNumbers .cm-gutterElement {
  padding-inline: 14px;
  min-inline-size: 42px;
}
.matrix-code .cm-content ::selection,
.matrix-code .cm-line::selection {
  background: rgb(75 146 235 / 26%);
}
.matrix-code .cm-editor .cm-matchingBracket {
  background: var(--surface-active);
  color: inherit;
}
.matrix-code .cm-tooltip,
.matrix-code .cm-panels {
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  font-family: var(--vp-font-family-base);
}
.matrix-code .cm-search {
  font-size: 12px;
  line-height: 1.8;
  max-block-size: 100px;
  overflow: auto;
  color: var(--vp-c-text-1);
}
.matrix-code .cm-search input[type='checkbox'] {
  appearance: auto;
  accent-color: var(--vp-c-text-1);
  margin-inline-end: 3px;
}
.matrix-code .cm-search .cm-textfield {
  color: inherit;
  background: var(--vp-c-bg);
  max-inline-size: 100%;
  border-color: var(--vp-c-divider);
  border-radius: 6px;
}
.matrix-code .cm-editor .cm-searchMatch {
  background-color: color-mix(in srgb, var(--warning) 26%, transparent);
}
.matrix-code .cm-editor .cm-searchMatch.cm-searchMatch-selected {
  background-color: color-mix(in srgb, var(--focus) 36%, transparent);
}
.matrix-code .cm-search .cm-button {
  background: var(--surface-hover);
  border: none;
  color: inherit;
  border-radius: 6px;
}
@media (max-width: 540px) {
  .matrix-code {
    font-size: 13px;
  }
  .matrix-code .cm-gutters {
    line-height: 21.45px;
  }
  .matrix-code .cm-lineNumbers .cm-gutterElement {
    padding-inline: 10px;
    min-inline-size: 32px;
  }
}
</style>
