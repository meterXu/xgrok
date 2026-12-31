<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTheme } from '@/libs/hooks/useTheme'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiTag from '@/components/ui/UiTag.vue'

const { theme } = useTheme()
const activeTab = ref('dashboard')
const previewVisible = ref(false)

const showcaseTabs = [
  {
    key: 'dashboard',
    label: '仪表盘总览',
    file: 'c1.webp',
    caption: '直观查看节点带宽、延迟、实时流量与 XGROK POWER 一键开关'
  },
  {
    key: 'web',
    label: '网页隧道',
    file: 'c3.webp',
    caption: '一键映射本地 HTTP/HTTPS 服务，支持自定义子域名与反向代理'
  },
  {
    key: 'service',
    label: '服务与加密隧道',
    file: 'c2.webp',
    caption: '灵活配置 TCP / UDP 端口映射与 STCP 点对点加密访问'
  },
  {
    key: 'log',
    label: '日志与流量',
    file: 'c8.webp',
    caption: '实时追踪穿透内核运行日志与隧道连接状态，排查问题一目了然'
  }
]

const currentTab = computed(() => {
  return showcaseTabs.find(t => t.key === activeTab.value) || showcaseTabs[0]
})

const currentImageSrc = computed(() => {
  const folder = theme.value === 'light' ? 'light' : 'dark'
  return `/screenshots/${folder}/${currentTab.value.file}`
})
</script>

<template>
  <section class="py-16">
    <div class="portal-container">
      <div class="text-center max-w-2xl mx-auto mb-8">
        <UiTag theme="primary" size="small">INTERFACE PREVIEW</UiTag>
        <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
          深浅双色主题，清爽直觉的客户端界面
        </h2>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          告别繁琐命令行配置文件，所有节点、隧道、日志与流量尽在可视化面板掌控（切换官网深浅色可联动预览）。
        </p>
      </div>

      <div class="flex justify-center mb-6">
        <div class="inline-flex flex-wrap justify-center gap-1 p-1 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-surface)]">
          <button
            v-for="tab in showcaseTabs"
            :key="tab.key"
            type="button"
            class="text-sm font-medium px-4 py-2 rounded-lg border-0 cursor-pointer transition-all"
            :class="activeTab === tab.key
              ? 'bg-[var(--portal-primary)] text-[#0f1a14] font-semibold shadow-sm'
              : 'bg-transparent text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)]'"
            @click="activeTab = tab.key"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <div class="max-w-4xl mx-auto ui-card overflow-hidden">
        <div class="flex items-center px-4 py-2.5 bg-[var(--portal-bg-elevated)] border-b border-[var(--portal-border)]">
          <div class="flex items-center gap-2">
            <span class="text-xs font-medium text-[var(--portal-text-secondary)] ml-2">
              XGROK — {{ currentTab.label }}
            </span>
          </div>
        </div>
        <div class="bg-[var(--portal-bg-code)] cursor-zoom-in" @click="previewVisible = true">
          <img
            :src="currentImageSrc"
            :alt="`XGROK 客户端 ${currentTab.label} 截图`"
            class="w-full h-auto block"
            loading="lazy"
          />
        </div>
        <div class="px-4 py-3 bg-[var(--portal-bg-surface)] border-t border-[var(--portal-border)] text-center text-sm text-[var(--portal-text-secondary)]">
          {{ currentTab.caption }}
        </div>
      </div>
    </div>

    <UiDialog
      v-model:visible="previewVisible"
      :title="`界面预览 — ${currentTab.label}`"
      max-width="960px"
    >
      <img
        :src="currentImageSrc"
        :alt="currentTab.label"
        class="w-full h-auto block rounded-lg border border-[var(--portal-border)]"
      />
    </UiDialog>
  </section>
</template>
