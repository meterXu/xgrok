<script setup lang="ts">
import { ref } from 'vue'
import { faqList } from '@/libs/data/faq'
import { useCopy } from '@/libs/hooks/useCopy'
import UiTag from '@/components/ui/UiTag.vue'
import AppIcon from '@/components/AppIcon.vue'

const openId = ref<string>('mac-damaged')
const { copiedKey, copyText } = useCopy()

function onToggle(id: string) {
  openId.value = openId.value === id ? '' : id
}
</script>

<template>
  <section id="faq" class="py-16 scroll-mt-20">
    <div class="portal-container max-w-4xl">
      <div class="text-center max-w-2xl mx-auto mb-10">
        <UiTag theme="primary" size="small">FAQ &amp; TROUBLESHOOTING</UiTag>
        <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
          常见问题与安装排障
        </h2>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          整理了 macOS 与 Windows 初次安装时最高频的拦截提示及一键解决方案。
        </p>
      </div>

      <div class="space-y-3">
        <div
          v-for="item in faqList"
          :key="item.id"
          class="ui-card overflow-hidden"
          :class="openId === item.id ? 'border-[var(--portal-primary)]/50' : ''"
        >
          <button
            type="button"
            class="w-full px-5 py-4 flex items-center justify-between gap-4 text-left bg-transparent border-0 cursor-pointer text-[var(--portal-text-primary)] hover:text-[var(--portal-primary)] transition-colors"
            @click="onToggle(item.id)"
          >
            <span class="text-sm sm:text-base font-semibold">{{ item.question }}</span>
            <AppIcon
              name="chevron-down"
              :size="18"
              class="shrink-0 text-[var(--portal-text-muted)] transition-transform duration-200"
              :class="openId === item.id ? 'rotate-180 text-[var(--portal-primary)]' : ''"
            />
          </button>

          <div
            v-if="openId === item.id"
            class="px-5 pb-5 pt-1 border-t border-[var(--portal-border)] space-y-3 text-sm text-[var(--portal-text-secondary)] leading-relaxed"
          >
            <p class="m-0 pt-2">{{ item.answer }}</p>
            <div
              v-if="item.command"
              class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--portal-bg-code)] border border-[var(--portal-border)] rounded-lg px-3.5 py-2.5"
            >
              <code class="font-mono-code text-xs text-[#37d18a] break-all">{{ item.command }}</code>
              <button
                type="button"
                class="text-xs font-medium px-2.5 py-1 rounded-md border border-white/15 bg-white/5 text-[#ebeef2] hover:border-[var(--portal-primary)] hover:text-[var(--portal-primary)] cursor-pointer shrink-0 inline-flex items-center gap-1 self-start sm:self-auto"
                @click="copyText(item.command, item.id)"
              >
                <AppIcon :name="copiedKey === item.id ? 'check' : 'copy'" :size="13" />
                <span>{{ copiedKey === item.id ? '已复制' : '复制命令' }}</span>
              </button>
            </div>
            <div v-if="item.docPath">
              <RouterLink :to="item.docPath" class="text-xs font-medium text-[var(--portal-primary)] no-underline hover:underline">
                查看完整图文详解 →
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
