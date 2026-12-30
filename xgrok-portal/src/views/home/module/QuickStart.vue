<script setup lang="ts">
import UiTag from '@/components/ui/UiTag.vue'

const desktopSteps = [
  {
    step: '01',
    title: '下载并安装客户端',
    desc: '前往下载中心获取 Windows、macOS（Apple Silicon / Intel）安装包或 Docker 镜像，一键部署无需配置复杂依赖。'
  },
  {
    step: '02',
    title: '登录并选择节点',
    desc: '使用邮箱快速注册登录，在客户端首页根据实时延迟与带宽挑选最适合的穿透服务器节点。'
  },
  {
    step: '03',
    title: '按下 POWER 启动穿透',
    desc: '添加本地 Web 或 TCP/UDP/STCP 端口映射，点击 XGROK POWER 开关，秒级获得公网访问地址。'
  }
]
</script>

<template>
  <section id="quickstart" class="py-16 scroll-mt-20">
    <div class="portal-container">
      <div class="text-center max-w-2xl mx-auto mb-10">
        <UiTag theme="primary" size="small">QUICK START</UiTag>
        <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
          三步快速上手，告别繁琐配置
        </h2>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          无论个人桌面开发调试，还是 NAS / Linux 服务器长期驻留，1 分钟即可跑通第一条隧道。
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div
          v-for="item in desktopSteps"
          :key="item.step"
          class="ui-card ui-card-hover p-6 space-y-3"
        >
          <span class="font-mono-code text-xs font-semibold px-2.5 py-1 rounded-md bg-[var(--portal-primary-soft)] text-[var(--portal-primary)] border border-[var(--portal-primary)]/25 inline-block">
            STEP {{ item.step }}
          </span>
          <h3 class="text-lg font-semibold m-0 text-[var(--portal-text-primary)]">{{ item.title }}</h3>
          <p class="text-sm text-[var(--portal-text-secondary)] m-0 leading-relaxed">{{ item.desc }}</p>
        </div>
      </div>
    </div>
  </section>
</template>
