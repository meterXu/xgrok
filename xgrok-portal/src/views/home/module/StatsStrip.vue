<script setup lang="ts">
import { statsList } from '@/libs/data/features'
</script>

<template>
  <section class="py-6">
    <div class="portal-container">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          v-for="item in statsList"
          :key="item.label"
          class="ui-card p-5 text-center"
        >
          <div class="font-mono-code text-2xl sm:text-3xl font-bold text-[var(--portal-primary)]">
            {{ item.value }}<span class="text-base font-medium ml-0.5">{{ item.suffix }}</span>
          </div>
          <div class="text-sm font-semibold text-[var(--portal-text-primary)] mt-1.5">
            {{ item.label }}
          </div>
          <div class="text-xs text-[var(--portal-text-muted)] mt-1">
            {{ item.detail }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
