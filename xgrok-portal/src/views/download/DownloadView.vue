<script setup lang="ts">
import { useHead } from '@unhead/vue'
import { useVersion } from '@/libs/hooks/useVersion'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiTag from '@/components/ui/UiTag.vue'
import CodeBlock from '@/components/CodeBlock.vue'
import AppIcon from '@/components/AppIcon.vue'

useHead({
  title: '下载中心 - XGROK',
  meta: [
    {
      name: 'description',
      content: '下载 XGROK 最新版客户端，支持 Windows、macOS（Apple Silicon / Intel）与 Docker Web 容器部署。'
    }
  ]
})

const { version, loading, error, triggerDownload, loadLatestVersion } = useVersion()

const dockerTabs = [
  {
    key: 'compose',
    label: 'docker-compose.yml',
    code: `mkdir -p /etc/xgrok/conf

# docker-compose.yml
version: "3"
services:
  xgrok:
    image: meterxu/xgrok:latest
    container_name: xgrok
    ports:
      - 8181:8181
    volumes:
      - /etc/xgrok/conf:/xgrok/conf
    restart: always`
  },
  {
    key: 'run',
    label: 'docker run',
    code: `mkdir -p /etc/xgrok/conf
docker run -d --name xgrok -p 8181:8181 -v /etc/xgrok/conf:/xgrok/conf --restart always meterxu/xgrok:latest`
  }
]
</script>

<template>
  <section class="py-12 md:py-16">
    <div class="portal-container space-y-8">
      <div class="text-center max-w-2xl mx-auto space-y-3">
        <UiTag theme="primary" size="small">DOWNLOAD CENTER</UiTag>
        <h1 class="text-3xl sm:text-4xl font-bold m-0 text-[var(--portal-text-primary)]">
          下载 XGROK 客户端
        </h1>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          当前最新版本：
          <span v-if="loading" class="font-mono-code font-semibold text-[var(--portal-primary)]">获取中...</span>
          <span v-else-if="version" class="font-mono-code font-semibold text-[var(--portal-primary)]">v{{ version }}</span>
          <span v-else class="font-semibold text-[var(--portal-accent-yellow)]">GitHub Releases 最新版</span>
          ·
          <RouterLink to="/docs/mac-damaged" class="text-[var(--portal-primary)] no-underline hover:underline font-medium">
            安装遇到困难？
          </RouterLink>
        </p>
      </div>

      <div v-if="error" class="max-w-3xl mx-auto">
        <UiAlert type="warning" title="版本接口暂时不可用，已切换为 GitHub Releases 备用通道">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span>点击下方任意下载按钮将自动跳转至 GitHub Releases 获取最新安装包。</span>
            <UiButton size="small" variant="outline" @click="loadLatestVersion(true)">重新获取版本</UiButton>
          </div>
        </UiAlert>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Windows -->
        <div class="ui-card ui-card-hover p-6 flex flex-col justify-between gap-5">
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-xl border border-[var(--portal-primary)]/30 bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] flex items-center justify-center">
                  <AppIcon name="windows" :size="22" />
                </div>
                <div>
                  <h2 class="text-xl font-bold m-0">Windows 版</h2>
                  <p class="text-xs text-[var(--portal-text-muted)] m-0">Windows 10 / 11 (x64)</p>
                </div>
              </div>
              <UiTag theme="primary" size="small">推荐</UiTag>
            </div>
            <p class="text-sm text-[var(--portal-text-secondary)] m-0">
              标准安装向导，支持系统托盘驻留、开机自启动与自动检查更新。
            </p>
          </div>
          <div>
            <UiButton theme="primary" block @click="triggerDownload('windows')">
              <AppIcon name="download" :size="15" />
              <span>下载 Windows 安装包 (.exe)</span>
            </UiButton>
          </div>
        </div>

        <!-- macOS -->
        <div class="ui-card ui-card-hover p-6 flex flex-col justify-between gap-5">
          <div class="space-y-3">
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <div class="w-11 h-11 rounded-xl border border-[var(--portal-primary)]/30 bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] flex items-center justify-center">
                  <AppIcon name="mac" :size="22" />
                </div>
                <div>
                  <h2 class="text-xl font-bold m-0">macOS 版</h2>
                  <p class="text-xs text-[var(--portal-text-muted)] m-0">Apple Silicon &amp; Intel 双架构</p>
                </div>
              </div>
              <UiTag theme="primary" size="small">DMG</UiTag>
            </div>
            <p class="text-sm text-[var(--portal-text-secondary)] m-0">
              原生适配 M1-M4 与 Intel 处理器，拖拽至应用程序目录即可快速启动。
            </p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <UiButton theme="primary" block @click="triggerDownload('macArm')">
              Apple Silicon (arm64)
            </UiButton>
            <UiButton variant="outline" block @click="triggerDownload('macIntel')">
              Intel 芯片 (x64)
            </UiButton>
          </div>
        </div>

        <!-- Docker -->
        <div id="docker" class="ui-card p-6 space-y-4 lg:col-span-2 scroll-mt-20">
          <div class="flex items-center gap-3">
            <div class="w-11 h-11 rounded-xl border border-[var(--portal-info)]/30 bg-[rgba(64,158,255,0.12)] text-[var(--portal-info)] flex items-center justify-center">
              <AppIcon name="docker" :size="22" />
            </div>
            <div>
              <h2 class="text-xl font-bold m-0">Docker Web 版（NAS / 软路由 / Linux 服务器）</h2>
              <p class="text-xs text-[var(--portal-text-muted)] m-0">镜像：meterxu/xgrok:latest · 启动后访问 8181 端口</p>
            </div>
          </div>
          <CodeBlock :tabs="dockerTabs" title="Docker 快速启动" />
        </div>

        <!-- Linux 占位 -->
        <div class="ui-card p-6 opacity-75 lg:col-span-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-dashed">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl border border-[var(--portal-border)] bg-[var(--portal-bg-elevated)] text-[var(--portal-text-muted)] flex items-center justify-center">
              <AppIcon name="linux" :size="20" />
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h2 class="text-lg font-semibold m-0 text-[var(--portal-text-secondary)]">Linux 桌面版 (AppImage)</h2>
                <UiTag variant="outline" size="small">规划中</UiTag>
              </div>
              <p class="text-xs text-[var(--portal-text-muted)] m-0 mt-1">
                Linux 桌面客户端正在排期中，推荐 Linux 用户直接使用上方 Docker Web 版获得完整图形管理能力。
              </p>
            </div>
          </div>
          <UiButton disabled variant="outline">敬请期待</UiButton>
        </div>
      </div>
    </div>
  </section>
</template>
