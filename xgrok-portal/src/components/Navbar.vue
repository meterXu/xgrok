<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ISSUES_URL, REPOSITORY_URL } from '@/api'
import { useTheme } from '@/libs/hooks/useTheme'
import { useVersion } from '@/libs/hooks/useVersion'
import UiButton from './ui/UiButton.vue'
import UiDrawer from './ui/UiDrawer.vue'
import UiTag from './ui/UiTag.vue'
import AppIcon from './AppIcon.vue'
import QqGroupPopover from './QqGroupPopover.vue'

const route = useRoute()
const router = useRouter()
const { theme, toggleTheme } = useTheme()
const { version } = useVersion()

const drawerVisible = ref(false)

const navLinks = [
  { label: '首页', to: '/' },
  { label: '功能特性', to: '/#features' },
  { label: '快速开始', to: '/#quickstart' },
  { label: '计划方案', to: '/#pricing' },
  { label: '企业私有化', to: '/enterprise', badge: 'PRO' },
  { label: '更新日志', to: '/changelog' },
  { label: '文档', to: '/docs' }
]

function isLinkActive(to: string) {
  if (to === '/') return route.path === '/' && !route.hash
  if (to.startsWith('/#')) return route.path === '/' && route.hash === to.slice(1)
  return route.path === to || route.path.startsWith(`${to}/`)
}

function onNavigate(to: string) {
  drawerVisible.value = false
  router.push(to)
}
</script>

<template>
  <header class="sticky top-0 z-40 h-16 bg-[var(--portal-nav-bg)] backdrop-blur-md border-b border-[var(--portal-border)]">
    <div class="portal-container h-full flex items-center justify-between gap-4">
      <div class="flex items-center gap-3 min-w-0">
        <RouterLink to="/" class="flex items-center gap-2.5 no-underline group">
          <span class="size-9 rounded-full flex items-center justify-center shadow-[0_4px_14px_-2px_var(--portal-primary-glow)]">
            <img src="/icon.png" alt="XGROK Logo" class="size-full object-contain" />
          </span>
          <span class="text-lg font-bold tracking-wide text-[var(--portal-text-primary)] group-hover:text-[var(--portal-primary)] transition-colors">
            XGROK
          </span>
        </RouterLink>
        <RouterLink v-if="version" to="/changelog" class="hidden sm:inline-flex no-underline">
          <UiTag theme="primary" size="small" class="font-mono-code">v{{ version }}</UiTag>
        </RouterLink>
      </div>

      <nav class="hidden lg:flex items-center gap-1" aria-label="主导航">
        <RouterLink
          v-for="item in navLinks"
          :key="item.to"
          :to="item.to"
          class="text-sm font-medium px-3 py-1.5 rounded-lg no-underline inline-flex items-center gap-1.5 transition-colors"
          :class="isLinkActive(item.to)
            ? 'bg-[var(--portal-primary-soft)] text-[var(--portal-primary)]'
            : 'text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)] hover:bg-[var(--portal-bg-elevated)]'"
        >
          <span>{{ item.label }}</span>
          <span
            v-if="item.badge"
            class="text-[10px] leading-none px-1.5 py-0.5 rounded-full bg-[var(--portal-accent-amber)] text-white font-semibold"
          >
            {{ item.badge }}
          </span>
        </RouterLink>
      </nav>

      <div class="flex items-center gap-1.5 sm:gap-2">
        <div class="hidden md:flex items-center gap-0.5">
          <QqGroupPopover placement="bottom" />
          <a
            :href="REPOSITORY_URL"
            target="_blank"
            rel="noopener"
            class="inline-flex items-center p-2 rounded-lg text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] hover:bg-[var(--portal-bg-elevated)] transition-colors"
            aria-label="GitHub 仓库"
            title="GitHub 开源仓库"
          >
            <AppIcon name="github" :size="18" />
          </a>
        </div>
        <button
          type="button"
          class="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-bg-card)] text-[var(--portal-text-secondary)] hover:border-[var(--portal-primary)] hover:text-[var(--portal-primary)] cursor-pointer transition-colors"
          :aria-label="theme === 'dark' ? '切换浅色模式' : '切换深色模式'"
          :title="theme === 'dark' ? '切换浅色模式' : '切换深色模式'"
          @click="toggleTheme"
        >
          <AppIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="17" />
        </button>
        <UiButton theme="primary" size="small" class="hidden sm:inline-flex" @click="onNavigate('/download')">
          <AppIcon name="download" :size="14" />
          <span>立即下载</span>
        </UiButton>
        <button
          type="button"
          class="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--portal-border)] bg-[var(--portal-bg-card)] text-[var(--portal-text-primary)] cursor-pointer"
          aria-label="打开菜单"
          @click="drawerVisible = true"
        >
          <AppIcon name="menu" :size="18" />
        </button>
      </div>
    </div>

    <UiDrawer v-model:visible="drawerVisible" title="XGROK 导航">
      <div class="flex flex-col gap-1.5">
        <button
          v-for="item in navLinks"
          :key="item.to"
          type="button"
          class="w-full text-left text-sm font-medium px-3.5 py-2.5 rounded-lg border cursor-pointer flex items-center justify-between transition-colors"
          :class="isLinkActive(item.to)
            ? 'border-[var(--portal-primary)]/40 bg-[var(--portal-primary-soft)] text-[var(--portal-primary)]'
            : 'border-transparent bg-transparent text-[var(--portal-text-primary)] hover:bg-[var(--portal-bg-elevated)]'"
          @click="onNavigate(item.to)"
        >
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--portal-accent-amber)] text-white font-semibold">
            {{ item.badge }}
          </span>
        </button>
        <div class="pt-4 mt-2 border-t border-[var(--portal-border)] flex flex-col gap-3">
          <UiButton theme="primary" block @click="onNavigate('/download')">
            <AppIcon name="download" :size="15" />
            <span>前往下载中心</span>
          </UiButton>
          <div class="flex items-center justify-between pt-1">
            <QqGroupPopover label="QQ 交流群" placement="top" />
            <a
              :href="ISSUES_URL"
              target="_blank"
              rel="noopener"
              class="inline-flex items-center gap-1.5 text-sm text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline"
            >
              <AppIcon name="github" :size="16" />
              <span>建议反馈</span>
            </a>
          </div>
        </div>
      </div>
    </UiDrawer>
  </header>
</template>
