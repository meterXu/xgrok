<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { queryProduct } from '@/api'
import type { ProductType } from '@/libs/types'
import UiAlert from '@/components/ui/UiAlert.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiEmpty from '@/components/ui/UiEmpty.vue'
import UiTag from '@/components/ui/UiTag.vue'
import AppIcon from '@/components/AppIcon.vue'

const router = useRouter()
const products = ref<ProductType[]>([])
const loading = ref(true)
const loadError = ref(false)

const sortedProducts = computed(() => {
  return [...products.value].sort((a, b) => {
    const typeA = Number(a.type ?? 0)
    const typeB = Number(b.type ?? 0)
    if (typeA === 0 && typeB !== 0) return -1
    if (typeB === 0 && typeA !== 0) return 1
    return Number(a.sort ?? typeA) - Number(b.sort ?? typeB)
  })
})

function parseRemarks(remark?: string) {
  if (!remark) return []
  return remark.split('\n').map(line => line.trim()).filter(Boolean)
}

function isRecommended(item: ProductType) {
  return Number(item.type) === 1
}

async function fetchProducts() {
  loading.value = true
  loadError.value = false
  try {
    products.value = await queryProduct()
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

function onGoDownload() {
  router.push('/download')
}

onMounted(() => {
  fetchProducts()
})
</script>

<template>
  <section id="pricing" class="py-16 scroll-mt-20">
    <div class="portal-container">
      <div class="text-center max-w-2xl mx-auto mb-10">
        <UiTag theme="primary" size="small">PLANS &amp; DONATION</UiTag>
        <h2 class="text-2xl sm:text-3xl font-bold mt-3 mb-2 text-[var(--portal-text-primary)]">
          透明简单的计划与捐赠方案
        </h2>
        <p class="text-sm sm:text-base text-[var(--portal-text-secondary)] m-0">
          个人开发者可免费体验基础节点；如需高速带宽、不限隧道与全协议支持，可在客户端内按需捐赠支持项目持续运行。
        </p>
      </div>

      <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div v-for="n in 4" :key="n" class="ui-card p-6 space-y-4">
          <div class="h-5 w-24 ui-skeleton" />
          <div class="h-9 w-28 ui-skeleton" />
          <div class="space-y-2.5 pt-2">
            <div class="h-4 w-full ui-skeleton" />
            <div class="h-4 w-5/6 ui-skeleton" />
            <div class="h-4 w-4/6 ui-skeleton" />
          </div>
          <div class="h-9 w-full ui-skeleton mt-4" />
        </div>
      </div>

      <div v-else-if="loadError" class="max-w-xl mx-auto space-y-4 text-center">
        <UiAlert type="warning" title="实时价格加载失败">
          无法连接价格接口获取最新捐赠计划，请点击下方按钮重试，或下载客户端后在「订阅计划」页面查看实时价格。
        </UiAlert>
        <div class="flex justify-center gap-3">
          <UiButton theme="primary" @click="fetchProducts">重新加载价格</UiButton>
          <UiButton variant="outline" @click="onGoDownload">前往下载客户端</UiButton>
        </div>
      </div>

      <div v-else-if="sortedProducts.length === 0" class="py-8">
        <UiEmpty description="当前暂无可用计划，请前往客户端查看最新信息。" />
      </div>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        <div
          v-for="item in sortedProducts"
          :key="item.id"
          class="ui-card p-6 flex flex-col justify-between relative"
          :class="isRecommended(item) ? 'ui-card-active' : 'ui-card-hover'"
        >
          <span
            v-if="isRecommended(item)"
            class="absolute -top-3 right-4 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[var(--portal-primary)] text-[#0f1a14]"
          >
            推荐
          </span>

          <div>
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-[var(--portal-border)]">
              <h3 class="text-lg font-semibold m-0 text-[var(--portal-text-primary)]">{{ item.name }}</h3>
              <AppIcon
                :name="Number(item.type) === 0 ? 'check' : 'bolt'"
                :size="18"
                :class="Number(item.type) === 0 ? 'text-[var(--portal-primary)]' : 'text-[var(--portal-accent-yellow)]'"
              />
            </div>

            <div class="py-5">
              <template v-if="Number(item.type) === 0">
                <div class="font-mono-code text-3xl font-bold text-[var(--portal-text-primary)]">
                  ¥0 <span class="text-sm font-normal text-[var(--portal-text-muted)]">/ 永久</span>
                </div>
              </template>
              <template v-else>
                <div class="font-mono-code text-3xl font-bold text-[var(--portal-primary)]">
                  <span class="text-lg mr-0.5">¥</span>{{ item.price }}
                </div>
              </template>
            </div>

            <ul class="list-none p-0 m-0 space-y-2.5 text-sm text-[var(--portal-text-secondary)]">
              <li
                v-for="(line, idx) in parseRemarks(item.remark)"
                :key="idx"
                class="flex items-start gap-2"
              >
                <AppIcon
                  :name="Number(item.type) === 0 ? 'check' : 'bolt'"
                  :size="15"
                  class="text-[var(--portal-primary)] mt-1 shrink-0"
                />
                <span>{{ line }}</span>
              </li>
            </ul>
          </div>

          <div class="pt-5 mt-6 border-t border-[var(--portal-border)]">
            <UiButton
              :theme="isRecommended(item) ? 'primary' : 'default'"
              :variant="isRecommended(item) ? 'solid' : 'outline'"
              block
              @click="onGoDownload"
            >
              {{ Number(item.type) === 0 ? '免费体验' : '立即下载' }}
            </UiButton>
          </div>
        </div>
      </div>

      <div class="mt-8 text-center text-xs text-[var(--portal-text-muted)] space-y-1.5">
        <p class="m-0">以上捐赠计划均在 XGROK 客户端内完成，支持支付宝即时生效；下载客户端即可立即使用免费计划。</p>
        <p class="m-0">
          企业团队需要独立集群、自有域名与不限带宽？
          <RouterLink to="/enterprise" class="text-[var(--portal-primary)] no-underline hover:underline font-medium">
            查看企业私有化部署方案 →
          </RouterLink>
        </p>
      </div>
    </div>
  </section>
</template>
