import type { FeatureItemType } from '@/libs/types'

export const featureList: FeatureItemType[] = [
    {
        key: 'web',
        icon: 'globe',
        title: 'Web 网页穿透',
        description: '一键将本地 Web 服务映射至公网 HTTPS 域名，支持自定义子域名与在线状态实时检测。',
        tags: ['HTTP/HTTPS', '自动 SSL']
    },
    {
        key: 'service',
        icon: 'plug',
        title: 'TCP / UDP 服务映射',
        description: '轻松穿透 SSH、MySQL、远程桌面（RDP/VNC）、游戏联机等非 Web 服务，端口段灵活分配。',
        tags: ['TCP', 'UDP']
    },
    {
        key: 'stcp',
        icon: 'lock',
        title: 'STCP 加密点对点',
        description: '敏感内网服务不直接暴露公网端口，访问端与服务端需配对密钥方可建立加密隧道。',
        tags: ['STCP', '零暴露']
    },
    {
        key: 'proxy',
        icon: 'shield',
        title: '反向代理与隐私保护',
        description: '内置本地反向代理引擎，支持透传或隐藏真实客户端 IP，无需额外配置 Nginx。',
        tags: ['反向代理', '隐藏 IP']
    },
    {
        key: 'monitor',
        icon: 'chart',
        title: '实时流量与延迟监控',
        description: '客户端首页直观呈现节点往返延迟（ms）、实时上下行速率与累计流量，异常断线自动重连。',
        tags: ['心跳保活', '可视化']
    },
    {
        key: 'docker',
        icon: 'cube',
        title: '跨平台与 Docker Web',
        description: '提供 Windows / macOS 原生桌面客户端（开机自启、托盘驻留）及 Docker Web 面板，NAS/软路由开箱即用。',
        tags: ['Win/Mac', 'Docker']
    }
]

export const statsList = [
    { label: '支持传输协议', value: 5, suffix: ' 种', detail: 'HTTP / HTTPS / TCP / UDP / STCP' },
    { label: '高速节点带宽', value: 200, suffix: ' Mbps', detail: '低延迟多区域线路可选' },
    { label: '全平台形态', value: 3, suffix: ' 端', detail: 'Windows · macOS · Docker Web' },
    { label: '客户端开源', value: 100, suffix: '%', detail: 'GPL-3.0 协议公开透明' }
]
