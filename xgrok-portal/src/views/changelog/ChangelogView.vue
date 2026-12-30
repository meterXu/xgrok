<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useHead } from '@unhead/vue'
import MarkdownIt from 'markdown-it'
import { RELEASES_URL, versionList } from '@/api'
import type { VersionReleaseType } from '@/libs/types'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiTag from '@/components/ui/UiTag.vue'

useHead({
  title: '更新日志 - XGROK',
  meta: [
    {
      name: 'description',
      content: '查看 XGROK 历史版本迭代记录、新特性发布与问题修复日志。'
    }
  ]
})

const md = new MarkdownIt({ html: false, linkify: true, breaks: true })
const releases = ref<VersionReleaseType[]>([])
const loading = ref(true)
const loadError = ref(false)

function formatDate(dateStr?: string) {
  if (!dateStr) return ''
  return dateStr.slice(0, 10)
}

function renderBody(body?: string) {
  if (!body) return '<p>暂无详细变更说明。</p>'
  return md.render(body)
}

async function fetchReleases() {
  loading.value = true
  loadError.value = false
  try {
    releases.value = await versionList()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchReleases()
})
</script>

<template>
  <section class="py-12 md:py-16">
    <div class="portal-container max-w-4xl space-y-8">
      <div class="text-center space-y-3">
        <UiTag theme="primary" size="small">CHANGELOG</UiTag>
        <h1 class="text-3xl sm:text-4xl font-bold m-0 text-[var(--portal-text-primary)]">
          版本更新日志
        </h1>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          持续迭代优化穿透体验、安全性与跨平台稳定性。
        </p>
      </div>

      <div v-if="loading" class="space-y-5">
        <div v-for="n in 3" :key="n" class="ui-card p-6 space-y-3">
          <div class="h-6 w-36 ui-skeleton" />
          <div class="h-4 w-full ui-skeleton" />
          <div class="h-4 w-4/5 ui-skeleton" />
        </div>
      </div>

      <div v-else-if="loadError" class="space-y-4 text-center">
        <UiAlert type="warning" title="更新日志加载失败">
          无法从后端获取版本历史，你可以点击重试或直接前往 GitHub Releases 查阅完整发布记录。
        </UiAlert>
        <div class="flex justify-center gap-3">
          <UiButton theme="primary" @click="fetchReleases">重新加载</UiButton>
          <a :href="RELEASES_URL" target="_blank" rel="noopener" class="no-underline">
            <UiButton variant="outline">前往 GitHub Releases</UiButton>
          </a>
        </div>
      </div>

      <div v-else-if="releases.length === 0" class="py-8 text-center space-y-4">
        <UiEmpty description="暂无版本发布记录。" />
        <a :href="RELEASES_URL" target="_blank" rel="noopener" class="no-underline">
          <UiButton variant="outline">查看 GitHub Releases</UiButton>
        </a>
      </div>

      <div v-else class="relative pl-6 sm:pl-8 space-y-6 before:content-[''] before:absolute before:left-2 sm:before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-[var(--portal-border)]">
        <div
          v-for="(item, index) in releases"
          :key="item.tag_name"
          class="relative"
        >
          <span
            class="absolute -left-[21px] sm:-left-[27px] top-6 w-3 h-3 rounded-full border-2 border-[var(--portal-bg-canvas)]"
            :class="index === 0 ? 'bg-[var(--portal-primary)] shadow-[0_0_0_4px_var(--portal-primary-soft)]' : 'bg-[var(--portal-text-muted)]'"
          />
          <div class="ui-card p-5 sm:p-6" :class="index === 0 ? 'ui-card-active' : ''">
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--portal-border)]">
              <div class="flex items-center gap-2.5">
                <h2 class="font-mono-code text-xl font-bold m-0 text-[var(--portal-primary)]">{{ item.tag_name }}</h2>
                <UiTag v-if="index === 0" theme="primary" variant="solid" size="small">LATEST</UiTag>
              </div>
              <span class="font-mono-code text-xs text-[var(--portal-text-muted)]">
                {{ formatDate(item.published_at || item.created_at) }}
              </span>
            </div>
            <div class="markdown-body" v-html="renderBody(item.body)" />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
