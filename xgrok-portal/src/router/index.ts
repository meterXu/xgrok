import type { RouteRecordRaw, RouterScrollBehavior } from 'vue-router'
import HomeView from '@/views/home/HomeView.vue'
import DownloadView from '@/views/download/DownloadView.vue'
import EnterpriseView from '@/views/enterprise/EnterpriseView.vue'
import ChangelogView from '@/views/changelog/ChangelogView.vue'
import DocsView from '@/views/docs/DocsView.vue'
import DocumentView from '@/views/document/DocumentView.vue'
import NotFoundView from '@/views/error/NotFoundView.vue'

export const routes: RouteRecordRaw[] = [
    {
        path: '/',
        name: 'Home',
        component: HomeView
    },
    {
        path: '/download',
        name: 'Download',
        component: DownloadView
    },
    {
        path: '/enterprise',
        name: 'Enterprise',
        component: EnterpriseView
    },
    {
        path: '/changelog',
        name: 'Changelog',
        component: ChangelogView
    },
    {
        path: '/docs',
        name: 'DocsIndex',
        component: DocsView
    },
    {
        path: '/docs/:slug',
        name: 'DocsDetail',
        component: DocsView
    },
    {
        path: '/document/:type',
        name: 'DocumentDetail',
        component: DocumentView
    },
    {
        path: '/:pathMatch(.*)*',
        name: 'NotFound',
        component: NotFoundView
    }
]

export const scrollBehavior: RouterScrollBehavior = (to, _from, savedPosition) => {
    if (savedPosition) return savedPosition
    if (to.hash) {
        return {
            el: to.hash,
            behavior: 'smooth',
            top: 72
        }
    }
    return { top: 0 }
}
