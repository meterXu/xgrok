<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { useRouter } from 'vue-router'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'

const router = useRouter()

useHead({
  title: '页面未找到 - XGROK'
})
</script>

<template>
  <section class="py-24">
    <div class="portal-container max-w-lg text-center">
      <div class="ui-card p-10 space-y-5">
        <div class="font-mono-code text-5xl font-bold text-[var(--portal-primary)]">404</div>
        <UiEmpty description="你访问的页面不存在或已迁移。" />
        <UiButton theme="primary" @click="router.push('/')">返回首页</UiButton>
      </div>
    </div>
  </section>
</template>
