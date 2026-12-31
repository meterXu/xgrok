<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useVersion } from '@/libs/hooks/useVersion'
import { usePlatform } from '@/libs/hooks/usePlatform'
import UiButton from '@/components/ui/UiButton.vue'
import AppIcon from '@/components/AppIcon.vue'
import HeroTunnelDiagram from './HeroTunnelDiagram.vue'

const router = useRouter()
const { triggerDownload } = useVersion()
const { platform } = usePlatform()

const primaryBtnLabel = computed(() => {
  if (platform.value === 'macArm' || platform.value === 'macIntel') return '快速下载 macOS 客户端'
  if (platform.value === 'windows') return '快速下载 Windows 客户端'
  if (platform.value === 'linux') return '前往 Docker 部署'
  return '快速下载客户端'
})

function onPrimaryDownload() {
  if (platform.value === 'windows') {
    triggerDownload('windows')
    return
  }
  if (platform.value === 'macArm') {
    triggerDownload('macArm')
    return
  }
  if (platform.value === 'macIntel') {
    triggerDownload('macIntel')
    return
  }
  if (platform.value === 'linux') {
    router.push('/download#docker')
    return
  }
  router.push('/download')
}

function onGoDocker() {
  router.push('/download#docker')
}
</script>

<template>
  <section class="pt-14 pb-16 md:pt-20 md:pb-22">
    <div class="portal-container">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
        <div class="lg:col-span-6 flex flex-col items-start gap-7">
          <div class="inline-flex items-center gap-2 rounded-full border border-[var(--portal-primary)]/35 bg-[var(--portal-primary-soft)] px-3.5 py-1.5">
            <span class="status-dot" />
            <span class="text-xs font-semibold tracking-wider text-[var(--portal-primary)] font-mono-code">
              OPEN SOURCE
            </span>
          </div>

          <div class="space-y-3.5">
            <p class="text-sm font-medium tracking-[0.26em] text-[var(--portal-text-secondary)] m-0 leading-relaxed">
              简单 · 自由 · 安全
            </p>
            <h1 class="text-4xl sm:text-5xl lg:text-[52px] font-bold leading-[1.22] tracking-tight m-0 text-[var(--portal-text-primary)]">
              你的应用，访问<span class="text-[var(--portal-primary)] ml-1">无界限</span>
            </h1>
          </div>

          <p class="text-[15px] sm:text-base text-[var(--portal-text-secondary)] leading-[1.85] m-0 max-w-xl">
            开源跨平台内网穿透工具，支持 HTTP/HTTPS 网页穿透、TCP/UDP 端口映射与 STCP 点对点加密访问。无需公网 IP，一键启动即可让本地应用、NAS 与内网服务安全连通公网。
          </p>

          <div class="flex flex-wrap items-center gap-3.5 pt-1">
            <UiButton theme="primary" size="large" @click="onPrimaryDownload">
              <AppIcon name="download" :size="16" />
              <span>{{ primaryBtnLabel }}</span>
            </UiButton>
            <UiButton variant="outline" size="large" @click="onGoDocker">
              <AppIcon name="docker" :size="16" />
              <span>Docker 部署</span>
            </UiButton>
            <RouterLink
              to="/download"
              class="text-sm font-medium text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline px-2 py-2 transition-colors"
            >
              全部平台 →
            </RouterLink>
          </div>
        </div>

        <div class="lg:col-span-6">
          <HeroTunnelDiagram />
        </div>
      </div>
    </div>
  </section>
</template>
