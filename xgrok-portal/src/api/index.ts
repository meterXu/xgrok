import request from './request'
import type { AssetType, PaginationDataType, ProductType, ResultType, VersionReleaseType } from '@/libs/types'
export const REPOSITORY_URL = 'https://github.com/meterXu/xgrok'
export const ISSUES_URL = 'https://github.com/meterXu/xgrok/issues'
export const RELEASES_URL = 'https://github.com/meterXu/xgrok/releases/latest'

export async function versionLatest(): Promise<VersionReleaseType | null> {
    const res: any = await request.get('/version/latest')
    const payload = res?.data?.tag_name ? res.data : res
    if (!payload?.tag_name) return null
    return {
        tag_name: String(payload.tag_name),
        name: payload.name,
        created_at: payload.created_at || payload.published_at || '',
        body: payload.body || '',
        html_url: payload.html_url || RELEASES_URL
    }
}

export async function versionList(): Promise<VersionReleaseType[]> {
    const res: any = await request.get('/version/list')
    if (Array.isArray(res)) return res
    if (Array.isArray(res?.data)) return res.data
    const values = Object.keys(res || {})
        .filter(key => /^\d+$/.test(key))
        .sort((a, b) => Number(a) - Number(b))
        .map(key => res[key])
    return values.filter(item => item && item.tag_name)
}

export async function queryProduct(): Promise<ProductType[]> {
    const res = await request.get<any, ResultType<PaginationDataType<ProductType>>>('/product/query', {
        params: {
            pageNumber: 1,
            pageSize: 20
        }
    })
    if (res?.success && Array.isArray(res.data?.records)) {
        return res.data.records
    }
    throw new Error(res?.message || '获取价格列表失败！')
}

export function detailAssets(name: string): Promise<ResultType<AssetType>> {
    return request.get<any, ResultType<AssetType>>('/assets/detail', {
        params: { name }
    })
}
