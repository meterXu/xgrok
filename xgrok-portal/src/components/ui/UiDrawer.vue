<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

const visible = defineModel<boolean>('visible', { default: false })
defineProps<{
  title?: string
}>()

function close() {
  visible.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && visible.value) {
    close()
  }
}

watch(visible, (val) => {
  if (import.meta.env.SSR || typeof document === 'undefined') return
  document.body.style.overflow = val ? 'hidden' : ''
  if (val) {
    window.addEventListener('keydown', onKeydown)
  } else {
    window.removeEventListener('keydown', onKeydown)
  }
})

onBeforeUnmount(() => {
  if (import.meta.env.SSR || typeof document === 'undefined') return
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      @click.self="close"
    >
      <div
        class="w-72 max-w-[85vw] h-full bg-[var(--portal-bg-surface)] border-l border-[var(--portal-border)] shadow-2xl flex flex-col"
        role="dialog"
        aria-modal="true"
      >
        <div class="flex items-center justify-between px-4 h-16 border-b border-[var(--portal-border)]">
          <span class="text-base font-semibold text-[var(--portal-text-primary)]">{{ title }}</span>
          <button
            type="button"
            aria-label="关闭抽屉"
            class="w-8 h-8 rounded-lg flex items-center justify-center bg-transparent border-0 text-[var(--portal-text-muted)] hover:text-[var(--portal-text-primary)] hover:bg-[var(--portal-bg-elevated)] cursor-pointer"
            @click="close"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
        <div class="flex-1 overflow-y-auto p-4">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
