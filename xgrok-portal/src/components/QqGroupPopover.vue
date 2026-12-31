<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { detailAssets, ISSUES_URL } from '@/api'
import UiPopover from './ui/UiPopover.vue'
import AppIcon from './AppIcon.vue'

withDefaults(defineProps<{
  label?: string
  placement?: 'top' | 'bottom'
}>(), {
  label: '',
  placement: 'bottom'
})

const qrPath = ref('')
const loading = ref(false)
const imgError = ref(false)

onMounted(() => {
  loadQqGroupQr()
})

async function loadQqGroupQr() {
  if (import.meta.env.SSR) return
  loading.value = true
  try {
    const path = await fetchQqGroupQrOnce()
    qrPath.value = path
  } finally {
    loading.value = false
  }
}
</script>

<script lang="ts">
let cachedQrPromise: Promise<string> | null = null

function fetchQqGroupQrOnce(): Promise<string> {
  if (!cachedQrPromise) {
    cachedQrPromise = detailAssets('qq_group_qr')
      .then((res) => res?.data?.path || '')
  }
  return cachedQrPromise
}
</script>

<template>
  <UiPopover :placement="placement">
    <button
      type="button"
      class="inline-flex items-center gap-1.5 cursor-pointer bg-transparent border-0 px-2 py-1.5 rounded-lg text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] hover:bg-[var(--portal-bg-elevated)] transition-colors"
      aria-label="加入 QQ 交流群"
      title="加入 QQ 交流群"
    >
      <AppIcon name="qq" :size="18" />
      <span v-if="label" class="text-sm font-medium">{{ label }}</span>
    </button>
    <template #content>
      <div class="w-48 p-1.5 text-center">
        <div class="text-xs font-semibold text-[var(--portal-primary)] mb-2">
          XGROK 官方 QQ 交流群
        </div>
        <div
          v-if="loading && !qrPath"
          class="w-full aspect-square rounded-lg ui-skeleton mb-2"
        />
        <div
          v-else-if="qrPath && !imgError"
          class="bg-white p-1.5 rounded-lg border border-[var(--portal-border)] mb-2"
        >
          <img
            :src="qrPath"
            alt="XGROK QQ 交流群二维码"
            class="w-full aspect-square object-contain block rounded"
            @error="imgError = true"
          />
        </div>
        <div
          v-else
          class="w-full aspect-square rounded-lg border border-dashed border-[var(--portal-border-hover)] bg-[var(--portal-bg-elevated)] flex flex-col items-center justify-center p-3 mb-2"
        >
          <AppIcon name="qq" :size="32" class="text-[var(--portal-primary)] mb-2" />
          <span class="text-xs font-medium text-[var(--portal-text-primary)]">暂未获取到二维码</span>
          <span class="text-[11px] text-[var(--portal-text-muted)] mt-1">请稍后刷新重试</span>
        </div>
        <div class="text-xs text-[var(--portal-text-secondary)]">
          扫码入群交流，或前往
          <a
            :href="ISSUES_URL"
            target="_blank"
            rel="noopener"
            class="text-[var(--portal-primary)] underline"
          >
            GitHub Issues
          </a>
        </div>
      </div>
    </template>
  </UiPopover>
</template>
