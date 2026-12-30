<script setup lang="ts">
withDefaults(defineProps<{
  description?: string
}>(), {
  description: '暂无数据'
})
</script>

<template>
  <div class="py-10 flex flex-col items-center justify-center text-center gap-3">
    <div class="w-12 h-12 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-elevated)] flex items-center justify-center text-[var(--portal-text-muted)]">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 14h5l2 2h4l2-2h5" />
      </svg>
    </div>
    <p class="text-sm text-[var(--portal-text-muted)] m-0">{{ description }}</p>
  </div>
</template>
