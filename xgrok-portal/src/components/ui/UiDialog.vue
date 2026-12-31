<script setup lang="ts">
import { onBeforeUnmount, watch } from 'vue'

const visible = defineModel<boolean>('visible', { default: false })
const props = withDefaults(defineProps<{
  title?: string
  maxWidth?: string
}>(), {
  title: '',
  maxWidth: '540px'
})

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
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
      @click.self="close"
    >
      <div
        class="w-full rounded-2xl border border-[var(--portal-border)] bg-[var(--portal-bg-card)] shadow-2xl overflow-hidden"
        :style="{ maxWidth: props.maxWidth }"
        role="dialog"
        aria-modal="true"
      >
        <div class="flex items-center justify-between px-5 py-3.5 border-b border-[var(--portal-border)] bg-[var(--portal-bg-surface)]">
          <h3 class="text-base font-semibold m-0 text-[var(--portal-text-primary)]">{{ title }}</h3>
          <button
            type="button"
            aria-label="关闭弹窗"
            class="w-8 h-8 rounded-lg flex items-center justify-center bg-transparent border-0 text-[var(--portal-text-muted)] hover:text-[var(--portal-text-primary)] hover:bg-[var(--portal-bg-elevated)] cursor-pointer transition-colors"
            @click="close"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
        <div class="p-5 max-h-[80vh] overflow-y-auto">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
