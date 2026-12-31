<script setup lang="ts">
import { featureList } from '@/libs/data/features'
import UiTag from '@/components/ui/UiTag.vue'
import AppIcon from '@/components/AppIcon.vue'
</script>

<template>
  <section id="features" class="py-16 scroll-mt-20">
    <div class="portal-container">
      <div class="text-center max-w-2xl mx-auto mb-10">
        <UiTag theme="primary" size="small">CORE CAPABILITIES</UiTag>
        <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
          为开发者与极客打造的核心能力
        </h2>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          从本地 Web 调试、数据库远程访问到企业级 STCP 加密点对点通信，一个客户端全部搞定。
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <div
          v-for="item in featureList"
          :key="item.key"
          class="ui-card ui-card-hover p-6 flex flex-col justify-between gap-4"
        >
          <div class="space-y-3">
            <div class="w-11 h-11 rounded-xl border border-[var(--portal-primary)]/30 bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] flex items-center justify-center">
              <AppIcon :name="item.icon" :size="20" />
            </div>
            <h3 class="text-lg font-semibold m-0 text-[var(--portal-text-primary)]">
              {{ item.title }}
            </h3>
            <p class="text-sm text-[var(--portal-text-secondary)] m-0 leading-relaxed">
              {{ item.description }}
            </p>
          </div>
          <div class="flex flex-wrap gap-2 pt-2">
            <UiTag
              v-for="tag in item.tags"
              :key="tag"
              variant="outline"
              size="small"
            >
              {{ tag }}
            </UiTag>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
