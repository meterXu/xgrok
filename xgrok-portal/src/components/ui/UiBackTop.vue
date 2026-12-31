<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const visible = ref(false)

function onScroll() {
  visible.value = window.scrollY > 360
}

function onBackTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <button
    v-if="visible"
    type="button"
    aria-label="返回顶部"
    title="返回顶部"
    class="fixed right-6 bottom-6 z-40 w-10 h-10 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-card)]/90 backdrop-blur-md text-[var(--portal-text-secondary)] hover:border-[var(--portal-primary)] hover:text-[var(--portal-primary)] shadow-lg flex items-center justify-center cursor-pointer transition-all"
    @click="onBackTop"
  >
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 19V5" />
      <path d="m5 12 7-7 7 7" />
    </svg>
  </button>
</template>
