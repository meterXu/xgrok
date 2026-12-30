import { ref } from 'vue'

export interface ToastItemType {
    id: number
    type: 'success' | 'error' | 'info'
    message: string
}

const toasts = ref<ToastItemType[]>([])
let seq = 0

function pushToast(type: ToastItemType['type'], message: string, duration = 2400) {
    if (import.meta.env.SSR) return
    const id = ++seq
    toasts.value.push({ id, type, message })
    setTimeout(() => {
        toasts.value = toasts.value.filter(item => item.id !== id)
    }, duration)
}

export function useToast() {
    return {
        toasts,
        success: (msg: string) => pushToast('success', msg),
        error: (msg: string) => pushToast('error', msg),
        info: (msg: string) => pushToast('info', msg)
    }
}
