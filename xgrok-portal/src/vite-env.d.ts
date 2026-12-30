/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_APP_baseApi: string
    readonly VITE_APP_oss: string
    readonly VITE_APP_qqGroupQr?: string
    readonly VITE_APP_contactEmail?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
