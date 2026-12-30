import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import fs from 'node:fs'

const DOC_SLUGS = [
    'quick-start',
    'mac-damaged',
    'mac-malware',
    'win-pua',
    'win-start-fail'
]

const LEGAL_TYPES = [
    'termsOfService',
    'privacyAgreement',
    'donationAgreement'
]

const STATIC_ROUTES = [
    '/',
    '/download',
    '/enterprise',
    '/changelog',
    '/docs',
    ...DOC_SLUGS.map(slug => `/docs/${slug}`),
    ...LEGAL_TYPES.map(type => `/document/${type}`)
]

export default defineConfig({
    plugins: [
        vue(),
        tailwindcss()
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, 'src')
        }
    },
    // @ts-expect-error vite-ssg 扩展配置项
    ssgOptions: {
        script: 'async',
        formatting: 'minify',
        includedRoutes() {
            return STATIC_ROUTES
        },
        onFinished() {
            const siteUrl = 'https://www.xdo.icu'
            const today = new Date().toISOString().slice(0, 10)
            const urls = STATIC_ROUTES.map(route => {
                const priority = route === '/' ? '1.0' : ['/download', '/enterprise'].includes(route) ? '0.9' : '0.7'
                return `  <url>\n    <loc>${siteUrl}${route}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${priority}</priority>\n  </url>`
            }).join('\n')
            const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
            const distDir = path.resolve(__dirname, 'dist')
            if (fs.existsSync(distDir)) {
                fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xml, 'utf-8')
            }
        }
    }
})
