import { ref } from 'vue'
import { RELEASES_URL, versionLatest } from '@/api'
import type { VersionReleaseType } from '@/libs/types'

const ossBase = import.meta.env.VITE_APP_oss || 'https://cdn.xdo.icu'

const latestRelease = ref<VersionReleaseType | null>(null)
const version = ref('')
const loading = ref(false)
const error = ref(false)
let fetchedAt = 0
const CACHE_TTL = 5 * 60 * 1000

function normalizeVersion(tagName: string) {
    return tagName.replace(/^v/i, '')
}

export function getDownloadInfo(type: 'windows' | 'macArm' | 'macIntel', ver: string) {
    if (!ver) {
        return { filename: 'xgrok-latest', url: RELEASES_URL, isFallback: true }
    }
    const clean = normalizeVersion(ver)
    const map = {
        windows: {
            filename: `xgrok-Setup-${clean}.exe`,
            url: `${ossBase}/release/${clean}/xgrok-Setup-${clean}.exe`,
            isFallback: false
        },
        macArm: {
            filename: `xgrok-${clean}-arm64.dmg`,
            url: `${ossBase}/release/${clean}/xgrok-${clean}-arm64.dmg`,
            isFallback: false
        },
        macIntel: {
            filename: `xgrok-${clean}.dmg`,
            url: `${ossBase}/release/${clean}/xgrok-${clean}.dmg`,
            isFallback: false
        }
    }
    return map[type]
}

export function triggerDownload(type: 'windows' | 'macArm' | 'macIntel') {
    if (import.meta.env.SSR || typeof document === 'undefined') return
    const info = getDownloadInfo(type, version.value)
    if (info.isFallback) {
        window.open(info.url, '_blank', 'noopener')
        return
    }
    const link = document.createElement('a')
    link.href = info.url
    link.download = info.filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
}

export function useVersion() {
    async function loadLatestVersion(force = false) {
        if (import.meta.env.SSR) return
        if (!force && version.value && Date.now() - fetchedAt < CACHE_TTL) return
        loading.value = true
        error.value = false
        try {
            const data = await versionLatest()
            if (data?.tag_name) {
                latestRelease.value = data
                version.value = normalizeVersion(data.tag_name)
                fetchedAt = Date.now()
            } else {
                error.value = true
            }
        } catch {
            error.value = true
        } finally {
            loading.value = false
        }
    }

    return {
        latestRelease,
        version,
        loading,
        error,
        loadLatestVersion,
        triggerDownload,
        getDownloadInfo
    }
}
