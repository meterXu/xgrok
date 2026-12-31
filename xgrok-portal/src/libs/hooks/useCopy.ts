import { ref } from 'vue'
import { useToast } from './useToast'

export function useCopy() {
    const copiedKey = ref('')
    const toast = useToast()
    let timer: ReturnType<typeof setTimeout> | null = null

    async function copyText(text: string, key = 'default', successTip = '已复制到剪贴板！') {
        if (import.meta.env.SSR || typeof navigator === 'undefined') return false
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text)
            } else {
                const textarea = document.createElement('textarea')
                textarea.value = text
                textarea.style.position = 'fixed'
                textarea.style.opacity = '0'
                document.body.appendChild(textarea)
                textarea.select()
                document.execCommand('copy')
                document.body.removeChild(textarea)
            }
            copiedKey.value = key
            toast.success(successTip)
            if (timer) clearTimeout(timer)
            timer = setTimeout(() => {
                copiedKey.value = ''
            }, 2000)
            return true
        } catch {
            toast.error('复制失败，请手动选中复制！')
            return false
        }
    }

    return {
        copiedKey,
        copyText
    }
}
