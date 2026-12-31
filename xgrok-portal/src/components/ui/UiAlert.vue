<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  type?: 'warning' | 'info' | 'danger' | 'success'
  title?: string
}>(), {
  type: 'info',
  title: ''
})

const styleClass = computed(() => {
  if (props.type === 'warning') {
    return 'border-[rgba(245,184,65,0.35)] bg-[rgba(245,184,65,0.08)] text-[var(--portal-text-primary)]'
  }
  if (props.type === 'danger') {
    return 'border-[rgba(245,108,108,0.35)] bg-[rgba(245,108,108,0.08)] text-[var(--portal-text-primary)]'
  }
  if (props.type === 'success') {
    return 'border-[rgba(55,209,138,0.35)] bg-[var(--portal-primary-soft)] text-[var(--portal-text-primary)]'
  }
  return 'border-[rgba(64,158,255,0.35)] bg-[rgba(64,158,255,0.08)] text-[var(--portal-text-primary)]'
})

const titleColorClass = computed(() => {
  if (props.type === 'warning') return 'text-[var(--portal-accent-yellow)]'
  if (props.type === 'danger') return 'text-[var(--portal-danger)]'
  if (props.type === 'success') return 'text-[var(--portal-primary)]'
  return 'text-[var(--portal-info)]'
})
</script>

<template>
  <div class="rounded-xl border px-4 py-3.5 text-left" :class="styleClass">
    <div v-if="title" class="text-sm font-semibold mb-1" :class="titleColorClass">
      {{ title }}
    </div>
    <div class="text-sm text-[var(--portal-text-secondary)] leading-relaxed">
      <slot />
    </div>
  </div>
</template>
