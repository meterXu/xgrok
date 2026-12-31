<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  theme?: 'primary' | 'warning' | 'danger' | 'info' | 'neutral'
  variant?: 'soft' | 'outline' | 'solid'
  size?: 'small' | 'medium'
}>(), {
  theme: 'neutral',
  variant: 'soft',
  size: 'small'
})

const colorClass = computed(() => {
  if (props.variant === 'solid') {
    if (props.theme === 'primary') return 'bg-[var(--portal-primary)] text-[#0f1a14] border-transparent font-semibold'
    if (props.theme === 'warning') return 'bg-[var(--portal-accent-amber)] text-white border-transparent font-semibold'
    return 'bg-[var(--portal-bg-elevated)] text-[var(--portal-text-primary)] border-transparent'
  }
  if (props.variant === 'outline') {
    if (props.theme === 'primary') return 'border-[var(--portal-primary)]/40 text-[var(--portal-primary)] bg-transparent'
    if (props.theme === 'warning') return 'border-[var(--portal-accent-amber)]/40 text-[var(--portal-accent-amber)] bg-transparent'
    if (props.theme === 'danger') return 'border-[var(--portal-danger)]/40 text-[var(--portal-danger)] bg-transparent'
    return 'border-[var(--portal-border)] text-[var(--portal-text-secondary)] bg-transparent'
  }
  if (props.theme === 'primary') return 'bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] border-[var(--portal-primary)]/25'
  if (props.theme === 'warning') return 'bg-[rgba(252,106,7,0.12)] text-[var(--portal-accent-amber)] border-[rgba(252,106,7,0.28)]'
  if (props.theme === 'danger') return 'bg-[rgba(245,108,108,0.12)] text-[var(--portal-danger)] border-[rgba(245,108,108,0.28)]'
  if (props.theme === 'info') return 'bg-[rgba(64,158,255,0.12)] text-[var(--portal-info)] border-[rgba(64,158,255,0.28)]'
  return 'bg-[var(--portal-bg-elevated)] text-[var(--portal-text-secondary)] border-[var(--portal-border)]'
})
</script>

<template>
  <span
    class="inline-flex items-center gap-1 border rounded-md font-medium leading-none whitespace-nowrap"
    :class="[
      colorClass,
      size === 'small' ? 'text-xs px-2 py-1' : 'text-xs px-2.5 py-1.5'
    ]"
  >
    <slot />
  </span>
</template>
