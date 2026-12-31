<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import MarkdownIt from 'markdown-it'
import {
  findDocBySlug,
  guideDocItems,
  legalDocItems,
  troubleshootDocItems
} from '@/libs/data/docsNav'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'

const route = useRoute()
const md = new MarkdownIt({ html: false, linkify: true, breaks: true })

const currentSlug = computed(() => {
  const param = route.params.slug
  return typeof param === 'string' && param ? param : 'quick-start'
})

const currentDoc = computed(() => findDocBySlug(currentSlug.value))

const renderedHtml = computed(() => {
  if (!currentDoc.value) return ''
  return md.render(currentDoc.value.content)
})

useHead({
  title: computed(() => currentDoc.value ? `${currentDoc.value.title} - XGROK 文档` : '帮助文档 - XGROK'),
  meta: [
    {
      name: 'description',
      content: computed(() => currentDoc.value?.description || 'XGROK 官方使用文档与安装排障指南。')
    }
  ]
})
</script>

<template>
  <section class="py-10 md:py-12">
    <div class="portal-container">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <aside class="lg:col-span-3 ui-card p-4 space-y-5 lg:sticky lg:top-20">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-[var(--portal-primary)] mb-2 px-2.5">入门指南</div>
            <ul class="list-none p-0 m-0 space-y-1">
              <li v-for="item in guideDocItems" :key="item.slug">
                <RouterLink
                  :to="item.routePath"
                  class="block px-2.5 py-2 text-sm rounded-lg no-underline transition-colors"
                  :class="currentSlug === item.slug
                    ? 'bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] font-semibold'
                    : 'text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)] hover:bg-[var(--portal-bg-elevated)]'"
                >
                  {{ item.title }}
                </RouterLink>
              </li>
            </ul>
          </div>

          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-[var(--portal-accent-yellow)] mb-2 px-2.5">安装与启动排障</div>
            <ul class="list-none p-0 m-0 space-y-1">
              <li v-for="item in troubleshootDocItems" :key="item.slug">
                <RouterLink
                  :to="item.routePath"
                  class="block px-2.5 py-2 text-sm rounded-lg no-underline transition-colors"
                  :class="currentSlug === item.slug
                    ? 'bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] font-semibold'
                    : 'text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)] hover:bg-[var(--portal-bg-elevated)]'"
                >
                  {{ item.title }}
                </RouterLink>
              </li>
            </ul>
          </div>

          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-[var(--portal-text-muted)] mb-2 px-2.5">法律与协议</div>
            <ul class="list-none p-0 m-0 space-y-1">
              <li v-for="item in legalDocItems" :key="item.slug">
                <RouterLink
                  :to="item.routePath"
                  class="block px-2.5 py-2 text-sm rounded-lg no-underline text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] hover:bg-[var(--portal-bg-elevated)] transition-colors"
                >
                  {{ item.title }}
                </RouterLink>
              </li>
            </ul>
          </div>
        </aside>

        <article class="lg:col-span-9 ui-card p-6 sm:p-8 min-h-[480px]">
          <template v-if="currentDoc">
            <div class="markdown-body" v-html="renderedHtml" />
          </template>
          <div v-else class="py-12 text-center space-y-4">
            <UiEmpty description="未找到对应的文档页面。" />
            <RouterLink to="/docs/quick-start" class="no-underline">
              <UiButton theme="primary">返回快速入门</UiButton>
            </RouterLink>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
