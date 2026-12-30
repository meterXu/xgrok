<script setup lang="ts">
import { useToast } from '@/libs/hooks/useToast'

const { toasts } = useToast()
</script>

<template>
  <div class="fixed top-20 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
    <div
      v-for="item in toasts"
      :key="item.id"
      class="pointer-events-auto px-4 py-2.5 rounded-lg border text-sm font-medium shadow-lg backdrop-blur-md flex items-center gap-2"
      :class="item.type === 'error'
        ? 'bg-[var(--portal-bg-card)] border-[var(--portal-danger)]/50 text-[var(--portal-danger)]'
        : 'bg-[var(--portal-bg-card)] border-[var(--portal-primary)]/50 text-[var(--portal-primary)]'"
    >
      <span class="w-2 h-2 rounded-full" :class="item.type === 'error' ? 'bg-[var(--portal-danger)]' : 'bg-[var(--portal-primary)]'" />
      <span class="text-[var(--portal-text-primary)]">{{ item.message }}</span>
    </div>
  </div>
</template>
