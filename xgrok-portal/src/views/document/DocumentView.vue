<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import MarkdownIt from 'markdown-it'
import { findDocBySlug, legalDocItems } from '@/libs/data/docsNav'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'

const route = useRoute()
const md = new MarkdownIt({ html: false, linkify: true, breaks: true })

const docType = computed(() => {
  const param = route.params.type
  return typeof param === 'string' ? param : ''
})

const currentDoc = computed(() => {
  const doc = findDocBySlug(docType.value)
  return doc && doc.category === 'legal' ? doc : undefined
})

const renderedHtml = computed(() => {
  if (!currentDoc.value) return ''
  return md.render(currentDoc.value.content)
})

useHead({
  title: computed(() => currentDoc.value ? `${currentDoc.value.title} - XGROK` : '协议文档 - XGROK'),
  meta: [
    {
      name: 'description',
      content: computed(() => currentDoc.value?.description || 'XGROK 服务条款、隐私策略与捐赠协议。')
    }
  ]
})
</script>

<template>
  <section class="py-10 md:py-12">
    <div class="portal-container max-w-4xl space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="inline-flex flex-wrap gap-1.5 p-1 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-surface)]">
          <RouterLink
            v-for="item in legalDocItems"
            :key="item.slug"
            :to="item.routePath"
            class="text-xs font-medium px-3 py-1.5 rounded-lg no-underline transition-colors"
            :class="docType === item.slug
              ? 'bg-[var(--portal-primary)] text-[#0f1a14] font-semibold'
              : 'text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)]'"
          >
            {{ item.title }}
          </RouterLink>
        </div>
        <RouterLink to="/" class="text-xs font-medium text-[var(--portal-primary)] no-underline hover:underline">
          ← 返回首页
        </RouterLink>
      </div>

      <article class="ui-card p-6 sm:p-8 min-h-[420px]">
        <template v-if="currentDoc">
          <div class="markdown-body" v-html="renderedHtml" />
        </template>
        <div v-else class="py-12 text-center space-y-4">
          <UiEmpty description="未找到对应的协议文档。" />
          <RouterLink to="/" class="no-underline">
            <UiButton theme="primary">返回首页</UiButton>
          </RouterLink>
        </div>
      </article>
    </div>
  </section>
</template>
