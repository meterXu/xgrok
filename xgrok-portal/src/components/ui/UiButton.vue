<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  theme?: 'primary' | 'default' | 'warning' | 'danger'
  variant?: 'solid' | 'outline' | 'ghost'
  size?: 'small' | 'medium' | 'large'
  block?: boolean
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
}>(), {
  theme: 'default',
  variant: 'solid',
  size: 'medium',
  block: false,
  disabled: false,
  type: 'button'
})

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const sizeClass = computed(() => {
  if (props.size === 'small') return 'h-8 px-3 text-xs rounded-lg gap-1.5'
  if (props.size === 'large') return 'h-11 px-5 text-sm rounded-[10px] gap-2'
  return 'h-9 px-4 text-sm rounded-lg gap-1.5'
})

const styleClass = computed(() => {
  if (props.variant === 'outline') {
    if (props.theme === 'primary') {
      return 'border border-[var(--portal-primary)] text-[var(--portal-primary)] bg-transparent hover:bg-[var(--portal-primary-soft)]'
    }
    return 'border border-[var(--portal-border)] text-[var(--portal-text-primary)] bg-[var(--portal-bg-card)] hover:border-[var(--portal-primary)] hover:text-[var(--portal-primary)]'
  }
  if (props.variant === 'ghost') {
    return 'border border-transparent text-[var(--portal-text-secondary)] bg-transparent hover:bg-[var(--portal-bg-elevated)] hover:text-[var(--portal-text-primary)]'
  }
  if (props.theme === 'primary') {
    return 'border border-transparent bg-[var(--portal-primary)] text-[#0f1a14] font-semibold hover:bg-[var(--portal-primary-hover)] shadow-[0_6px_18px_-6px_var(--portal-primary-glow)]'
  }
  if (props.theme === 'warning') {
    return 'border border-transparent bg-[var(--portal-accent-amber)] text-white font-semibold hover:opacity-90'
  }
  return 'border border-[var(--portal-border)] bg-[var(--portal-bg-elevated)] text-[var(--portal-text-primary)] hover:border-[var(--portal-border-hover)]'
})

function onClick(event: MouseEvent) {
  if (props.disabled) return
  emit('click', event)
}
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="inline-flex items-center justify-center font-medium transition-all duration-150 select-none"
    :class="[
      sizeClass,
      styleClass,
      block ? 'w-full' : '',
      disabled ? 'opacity-45 cursor-not-allowed pointer-events-none' : 'cursor-pointer active:scale-[0.98]'
    ]"
    @click="onClick"
  >
    <slot />
  </button>
</template>
