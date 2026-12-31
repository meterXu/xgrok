<script setup lang="ts">
const props = withDefaults(defineProps<{
  name: string
  size?: number | string
}>(), {
  size: 18
})
</script>

<template>
  <svg
    :width="props.size"
    :height="props.size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    class="inline-block shrink-0 align-middle"
    aria-hidden="true"
  >
    <template v-if="props.name === 'qq'">
      <path fill="currentColor" stroke="none" d="M12 2c-3.3 0-5.4 2.4-5.4 6.1 0 .6.1 1.2.1 1.8-1 .9-2 2.4-2 3.8 0 1 .4 1.8 1.2 1.8.4 0 .7-.2 1-.6.3 1 .9 1.9 1.6 2.5-.9.4-1.5 1-1.5 1.7 0 1 1.3 1.7 3.1 1.7 1 0 1.6-.3 1.9-.7.3.4.9.7 1.9.7 1.8 0 3.1-.7 3.1-1.7 0-.7-.6-1.3-1.5-1.7.7-.6 1.3-1.5 1.6-2.5.3.4.6.6 1 .6.8 0 1.2-.8 1.2-1.8 0-1.4-1-2.9-2-3.8 0-.6.1-1.2.1-1.8C17.4 4.4 15.3 2 12 2z" />
    </template>
    <template v-else-if="props.name === 'github'">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </template>
    <template v-else-if="props.name === 'sun'">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </template>
    <template v-else-if="props.name === 'moon'">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </template>
    <template v-else-if="props.name === 'menu'">
      <path d="M4 6h16M4 12h16M4 18h16" />
    </template>
    <template v-else-if="props.name === 'download'">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </template>
    <template v-else-if="props.name === 'docker'">
      <path d="M2 13h20c-.5 4-3.5 7-9 7-5.5 0-9.5-3-11-7Z" />
      <rect x="6" y="9" width="3" height="3" />
      <rect x="10" y="9" width="3" height="3" />
      <rect x="14" y="9" width="3" height="3" />
      <rect x="10" y="5" width="3" height="3" />
    </template>
    <template v-else-if="props.name === 'windows'">
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="3" width="8" height="8" rx="1" />
      <rect x="3" y="13" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
    </template>
    <template v-else-if="props.name === 'mac'">
      <path d="M12 6.5c1.5-2 4-2 5.5-.5 1.8 1.8 1.5 5.5-.5 9-1.2 2-2.5 3.5-4 3.5-.8 0-1.5-.5-2.5-.5s-1.7.5-2.5.5c-1.5 0-2.8-1.5-4-3.5-2-3.5-2.3-7.2-.5-9C5 4.5 7.5 4.5 9 6.5" />
      <path d="M12 6c0-2 1.2-3.5 3-4" />
    </template>
    <template v-else-if="props.name === 'linux'">
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M8 21h8M12 18v3" />
      <path d="m7 9 3 2-3 2M13 13h4" />
    </template>
    <template v-else-if="props.name === 'globe'">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8M3.6 15h16.8" />
      <path d="M12 3a14 14 0 0 0 0 18M12 3a14 14 0 0 1 0 18" />
    </template>
    <template v-else-if="props.name === 'plug'">
      <path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
    </template>
    <template v-else-if="props.name === 'lock'">
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </template>
    <template v-else-if="props.name === 'shield'">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </template>
    <template v-else-if="props.name === 'chart'">
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 5-6" />
    </template>
    <template v-else-if="props.name === 'cube'">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5M12 22V12" />
    </template>
    <template v-else-if="props.name === 'bolt'">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </template>
    <template v-else-if="props.name === 'check'">
      <polyline points="20 6 9 17 4 12" />
    </template>
    <template v-else-if="props.name === 'copy'">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </template>
    <template v-else-if="props.name === 'mail'">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </template>
    <template v-else-if="props.name === 'power'">
      <path d="M12 2v10" />
      <path d="M18.4 6.6a9 9 0 1 1-12.77.04" />
    </template>
    <template v-else-if="props.name === 'chevron-down'">
      <polyline points="6 9 12 15 18 9" />
    </template>
    <template v-else>
      <circle cx="12" cy="12" r="8" />
    </template>
  </svg>
</template>
