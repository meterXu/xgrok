<script setup lang="ts">
import { ISSUES_URL } from '@/api'
import { useCopy } from '@/libs/hooks/useCopy'
import UiButton from '@/components/ui/UiButton.vue'
import AppIcon from '@/components/AppIcon.vue'
import QqGroupPopover from '@/components/QqGroupPopover.vue'

const contactEmail = (import.meta.env.VITE_APP_contactEmail || '').trim()
const { copyText } = useCopy()

function onContactNow() {
  if (contactEmail) {
    copyText(contactEmail, 'contact-email', `已复制联系邮箱：${contactEmail}`)
    if (!import.meta.env.SSR && typeof window !== 'undefined') {
      window.location.href = `mailto:${contactEmail}?subject=${encodeURIComponent('XGROK 企业私有化部署方案咨询')}`
    }
    return
  }
  copyText('enterprise@xdo.icu', 'contact-email', '商务联系邮箱尚未配置，已为您复制默认占位邮箱！')
}
</script>

<template>
  <section id="contact" class="py-14 scroll-mt-20">
    <div class="portal-container max-w-4xl">
      <div class="ui-card ui-card-active p-7 sm:p-10 text-center space-y-6">
        <div class="w-14 h-14 mx-auto rounded-2xl border border-[var(--portal-primary)]/35 bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] flex items-center justify-center">
          <AppIcon name="mail" :size="26" />
        </div>

        <div class="space-y-2">
          <h2 class="text-2xl sm:text-3xl font-bold m-0 text-[var(--portal-text-primary)]">
            预约企业私有化方案咨询与报价
          </h2>
          <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] max-w-2xl mx-auto m-0 leading-relaxed">
            欢迎发送邮件告知您的团队规模、预计节点数量及主要场景（Web / TCP / STCP / 品牌 OEM 定制），我们将在 3 个工作日内为您回复部署方案与报价。
          </p>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-3">
          <UiButton theme="primary" size="large" @click="onContactNow">
            <AppIcon name="mail" :size="16" />
            <span>立即联系</span>
          </UiButton>
        </div>

        <div class="pt-4 border-t border-[var(--portal-border)] flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--portal-text-muted)]">
          <span>也可先通过社区渠道技术沟通：</span>
          <QqGroupPopover label="QQ 交流群" placement="top" />
          <a
            :href="ISSUES_URL"
            target="_blank"
            rel="noopener"
            class="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline"
          >
            <AppIcon name="github" :size="16" />
            <span>GitHub Issues</span>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>
