<script setup lang="ts">
import { enterpriseScenarios } from '@/libs/data/enterprise'
import UiTag from '@/components/ui/UiTag.vue'
import AppIcon from '@/components/AppIcon.vue'
</script>

<template>
  <section class="py-14">
    <div class="portal-container">
      <div class="text-center max-w-2xl mx-auto mb-10">
        <UiTag theme="primary" size="small">USE CASES</UiTag>
        <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
          贴合真实企业研发与运维场景
        </h2>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          无需改造现有内网拓扑，轻量容器即可快速赋能远程联调、现场交付与跨区互联。
        </p>
      </div>

      <div class="space-y-6">
        <div
          v-for="(item, index) in enterpriseScenarios"
          :key="item.key"
          class="ui-card p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div :class="index % 2 === 1 ? 'lg:order-2 lg:col-span-7' : 'lg:col-span-7'" class="space-y-4">
            <UiTag theme="primary" size="small" class="font-mono-code">{{ item.badge }}</UiTag>
            <h3 class="text-xl sm:text-2xl font-bold m-0 text-[var(--portal-text-primary)]">
              {{ item.title }}
            </h3>
            <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0 leading-relaxed">
              {{ item.description }}
            </p>
            <div class="flex flex-wrap gap-2.5 pt-1">
              <span
                v-for="point in item.highlights"
                :key="point"
                class="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--portal-text-primary)] bg-[var(--portal-bg-elevated)] border border-[var(--portal-border)] rounded-lg px-3 py-1.5"
              >
                <AppIcon name="check" :size="13" class="text-[var(--portal-primary)]" />
                {{ point }}
              </span>
            </div>
          </div>

          <div :class="index % 2 === 1 ? 'lg:order-1 lg:col-span-5' : 'lg:col-span-5'">
            <div class="rounded-xl border border-[var(--portal-border)] bg-[#141517] p-4">
              <svg
                v-if="item.key === 'dev'"
                viewBox="0 0 320 170"
                class="w-full h-auto block"
                aria-hidden="true"
              >
                <rect width="320" height="170" rx="8" fill="#141517" />
                <rect x="16" y="34" width="98" height="86" rx="10" fill="#212223" stroke="#37d18a" stroke-opacity="0.6" stroke-width="1.2" />
                <circle cx="28" cy="46" r="2.8" fill="#ff5f56" />
                <circle cx="38" cy="46" r="2.8" fill="#ffbd2e" />
                <circle cx="48" cy="46" r="2.8" fill="#27c93f" />
                <text x="26" y="72" fill="#37d18a" font-size="10" font-family="ui-monospace, monospace">localhost:8080</text>
                <text x="26" y="90" fill="#9ca3af" font-size="9.5" font-family="sans-serif">Webhook / API</text>
                <text x="26" y="106" fill="#ebeef2" font-size="9.5" font-family="sans-serif">本地开发环境</text>

                <path d="M114 77 H204" stroke="#37d18a" stroke-width="2" stroke-dasharray="5 4" />
                <rect x="142" y="65" width="36" height="24" rx="12" fill="#37d18a" />
                <text x="160" y="81" text-anchor="middle" fill="#0f1a14" font-size="10" font-family="ui-monospace, monospace" font-weight="700">SSL</text>

                <rect x="206" y="34" width="98" height="86" rx="10" fill="#212223" stroke="#409eff" stroke-opacity="0.6" stroke-width="1.2" />
                <text x="216" y="64" fill="#409eff" font-size="10" font-family="ui-monospace, monospace">dev.corp.com</text>
                <text x="216" y="84" fill="#9ca3af" font-size="9.5" font-family="sans-serif">私有网关节点</text>
                <text x="216" y="104" fill="#37d18a" font-size="9.5" font-family="sans-serif">● 回调实时可达</text>
                <text x="160" y="150" text-anchor="middle" fill="#6b7280" font-size="9.5" font-family="ui-monospace, monospace">REMOTE DEV &amp; WEBHOOK TUNNEL</text>
              </svg>

              <svg
                v-else-if="item.key === 'iot'"
                viewBox="0 0 320 170"
                class="w-full h-auto block"
                aria-hidden="true"
              >
                <rect width="320" height="170" rx="8" fill="#141517" />
                <rect x="16" y="22" width="88" height="36" rx="8" fill="#212223" stroke="#f5b841" stroke-opacity="0.55" stroke-width="1.2" />
                <text x="26" y="44" fill="#ebeef2" font-size="10" font-family="sans-serif">现场节点 #01</text>
                <rect x="16" y="68" width="88" height="36" rx="8" fill="#212223" stroke="#f5b841" stroke-opacity="0.55" stroke-width="1.2" />
                <text x="26" y="90" fill="#ebeef2" font-size="10" font-family="sans-serif">现场节点 #02</text>
                <rect x="16" y="114" width="88" height="36" rx="8" fill="#212223" stroke="#f5b841" stroke-opacity="0.55" stroke-width="1.2" />
                <text x="26" y="136" fill="#ebeef2" font-size="10" font-family="sans-serif">现场节点 #03</text>

                <path d="M104 40 C134 40, 146 86, 194 86" stroke="#37d18a" stroke-opacity="0.7" stroke-width="1.8" fill="none" />
                <path d="M104 86 H194" stroke="#37d18a" stroke-width="1.8" fill="none" />
                <path d="M104 132 C134 132, 146 86, 194 86" stroke="#37d18a" stroke-opacity="0.7" stroke-width="1.8" fill="none" />
                <circle cx="150" cy="86" r="5" fill="#37d18a" />

                <rect x="194" y="40" width="110" height="92" rx="10" fill="#212223" stroke="#37d18a" stroke-opacity="0.6" stroke-width="1.2" />
                <text x="206" y="66" fill="#37d18a" font-size="11" font-family="sans-serif" font-weight="600">总部运维中心</text>
                <text x="206" y="88" fill="#9ca3af" font-size="9.5" font-family="sans-serif">STCP 点对点加密</text>
                <text x="206" y="106" fill="#9ca3af" font-size="9.5" font-family="sans-serif">零公网端口暴露</text>
                <text x="206" y="122" fill="#f5b841" font-size="9.5" font-family="ui-monospace, monospace">SSH / VNC / Web</text>
              </svg>

              <svg
                v-else
                viewBox="0 0 320 170"
                class="w-full h-auto block"
                aria-hidden="true"
              >
                <rect width="320" height="170" rx="8" fill="#141517" />
                <rect x="16" y="38" width="92" height="78" rx="10" fill="#212223" stroke="#409eff" stroke-opacity="0.6" stroke-width="1.2" />
                <text x="28" y="64" fill="#409eff" font-size="10.5" font-family="sans-serif" font-weight="600">分支办公网</text>
                <text x="28" y="84" fill="#9ca3af" font-size="9.5" font-family="ui-monospace, monospace">ERP / OA / NAS</text>
                <text x="28" y="102" fill="#37d18a" font-size="9.5" font-family="sans-serif">Docker 驻留</text>

                <rect x="126" y="54" width="68" height="46" rx="10" fill="#262729" stroke="#37d18a" stroke-width="1.4" />
                <text x="160" y="75" text-anchor="middle" fill="#37d18a" font-size="10.5" font-family="ui-monospace, monospace" font-weight="700">XGROK</text>
                <text x="160" y="90" text-anchor="middle" fill="#9ca3af" font-size="8.5" font-family="sans-serif">私有中继</text>

                <rect x="212" y="38" width="92" height="78" rx="10" fill="#212223" stroke="#fc6a07" stroke-opacity="0.6" stroke-width="1.2" />
                <text x="224" y="64" fill="#fc6a07" font-size="10.5" font-family="sans-serif" font-weight="600">总部 IDC</text>
                <text x="224" y="84" fill="#9ca3af" font-size="9.5" font-family="sans-serif">混合云 / VPC</text>
                <text x="224" y="102" fill="#37d18a" font-size="9.5" font-family="sans-serif">不限带宽</text>

                <path d="M108 77 H126 M194 77 H212" stroke="#37d18a" stroke-width="2" />
                <text x="160" y="148" text-anchor="middle" fill="#6b7280" font-size="9.5" font-family="ui-monospace, monospace">MULTI-SITE HYBRID CLOUD MESH</text>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
