<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { X } from '@lucide/vue'
import { useNavigation } from './navigation'

defineProps<{ title: string; wide?: boolean }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const { zh } = useNavigation()
async function open() {
  await nextTick()
  dialog.value?.showModal()
}
function close() {
  dialog.value?.close()
}
defineExpose({ open, close })
</script>

<template>
  <dialog
    ref="dialog"
    class="matrix-modal"
    :class="{ wide }"
    :aria-label="title"
    @click.self="close"
    @close="emit('close')"
  >
    <div class="modal-inner">
      <header>
        <h2>{{ title }}</h2>
        <button
          type="button"
          class="icon-button"
          :aria-label="zh ? '关闭' : 'Close'"
          @click="close"
        >
          <X :size="20" />
        </button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<style>
.matrix-modal {
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-divider);
  border-radius: 24px;
  padding: 0;
  margin: auto;
  width: min(480px, calc(100vi - 28px));
  max-block-size: calc(100dvh - 40px);
  box-shadow: var(--menu-shadow);
  overscroll-behavior: contain;
}
.matrix-modal.wide {
  width: min(1060px, calc(100vi - 28px));
}
.modal-inner {
  padding: 18px 22px 22px;
}
.modal-inner > header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-block-end: 14px;
}
.modal-inner > header h2 {
  font-size: 18px;
  line-height: 1.4;
  font-weight: 600;
}
.modal-inner > header .icon-button {
  margin-inline-end: -8px;
}
.modal-inner > p {
  color: var(--vp-c-text-2);
  line-height: 1.6;
  margin-block-end: 16px;
}
.modal-inner .matrix-code .cm-gutters {
  background: var(--vp-c-bg-elv);
}
.modal-inner > .matrix-code {
  height: min(68dvh, 820px);
}
.modal-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
  align-items: center;
  margin-block-start: 18px;
}
.matrix-app .solid-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  color: var(--vp-c-bg);
  background: var(--vp-c-text-1);
  min-block-size: 38px;
  border-radius: 24px;
  padding: 8px 16px;
  line-height: 1.4;
  font-size: 14px;
  font-weight: 500;
}
.solid-action:hover {
  opacity: 0.85;
}
</style>
