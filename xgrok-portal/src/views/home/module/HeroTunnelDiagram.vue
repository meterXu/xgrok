<script setup lang="ts">
import { computed, ref } from 'vue'

type ModeKey = 'http' | 'tcp' | 'stcp'

const activeMode = ref<ModeKey>('http')

const modes = [
  {
    key: 'http' as ModeKey,
    label: 'HTTP / HTTPS',
    localAddr: '127.0.0.1:5173',
    publicAddr: 'app.xdo.icu',
    tunnelTag: 'HTTPS 隧道',
    desc: '公网 HTTPS 请求经由 xgrok 云端节点转发，通过已建立的穿透长连接直达本地 Web 服务。'
  },
  {
    key: 'tcp' as ModeKey,
    label: 'TCP / UDP',
    localAddr: '127.0.0.1:3306',
    publicAddr: 'app.xdo.icu:8017',
    tunnelTag: 'TCP/UDP 映射',
    desc: '数据库、SSH、远程桌面等非 Web 服务映射为公网端口，数据包低延迟双向透传。'
  },
  {
    key: 'stcp' as ModeKey,
    label: 'STCP 加密',
    localAddr: '127.0.0.1:22',
    publicAddr: '密钥验证 · 零暴露',
    tunnelTag: 'STCP 加密',
    desc: '不直接暴露公网端口，访问端须持配对密钥通过中继握手，确保内网核心服务绝对私密。'
  }
]

const current = computed(() => modes.find(m => m.key === activeMode.value) || modes[0])
</script>

<template>
  <div class="ui-card overflow-hidden">
    <div class="flex items-center justify-between gap-2 px-4 py-2.5 bg-[var(--portal-bg-elevated)] border-b border-[var(--portal-border)] flex-wrap">
      <div class="flex items-center gap-2">
        <span class="status-dot" />
        <span class="text-xs font-semibold tracking-wide text-[var(--portal-text-primary)]">XGROK 内网穿透原理架构</span>
      </div>
      <div class="inline-flex gap-1">
        <button
          v-for="item in modes"
          :key="item.key"
          type="button"
          class="text-[11px] font-mono-code px-2 py-1 rounded-md border-0 cursor-pointer transition-colors"
          :class="activeMode === item.key
            ? 'bg-[var(--portal-primary)] text-[#0f1a14] font-semibold'
            : 'bg-transparent text-[var(--portal-text-secondary)] hover:text-[var(--portal-text-primary)]'"
          @click="activeMode = item.key"
        >
          {{ item.label }}
        </button>
      </div>
    </div>

    <div class="p-4 bg-[#141517]">
      <svg
        viewBox="0 0 640 300"
        class="w-full h-auto block"
        role="img"
        aria-label="xgrok 内网穿透数据包流转原理动态架构图"
      >
        <defs>
          <radialGradient id="tunnelAura" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stop-color="#37d18a" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#141517" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="pipeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#37d18a" stop-opacity="0.95" />
            <stop offset="50%" stop-color="#4ce09b" stop-opacity="1" />
            <stop offset="100%" stop-color="#409eff" stop-opacity="0.95" />
          </linearGradient>
          <filter id="packetGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="640" height="300" rx="10" fill="#141517" />
        <rect width="640" height="300" rx="10" fill="url(#tunnelAura)" />

        <!-- 左侧内网域 -->
        <rect x="12" y="16" width="250" height="236" rx="12" fill="#1c1e21" stroke="#2f3136" stroke-width="1.2" />
        <text x="137" y="38" text-anchor="middle" fill="#9ca3af" font-size="10.5" font-family="ui-monospace, monospace" font-weight="600">PRIVATE LAN · 本地局域网</text>

        <!-- 右侧公网域 -->
        <rect x="378" y="16" width="250" height="236" rx="12" fill="#1c1e21" stroke="#2f3136" stroke-width="1.2" />
        <text x="503" y="38" text-anchor="middle" fill="#9ca3af" font-size="10.5" font-family="ui-monospace, monospace" font-weight="600">PUBLIC INTERNET · 外网访问</text>

        <!-- 中间 NAT/FW 隔离带 -->
        <line x1="320" y1="22" x2="320" y2="94" stroke="#f56c6c" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="4 4" />
        <line x1="320" y1="184" x2="320" y2="250" stroke="#f56c6c" stroke-opacity="0.55" stroke-width="2" stroke-dasharray="4 4" />
        <rect x="290" y="52" width="60" height="22" rx="6" fill="#2a1b1d" stroke="#f56c6c" stroke-opacity="0.6" stroke-width="1" />
        <text x="320" y="67" text-anchor="middle" fill="#f56c6c" font-size="9.5" font-family="ui-monospace, monospace" font-weight="600">NAT/FW</text>

        <!-- 居中加密隧道管道（与左右卡片零重叠） -->
        <rect x="272" y="96" width="96" height="84" rx="10" fill="#162820" stroke="#37d18a" stroke-opacity="0.5" stroke-width="1.2" />
        <text x="320" y="115" text-anchor="middle" fill="#37d18a" font-size="10" font-family="sans-serif" font-weight="600">{{ current.tunnelTag }}</text>
        <text x="320" y="170" text-anchor="middle" fill="#9ca3af" font-size="9" font-family="ui-monospace, monospace">TLS 加密通道</text>

        <!-- 1. 内网本地服务 -->
        <rect x="24" y="60" width="122" height="156" rx="10" fill="#262729" stroke="#363940" stroke-width="1.2" />
        <text x="85" y="84" text-anchor="middle" fill="#ebeef2" font-size="12" font-family="sans-serif" font-weight="600">本地服务</text>
        <rect x="33" y="98" width="104" height="30" rx="6" fill="#1d1f22" stroke="#37d18a" stroke-opacity="0.5" />
        <text x="85" y="117" text-anchor="middle" fill="#37d18a" font-size="9.5" font-family="ui-monospace, monospace">{{ current.localAddr }}</text>
        <rect x="33" y="138" width="104" height="26" rx="6" fill="#1d1f22" stroke="#2f3136" />
        <text x="85" y="155" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-family="sans-serif">Web / DB / NAS</text>
        <rect x="33" y="174" width="104" height="26" rx="6" fill="#1d1f22" stroke="#2f3136" />
        <text x="85" y="191" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-family="sans-serif">SSH / 远程桌面</text>

        <!-- 2. xgrok 客户端 -->
        <rect x="164" y="90" width="86" height="96" rx="10" fill="#212223" stroke="#37d18a" stroke-width="1.6" />
        <circle cx="207" cy="118" r="13" fill="#37d18a" fill-opacity="0.16" stroke="#37d18a" stroke-width="1.2" />
        <text x="207" y="122" text-anchor="middle" fill="#37d18a" font-size="10" font-family="ui-monospace, monospace" font-weight="700">XG</text>
        <text x="207" y="150" text-anchor="middle" fill="#ebeef2" font-size="11" font-family="sans-serif" font-weight="600">xgrok</text>
        <text x="207" y="168" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-family="sans-serif">内网客户端</text>

        <!-- 3. 云端中继节点 -->
        <rect x="390" y="90" width="86" height="96" rx="10" fill="#212223" stroke="#409eff" stroke-width="1.6" />
        <circle cx="433" cy="118" r="13" fill="#409eff" fill-opacity="0.16" stroke="#409eff" stroke-width="1.2" />
        <text x="433" y="122" text-anchor="middle" fill="#409eff" font-size="9.5" font-family="ui-monospace, monospace" font-weight="700">NODE</text>
        <text x="433" y="150" text-anchor="middle" fill="#ebeef2" font-size="11" font-family="sans-serif" font-weight="600">云端节点</text>
        <text x="433" y="168" text-anchor="middle" fill="#409eff" font-size="9" font-family="ui-monospace, monospace">200 Mbps</text>

        <!-- 4. 外网访客 -->
        <rect x="494" y="60" width="122" height="156" rx="10" fill="#262729" stroke="#363940" stroke-width="1.2" />
        <text x="555" y="84" text-anchor="middle" fill="#ebeef2" font-size="12" font-family="sans-serif" font-weight="600">外网访客</text>
        <rect x="503" y="98" width="104" height="30" rx="6" fill="#1d1f22" stroke="#409eff" stroke-opacity="0.5" />
        <text x="555" y="117" text-anchor="middle" fill="#409eff" font-size="9.5" font-family="ui-monospace, monospace">{{ current.publicAddr }}</text>
        <rect x="503" y="138" width="104" height="26" rx="6" fill="#1d1f22" stroke="#2f3136" />
        <text x="555" y="155" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-family="sans-serif">浏览器 / 手机</text>
        <rect x="503" y="174" width="104" height="26" rx="6" fill="#1d1f22" stroke="#2f3136" />
        <text x="555" y="191" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-family="sans-serif">异地办公终端</text>

        <!-- 静态数据轨道 -->
        <path d="M146 132 H164 M250 132 H390 M476 132 H494" stroke="url(#pipeGrad)" stroke-width="2" fill="none" stroke-opacity="0.7" />
        <path d="M494 148 H476 M390 148 H250 M164 148 H146" stroke="#409eff" stroke-width="2" fill="none" stroke-opacity="0.5" stroke-dasharray="4 3" />

        <!-- 动态数据包：内网 -> 外网（翡翠绿响应流） -->
        <g filter="url(#packetGlow)">
          <circle r="4" fill="#37d18a">
            <animateMotion dur="2.8s" repeatCount="indefinite" path="M146 132 L494 132" />
          </circle>
          <circle r="3.5" fill="#4ce09b" opacity="0.85">
            <animateMotion dur="2.8s" begin="1.4s" repeatCount="indefinite" path="M146 132 L494 132" />
          </circle>
        </g>

        <!-- 动态数据包：外网 -> 内网（蓝/琥珀请求流） -->
        <g filter="url(#packetGlow)">
          <circle r="4" fill="#409eff">
            <animateMotion dur="3s" repeatCount="indefinite" path="M494 148 L146 148" />
          </circle>
          <circle r="3.5" fill="#fc6a07" opacity="0.9">
            <animateMotion dur="3s" begin="1.5s" repeatCount="indefinite" path="M494 148 L146 148" />
          </circle>
        </g>

        <!-- 底部图例 -->
        <circle cx="206" cy="274" r="4" fill="#37d18a" />
        <text x="216" y="278" fill="#9ca3af" font-size="10.5" font-family="sans-serif">内网穿透响应数据</text>
        <circle cx="354" cy="274" r="4" fill="#409eff" />
        <text x="364" y="278" fill="#9ca3af" font-size="10.5" font-family="sans-serif">外网访问请求数据</text>
      </svg>
    </div>

    <div class="px-4 py-3 bg-[var(--portal-bg-surface)] border-t border-[var(--portal-border)] text-xs text-[var(--portal-text-secondary)] leading-relaxed">
      {{ current.desc }}
    </div>
  </div>
</template>
