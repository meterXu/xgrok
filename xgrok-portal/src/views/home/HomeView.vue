<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { useRouter } from 'vue-router'
import { ISSUES_URL } from '@/api'
import UiButton from '@/components/ui/UiButton.vue'
import AppIcon from '@/components/AppIcon.vue'
import QqGroupPopover from '@/components/QqGroupPopover.vue'
import HeroSection from './module/HeroSection.vue'
import StatsStrip from './module/StatsStrip.vue'
import FeatureGrid from './module/FeatureGrid.vue'
import ClientShowcase from './module/ClientShowcase.vue'
import QuickStart from './module/QuickStart.vue'
import PricingSection from './module/PricingSection.vue'
import FaqSection from './module/FaqSection.vue'

const router = useRouter()

useHead({
  title: 'XGROK - 开源跨平台内网穿透工具',
  meta: [
    {
      name: 'description',
      content: 'XGROK 是一款开源、简单、自由的跨平台内网穿透工具，支持 HTTP/HTTPS 网页穿透、TCP/UDP 端口映射、STCP 点对点加密与企业私有化部署。'
    }
  ]
})
</script>

<template>
  <div>
    <HeroSection />
    <StatsStrip />
    <FeatureGrid />
    <ClientShowcase />
    <QuickStart />
    <PricingSection />
    <FaqSection />

    <section class="py-12">
      <div class="portal-container">
        <div class="ui-card ui-card-active p-8 sm:p-10 text-center space-y-5">
          <h2 class="text-2xl sm:text-3xl font-bold m-0 text-[var(--portal-text-primary)]">
            准备好让你的本地服务走向公网了吗？
          </h2>
          <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] max-w-xl mx-auto m-0">
            立即下载 XGROK 客户端开启免费体验，或加入社区交流群、提交 GitHub Issues 与开发者共同打磨产品。
          </p>
          <div class="flex flex-wrap items-center justify-center gap-3 pt-1">
            <UiButton theme="primary" size="large" @click="router.push('/download')">
              <AppIcon name="download" :size="16" />
              <span>立即下载 XGROK</span>
            </UiButton>
            <a :href="ISSUES_URL" target="_blank" rel="noopener" class="no-underline">
              <UiButton variant="outline" size="large">
                <AppIcon name="github" :size="16" />
                <span>GitHub Issues 反馈</span>
              </UiButton>
            </a>
            <div class="rounded-lg border border-[var(--portal-border)] bg-[var(--portal-bg-surface)] px-2 py-1">
              <QqGroupPopover label="QQ 交流群" placement="top" />
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
