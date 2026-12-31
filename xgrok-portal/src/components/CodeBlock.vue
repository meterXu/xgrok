<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCopy } from '@/libs/hooks/useCopy'
import AppIcon from './AppIcon.vue'

export interface CodeTabItem {
  key: string
  label: string
  code: string
}

const props = defineProps<{
  tabs: CodeTabItem[]
  title?: string
}>()

const activeKey = ref(props.tabs[0]?.key || '')
const { copiedKey, copyText } = useCopy()

const currentTab = computed(() => {
  return props.tabs.find(item => item.key === activeKey.value) || props.tabs[0]
})

function onCopy() {
  if (!currentTab.value) return
  copyText(currentTab.value.code, currentTab.value.key, '命令配置已复制到剪贴板！')
}
</script>

<template>
  <div class="rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-code)] overflow-hidden shadow-lg">
    <div class="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-[#1e2024] border-b border-white/10 flex-wrap">
      <div class="flex items-center gap-2">
        <span class="w-2.5 h-2.5 rounded-full bg-[#ff5f56] inline-block" />
        <span class="w-2.5 h-2.5 rounded-full bg-[#ffbd2e] inline-block" />
        <span class="w-2.5 h-2.5 rounded-full bg-[#27c93f] inline-block" />
        <span v-if="title" class="text-xs text-[#9ca3af] ml-2 font-medium">{{ title }}</span>
      </div>
      <div class="flex items-center gap-1.5">
        <template v-if="tabs.length > 1">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            class="text-xs px-2.5 py-1 rounded-md border cursor-pointer transition-colors font-mono-code"
            :class="activeKey === tab.key
              ? 'border-[var(--portal-primary)]/40 bg-[var(--portal-primary-soft)] text-[var(--portal-primary)]'
              : 'border-transparent text-[#86929a] hover:text-white bg-transparent'"
            @click="activeKey = tab.key"
          >
            {{ tab.label }}
          </button>
        </template>
        <button
          type="button"
          class="text-xs px-2.5 py-1 rounded-md border border-white/15 bg-white/5 text-[#ebeef2] hover:border-[var(--portal-primary)] hover:text-[var(--portal-primary)] cursor-pointer inline-flex items-center gap-1 ml-1 transition-colors"
          @click="onCopy"
        >
          <AppIcon :name="copiedKey === currentTab?.key ? 'check' : 'copy'" :size="13" />
          <span>{{ copiedKey === currentTab?.key ? '已复制' : '复制' }}</span>
        </button>
      </div>
    </div>
    <pre class="m-0 p-4 overflow-x-auto text-[13px] leading-6 text-[#ebeef2] font-mono-code"><code>{{ currentTab?.code }}</code></pre>
  </div>
</template>
