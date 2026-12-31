<script setup lang="ts">
import { useHead } from '@unhead/vue'
import {
  enterpriseAdvantages,
  enterpriseCompareRows,
  enterprisePackages
} from '@/libs/data/enterprise'
import UiButton from '@/components/ui/UiButton.vue'
import UiTag from '@/components/ui/UiTag.vue'
import AppIcon from '@/components/AppIcon.vue'
import EnterpriseHeroIllustration from './module/EnterpriseHeroIllustration.vue'
import EnterpriseScenarios from './module/EnterpriseScenarios.vue'
import EnterpriseContactCard from './module/EnterpriseContactCard.vue'

useHead({
  title: '企业私有化部署方案 - XGROK',
  meta: [
    {
      name: 'description',
      content: 'XGROK 企业私有化部署方案：数据 100% 自主可控、独享带宽与企业泛域名、完整交付可视化管理后台，Docker 一键落地。'
    }
  ]
})

function scrollToSection(id: string) {
  if (import.meta.env.SSR) return
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <div>
    <!-- 企业 Hero -->
    <section class="pt-12 pb-14 md:pt-16 md:pb-16">
      <div class="portal-container">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div class="lg:col-span-6 space-y-5">
            <UiTag theme="warning" size="small">ENTERPRISE · 私有化部署</UiTag>
            <h1 class="text-3xl sm:text-4xl lg:text-[44px] font-bold leading-tight tracking-tight m-0 text-[var(--portal-text-primary)]">
              把 XGROK 装进企业自己的<span class="text-[var(--portal-primary)]">机房与云端</span>
            </h1>
            <p class="text-base text-[var(--portal-text-secondary)] leading-relaxed m-0">
              面向对数据安全、带宽独享与内网合规有严格要求的企业研发及运维团队。提供服务端控制面、可视化管理后台与私有穿透节点全套容器化交付，让内网互联彻底自主可控。
            </p>
            <div class="flex flex-wrap gap-3 pt-2">
              <UiButton theme="primary" size="large" @click="scrollToSection('contact')">
                <AppIcon name="mail" :size="16" />
                <span>获取私有化方案与报价</span>
              </UiButton>
              <UiButton variant="outline" size="large" @click="scrollToSection('packages')">
                <span>了解交付模式</span>
              </UiButton>
            </div>
          </div>
          <div class="lg:col-span-6">
            <EnterpriseHeroIllustration />
          </div>
        </div>
      </div>
    </section>

    <!-- 4 大核心优势 -->
    <section class="py-12">
      <div class="portal-container">
        <div class="text-center max-w-2xl mx-auto mb-10">
          <UiTag theme="primary" size="small">WHY PRIVATE DEPLOYMENT</UiTag>
          <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
            为什么企业选择私有化部署？
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div
            v-for="item in enterpriseAdvantages"
            :key="item.key"
            class="ui-card ui-card-hover p-6 space-y-3"
          >
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-lg font-semibold m-0 text-[var(--portal-text-primary)]">{{ item.title }}</h3>
              <UiTag theme="primary" size="small">{{ item.badge }}</UiTag>
            </div>
            <p class="text-sm text-[var(--portal-text-secondary)] m-0 leading-relaxed">
              {{ item.description }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- 3 大场景现代矢量插画 -->
    <EnterpriseScenarios />

    <!-- 公私对比矩阵 -->
    <section class="py-14">
      <div class="portal-container">
        <div class="text-center max-w-2xl mx-auto mb-8">
          <UiTag theme="primary" size="small">COMPARISON</UiTag>
          <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
            公共云版本 vs 企业私有化版本
          </h2>
        </div>

        <div class="ui-card overflow-x-auto">
          <table class="w-full border-collapse text-sm">
            <thead>
              <tr class="bg-[var(--portal-bg-elevated)] border-b border-[var(--portal-border)]">
                <th class="font-semibold text-left p-4 text-[var(--portal-text-primary)]">对比维度</th>
                <th class="font-semibold text-left p-4 text-[var(--portal-text-secondary)]">公共版（个人使用）</th>
                <th class="font-semibold text-left p-4 text-[var(--portal-primary)]">企业私有化部署</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in enterpriseCompareRows"
                :key="row.dimension"
                class="border-b border-[var(--portal-border)] last:border-b-0"
              >
                <td class="font-semibold p-4 text-[var(--portal-text-primary)] whitespace-nowrap">{{ row.dimension }}</td>
                <td class="p-4 text-[var(--portal-text-secondary)]">{{ row.publicPlan }}</td>
                <td class="p-4 text-[var(--portal-text-primary)] bg-[var(--portal-primary-soft)] font-medium">
                  {{ row.enterprisePlan }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- 交付模式 -->
    <section id="packages" class="py-14 scroll-mt-20">
      <div class="portal-container">
        <div class="text-center max-w-2xl mx-auto mb-10">
          <UiTag theme="primary" size="small">DELIVERY EDITIONS</UiTag>
          <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
            灵活的私有化交付模式
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
          <div
            v-for="(pkg, idx) in enterprisePackages"
            :key="pkg.name"
            class="ui-card p-7 flex flex-col justify-between gap-6"
            :class="idx === 1 ? 'ui-card-active' : 'ui-card-hover'"
          >
            <div class="space-y-4">
              <div class="flex items-center justify-between gap-2">
                <h3 class="text-xl font-bold m-0 text-[var(--portal-text-primary)]">{{ pkg.name }}</h3>
                <UiTag :theme="idx === 1 ? 'warning' : 'primary'" size="small">{{ pkg.tag }}</UiTag>
              </div>
              <p class="text-sm text-[var(--portal-text-secondary)] m-0 leading-relaxed">{{ pkg.summary }}</p>
              <ul class="list-none p-0 m-0 space-y-2.5 text-sm text-[var(--portal-text-secondary)] pt-2">
                <li v-for="feat in pkg.features" :key="feat" class="flex items-start gap-2">
                  <AppIcon name="check" :size="15" class="text-[var(--portal-primary)] mt-1 shrink-0" />
                  <span>{{ feat }}</span>
                </li>
              </ul>
            </div>
            <UiButton
              :theme="idx === 1 ? 'primary' : 'default'"
              :variant="idx === 1 ? 'solid' : 'outline'"
              block
              @click="scrollToSection('contact')"
            >
              {{ pkg.name }}
            </UiButton>
          </div>
        </div>
      </div>
    </section>

    <!-- 邮箱联系咨询 -->
    <EnterpriseContactCard />
  </div>
</template>
