<template>
  <div class="ui-card p-4 sm:p-5 bg-[var(--portal-bg-surface)]">
    <div class="flex items-center justify-between pb-3 mb-3 border-b border-[var(--portal-border)]">
      <span class="text-xs font-semibold tracking-wider text-[var(--portal-primary)]">PRIVATE CLUSTER ARCHITECTURE</span>
      <span class="font-mono-code text-[11px] text-[var(--portal-text-muted)]">ISOLATED · ZERO LEAK</span>
    </div>
    <svg
      viewBox="0 0 480 310"
      class="w-full h-auto block rounded-lg"
      role="img"
      aria-label="XGROK 企业私有化独立集群架构矢量拓扑图"
    >
      <defs>
        <radialGradient id="vpcGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#37d18a" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#141517" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="lineGreen" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#37d18a" stop-opacity="0.35" />
          <stop offset="100%" stop-color="#37d18a" stop-opacity="1" />
        </linearGradient>
        <linearGradient id="lineBlue" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#409eff" stop-opacity="1" />
          <stop offset="100%" stop-color="#37d18a" stop-opacity="0.5" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="480" height="310" rx="10" fill="#141517" />
      <rect x="0" y="0" width="480" height="310" rx="10" fill="url(#vpcGlow)" />

      <!-- 私有化虚线安全域 -->
      <rect x="138" y="34" width="204" height="246" rx="14" fill="#1d1f22" stroke="#37d18a" stroke-opacity="0.6" stroke-width="1.5" stroke-dasharray="6 4" />
      <rect x="166" y="21" width="148" height="24" rx="12" fill="#37d18a" />
      <text x="240" y="37" text-anchor="middle" fill="#0f1a14" font-size="10.5" font-family="ui-monospace, monospace" font-weight="700">ENTERPRISE VPC</text>

      <!-- 中心控制面与后台 -->
      <rect x="156" y="60" width="168" height="60" rx="10" fill="#262729" stroke="#37d18a" stroke-opacity="0.55" stroke-width="1.2" />
      <circle cx="172" cy="78" r="4.5" fill="#37d18a" />
      <text x="184" y="82" fill="#ebeef2" font-size="12" font-family="ui-monospace, monospace" font-weight="600">xgrok-rearend</text>
      <text x="168" y="100" fill="#9ca3af" font-size="10" font-family="sans-serif">控制面 · MySQL · RBAC 权限</text>
      <text x="168" y="113" fill="#37d18a" font-size="9" font-family="sans-serif">独立数据库 · 全链路可审计</text>

      <rect x="156" y="132" width="168" height="56" rx="10" fill="#262729" stroke="#fc6a07" stroke-opacity="0.55" stroke-width="1.2" />
      <circle cx="172" cy="150" r="4.5" fill="#fc6a07" />
      <text x="184" y="154" fill="#ebeef2" font-size="12" font-family="ui-monospace, monospace" font-weight="600">xgrok-manage</text>
      <text x="168" y="173" fill="#9ca3af" font-size="10" font-family="sans-serif">可视化后台 · 节点与流量监控</text>

      <rect x="156" y="200" width="168" height="58" rx="10" fill="#262729" stroke="#409eff" stroke-opacity="0.55" stroke-width="1.2" />
      <circle cx="172" cy="218" r="4.5" fill="#409eff" />
      <text x="184" y="222" fill="#ebeef2" font-size="12" font-family="sans-serif" font-weight="600">私有穿透节点集群</text>
      <text x="168" y="241" fill="#9ca3af" font-size="10" font-family="ui-monospace, monospace">*.dev.company.com SSL</text>

      <!-- 左侧终端 -->
      <rect x="14" y="64" width="94" height="58" rx="10" fill="#212223" stroke="#363940" stroke-width="1.2" />
      <circle cx="28" cy="80" r="4" fill="#37d18a" />
      <text x="38" y="84" fill="#ebeef2" font-size="11" font-family="sans-serif" font-weight="600">研发终端</text>
      <text x="24" y="106" fill="#9ca3af" font-size="9.5" font-family="ui-monospace, monospace">Win / macOS</text>

      <rect x="14" y="182" width="94" height="58" rx="10" fill="#212223" stroke="#363940" stroke-width="1.2" />
      <circle cx="28" cy="198" r="4" fill="#f5b841" />
      <text x="38" y="202" fill="#ebeef2" font-size="11" font-family="sans-serif" font-weight="600">分支办公</text>
      <text x="24" y="224" fill="#9ca3af" font-size="9.5" font-family="ui-monospace, monospace">Docker Web</text>

      <!-- 右侧终端 -->
      <rect x="372" y="64" width="94" height="58" rx="10" fill="#212223" stroke="#363940" stroke-width="1.2" />
      <circle cx="386" cy="80" r="4" fill="#409eff" />
      <text x="396" y="84" fill="#ebeef2" font-size="11" font-family="sans-serif" font-weight="600">内网服务</text>
      <text x="382" y="106" fill="#9ca3af" font-size="9.5" font-family="ui-monospace, monospace">STCP 加密</text>

      <rect x="372" y="182" width="94" height="58" rx="10" fill="#212223" stroke="#363940" stroke-width="1.2" />
      <circle cx="386" cy="198" r="4" fill="#f56c6c" />
      <text x="396" y="202" fill="#ebeef2" font-size="11" font-family="sans-serif" font-weight="600">边缘设备</text>
      <text x="382" y="224" fill="#9ca3af" font-size="9.5" font-family="ui-monospace, monospace">工控 / NAS</text>

      <!-- 平滑连接线 -->
      <path d="M108 93 C128 93, 134 90, 156 90" stroke="url(#lineGreen)" stroke-width="2" fill="none" />
      <circle cx="132" cy="91.5" r="3" fill="#37d18a" />

      <path d="M108 211 C128 211, 134 228, 156 228" stroke="#f5b841" stroke-opacity="0.8" stroke-width="2" fill="none" />
      <circle cx="132" cy="219" r="3" fill="#f5b841" />

      <path d="M324 90 C346 90, 352 93, 372 93" stroke="url(#lineBlue)" stroke-width="2" fill="none" />
      <circle cx="348" cy="91.5" r="3" fill="#409eff" />

      <path d="M324 228 C346 228, 352 211, 372 211" stroke="#37d18a" stroke-opacity="0.85" stroke-width="2" fill="none" />
      <circle cx="348" cy="219" r="3" fill="#37d18a" />
    </svg>
  </div>
</template>
