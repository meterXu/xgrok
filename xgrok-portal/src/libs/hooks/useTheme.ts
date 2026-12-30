import { ref } from 'vue'

const THEME_STORAGE_KEY = 'xgrok-portal-theme'
const theme = ref<'dark' | 'light'>('dark')
let initialized = false

function applyThemeToDom(next: 'dark' | 'light') {
    if (import.meta.env.SSR || typeof document === 'undefined') return
    const isDark = next === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    document.documentElement.setAttribute('data-theme', next)
}

export function initTheme() {
    if (initialized || import.meta.env.SSR) return
    initialized = true
    try {
        const saved = localStorage.getItem(THEME_STORAGE_KEY)
        theme.value = saved === 'light' ? 'light' : 'dark'
    } catch {
        theme.value = 'dark'
    }
    applyThemeToDom(theme.value)
}

export function useTheme() {
    function toggleTheme() {
        const next = theme.value === 'dark' ? 'light' : 'dark'
        theme.value = next
        if (!import.meta.env.SSR) {
            try {
                localStorage.setItem(THEME_STORAGE_KEY, next)
            } catch {
                // 忽略隐私模式存储限制
            }
            applyThemeToDom(next)
        }
    }

    return {
        theme,
        toggleTheme
    }
}
