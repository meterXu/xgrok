import { onMounted, ref } from 'vue'

export type DetectedPlatform = 'windows' | 'macArm' | 'macIntel' | 'linux' | 'unknown'

async function detectMacArch(): Promise<'macArm' | 'macIntel'> {
    try {
        const nav = navigator as Navigator & {
            userAgentData?: {
                getHighEntropyValues?: (hints: string[]) => Promise<{ architecture?: string }>
            }
        }
        const high = await nav.userAgentData?.getHighEntropyValues?.(['architecture'])
        if (high?.architecture) {
            return high.architecture.toLowerCase().includes('arm') ? 'macArm' : 'macIntel'
        }
    } catch {
        // 忽略不支持高熵 UA 的浏览器
    }
    try {
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl')
        const debugInfo = gl?.getExtension('WEBGL_debug_renderer_info')
        const renderer = debugInfo ? String(gl?.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '') : ''
        if (/intel/i.test(renderer)) return 'macIntel'
        if (/apple/i.test(renderer)) return 'macArm'
    } catch {
        // 忽略 WebGL 不可用环境
    }
    return 'macArm'
}

export function usePlatform() {
    const platform = ref<DetectedPlatform>('unknown')

    onMounted(async () => {
        if (typeof navigator === 'undefined') return
        const ua = navigator.userAgent.toLowerCase()
        if (ua.includes('mac')) {
            platform.value = await detectMacArch()
        } else if (ua.includes('win')) {
            platform.value = 'windows'
        } else if (ua.includes('linux')) {
            platform.value = 'linux'
        }
    })

    return {
        platform
    }
}
