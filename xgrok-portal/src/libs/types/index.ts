export interface VersionReleaseType {
    tag_name: string
    name?: string
    created_at?: string
    published_at?: string
    body?: string
    html_url?: string
}

export interface ProductType {
    id: string
    name: string
    type: number
    price: string
    remark?: string
    sort?: number
    status?: number
    is_delete?: number
}

export interface AssetType {
    id?: string
    name: string
    path: string
    type?: string
    size?: string
}

export interface PaginationDataType<T> {
    total: number
    records: T[]
    pagination?: {
        pageNumber: number
        pageSize: number
    }
}

export interface ResultType<T = any> {
    code?: number
    success?: boolean
    message?: string
    data?: T
}

export interface DocNavItemType {
    slug: string
    title: string
    category: 'guide' | 'troubleshoot' | 'legal'
    routePath: string
    description: string
    content: string
}

export interface FeatureItemType {
    key: string
    icon: string
    title: string
    description: string
    tags: string[]
}

export interface FaqItemType {
    id: string
    question: string
    answer: string
    command?: string
    docPath?: string
}

export interface EnterpriseCompareRowType {
    dimension: string
    publicPlan: string
    enterprisePlan: string
}
