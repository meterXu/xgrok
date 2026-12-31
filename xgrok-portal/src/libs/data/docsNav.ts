import quickStartMd from '@/content/doc/guides/quick-start.md?raw'
import macDamagedMd from '@/content/doc/guides/mac-damaged.md?raw'
import macMalwareMd from '@/content/doc/guides/mac-malware.md?raw'
import winPuaMd from '@/content/doc/guides/win-pua.md?raw'
import winStartFailMd from '@/content/doc/guides/win-start-fail.md?raw'
import termsOfServiceMd from '@/content/doc/termsOfService.md?raw'
import privacyAgreementMd from '@/content/doc/privacyAgreement.md?raw'
import donationAgreementMd from '@/content/doc/donationAgreement.md?raw'
import type { DocNavItemType } from '@/libs/types'

export const docNavItems: DocNavItemType[] = [
    {
        slug: 'quick-start',
        title: '快速入门指南',
        category: 'guide',
        routePath: '/docs/quick-start',
        description: '三步完成桌面客户端或 Docker Web 版部署与隧道启动。',
        content: quickStartMd
    },
    {
        slug: 'mac-damaged',
        title: 'macOS 提示“已损坏，无法打开”',
        category: 'troubleshoot',
        routePath: '/docs/mac-damaged',
        description: '通过 xattr 移除隔离属性解决 macOS 安全拦截问题。',
        content: macDamagedMd
    },
    {
        slug: 'mac-malware',
        title: 'macOS 提示“无法验证恶意软件”',
        category: 'troubleshoot',
        routePath: '/docs/mac-malware',
        description: '解决 macOS 无法验证 xgrok 或 xgrok-core 的隐私安全提示。',
        content: macMalwareMd
    },
    {
        slug: 'win-pua',
        title: 'Windows 提示“可能不需要的应用”',
        category: 'troubleshoot',
        routePath: '/docs/win-pua',
        description: '解决 Windows Defender 误报与放行操作步骤。',
        content: winPuaMd
    },
    {
        slug: 'win-start-fail',
        title: 'Windows 启动服务提示“启动失败”',
        category: 'troubleshoot',
        routePath: '/docs/win-start-fail',
        description: '排查端口占用、防火墙与内核启动失败问题。',
        content: winStartFailMd
    },
    {
        slug: 'termsOfService',
        title: '服务条款',
        category: 'legal',
        routePath: '/document/termsOfService',
        description: 'XGROK 服务使用条款与合规要求。',
        content: termsOfServiceMd
    },
    {
        slug: 'privacyAgreement',
        title: '隐私策略',
        category: 'legal',
        routePath: '/document/privacyAgreement',
        description: 'XGROK 用户数据收集与隐私保护说明。',
        content: privacyAgreementMd
    },
    {
        slug: 'donationAgreement',
        title: '捐赠协议',
        category: 'legal',
        routePath: '/document/donationAgreement',
        description: 'XGROK 项目捐赠与权益说明协议。',
        content: donationAgreementMd
    }
]

export const docNavMap = new Map<string, DocNavItemType>(
    docNavItems.map(item => [item.slug, item])
)

export const guideDocItems = docNavItems.filter(item => item.category === 'guide')
export const troubleshootDocItems = docNavItems.filter(item => item.category === 'troubleshoot')
export const legalDocItems = docNavItems.filter(item => item.category === 'legal')

export function findDocBySlug(slug: string): DocNavItemType | undefined {
    return docNavMap.get(slug)
}
