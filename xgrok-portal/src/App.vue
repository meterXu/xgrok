<script setup lang="ts">
import { onMounted } from 'vue'
import Navbar from '@/components/Navbar.vue'
import Footer from '@/components/Footer.vue'
import UiToastHost from '@/components/ui/UiToastHost.vue'
import UiBackTop from '@/components/ui/UiBackTop.vue'
import { initTheme } from '@/libs/hooks/useTheme'
import { useVersion } from '@/libs/hooks/useVersion'

const { loadLatestVersion } = useVersion()

onMounted(() => {
  initTheme()
  loadLatestVersion()
})
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <Navbar />
    <main class="flex-1">
      <RouterView />
    </main>
    <Footer />
    <ClientOnly>
      <UiToastHost />
      <UiBackTop />
    </ClientOnly>
  </div>
</template>
