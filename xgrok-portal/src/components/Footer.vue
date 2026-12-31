<script setup lang="ts">
import { ISSUES_URL, REPOSITORY_URL } from '@/api'
import AppIcon from './AppIcon.vue'
import QqGroupPopover from './QqGroupPopover.vue'
</script>

<template>
  <footer class="mt-16 bg-[var(--portal-bg-surface)] border-t border-[var(--portal-border)]">
    <div class="portal-container py-10 sm:py-12">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div class="space-y-3">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-full bg-[var(--portal-primary)] flex items-center justify-center">
              <img src="/icon.png" alt="XGROK" class="w-4 h-4 object-contain" />
            </span>
            <span class="text-base font-bold text-[var(--portal-text-primary)]">XGROK</span>
          </div>
          <p class="text-sm text-[var(--portal-text-secondary)] m-0 leading-relaxed">
            开源、简单、自由的跨平台内网穿透工具，支持 HTTP/HTTPS、TCP/UDP 与 STCP 加密点对点访问。
          </p>
          <div class="flex items-center gap-2 pt-1">
            <QqGroupPopover label="QQ交流群" placement="top" />
            <a
              :href="ISSUES_URL"
              target="_blank"
              rel="noopener"
              class="inline-flex items-center gap-1.5 text-sm font-medium px-2 py-1.5 rounded-lg text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] hover:bg-[var(--portal-bg-elevated)] no-underline transition-colors"
            >
              <AppIcon name="github" :size="17" />
              <span>GitHub Issues</span>
            </a>
          </div>
        </div>

        <div>
          <h3 class="text-sm font-semibold text-[var(--portal-text-primary)] mb-3 mt-0">产品导航</h3>
          <ul class="list-none p-0 m-0 space-y-2 text-sm">
            <li><RouterLink to="/download" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">下载中心</RouterLink></li>
            <li><RouterLink to="/#features" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">功能特性</RouterLink></li>
            <li><RouterLink to="/#pricing" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">计划方案</RouterLink></li>
            <li><RouterLink to="/enterprise" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">企业私有化部署</RouterLink></li>
            <li><RouterLink to="/changelog" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">更新日志</RouterLink></li>
          </ul>
        </div>

        <div>
          <h3 class="text-sm font-semibold text-[var(--portal-text-primary)] mb-3 mt-0">文档与支持</h3>
          <ul class="list-none p-0 m-0 space-y-2 text-sm">
            <li><RouterLink to="/docs/quick-start" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">快速入门指南</RouterLink></li>
            <li><RouterLink to="/docs/mac-damaged" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">macOS 安装排障</RouterLink></li>
            <li><RouterLink to="/docs/win-pua" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">Windows 拦截排障</RouterLink></li>
            <li><a :href="REPOSITORY_URL" target="_blank" rel="noopener" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">开源仓库 (GitHub)</a></li>
            <li><a :href="ISSUES_URL" target="_blank" rel="noopener" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">建议与问题反馈 (Issues)</a></li>
          </ul>
        </div>

        <div>
          <h3 class="text-sm font-semibold text-[var(--portal-text-primary)] mb-3 mt-0">合规协议</h3>
          <ul class="list-none p-0 m-0 space-y-2 text-sm">
            <li><RouterLink to="/document/termsOfService" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">服务条款</RouterLink></li>
            <li><RouterLink to="/document/privacyAgreement" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">隐私策略</RouterLink></li>
            <li><RouterLink to="/document/donationAgreement" class="text-[var(--portal-text-secondary)] hover:text-[var(--portal-primary)] no-underline">捐赠协议</RouterLink></li>
          </ul>
        </div>
      </div>

      <div class="mt-7 pt-5 border-t border-[var(--portal-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--portal-text-muted)]">
        <div>© 2024-{{ new Date().getFullYear() }} XGROK. All rights reserved.</div>
        <div class="flex flex-wrap items-center justify-center gap-4">
          <a
            href="https://beian.miit.gov.cn/#/Integrated/index"
            target="_blank"
            rel="noopener"
            class="text-[var(--portal-text-muted)] hover:text-[var(--portal-primary)] no-underline"
          >
            ICP备案号：苏ICP备20001603号-2
          </a>
        </div>
      </div>
    </div>
  </footer>
</template>
