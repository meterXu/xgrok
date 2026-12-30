<script setup lang="ts">
import { ref } from 'vue'

withDefaults(defineProps<{
  placement?: 'top' | 'bottom'
}>(), {
  placement: 'bottom'
})

const open = ref(false)
let closeTimer: ReturnType<typeof setTimeout> | null = null

function onEnter() {
  if (closeTimer) clearTimeout(closeTimer)
  open.value = true
}

function onLeave() {
  closeTimer = setTimeout(() => {
    open.value = false
  }, 140)
}

function onToggle() {
  open.value = !open.value
}
</script>

<template>
  <div
    class="relative inline-flex items-center"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
  >
    <div @click="onToggle">
      <slot />
    </div>
    <div
      v-if="open"
      class="absolute left-1/2 -translate-x-1/2 z-50 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-card)] shadow-2xl p-2"
      :class="placement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'"
      @mouseenter="onEnter"
      @mouseleave="onLeave"
    >
      <slot name="content" />
    </div>
  </div>
</template>
