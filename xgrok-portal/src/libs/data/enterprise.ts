import type { EnterpriseCompareRowType } from '@/libs/types'

export const enterpriseAdvantages = [
    {
        key: 'security',
        title: '数据 100% 自主可控',
        description: '所有账号、隧道配置与业务流量全部留在企业自有服务器或专有云内，彻底规避第三方公网中继的数据合规与泄露风险。',
        badge: '零外泄'
    },
    {
        key: 'bandwidth',
        title: '带宽与域名无上限',
        description: '自由绑定企业泛域名（如 *.dev.company.com）与商业/自签 SSL 证书，带宽仅受自有线路限制，不限隧道与终端数量。',
        badge: '独享资源'
    },
    {
        key: 'manage',
        title: '开箱即用的可视化管理后台',
        description: '完整交付 xgrok-manage 管理端，支持用户管理、节点监控、端口段分配、流量统计看板与 RBAC 权限控制，运维零门槛。',
        badge: '自带后台'
    },
    {
        key: 'delivery',
        title: '容器化交付 & 品牌 OEM 定制',
        description: '提供 Docker Compose 一键部署包，支持客户端与管理端 Logo、软件名称、默认服务器地址与私有化协议深度定制。',
        badge: '快速落地'
    }
]

export const enterpriseScenarios = [
    {
        key: 'dev',
        badge: 'SCENARIO 01',
        title: '远程研发与测试联调',
        description: '研发团队居家办公或异地协作时，安全暴露本地微服务用于微信/支付宝回调联调，或通过 STCP 加密隧道访问内网 GitLab、测试库与内部系统。',
        highlights: ['回调调试秒级生效', 'STCP 密钥级访问隔离', '无需频繁申请公网白名单']
    },
    {
        key: 'iot',
        badge: 'SCENARIO 02',
        title: '客户现场交付与边缘运维',
        description: '面向政企项目、工控主机与 IoT 边缘盒子，在客户内网部署轻量化 Docker 客户端，总部运维团队可按需远程排查故障，无需申请公网 IP 与复杂防火墙打洞。',
        highlights: ['单容器轻量化部署', '支持断线自动重连保活', '统一后台集中管控设备']
    },
    {
        key: 'branch',
        badge: 'SCENARIO 03',
        title: '分支机构与混合云互联',
        description: '以更低成本替代传统硬件 VPN，通过企业私有穿透集群快速打通总部机房、分支办公网与公有云 VPC，支持 Web / TCP / UDP 全协议覆盖。',
        highlights: ['不限终端与节点规模', '自定义企业泛域名访问', '支持反向代理隐藏源站 IP']
    }
]

export const enterpriseCompareRows: EnterpriseCompareRowType[] = [
    {
        dimension: '部署位置与数据隔离',
        publicPlan: '官方共享公网节点',
        enterprisePlan: '企业自有服务器 / 专有云，数据 100% 独立隔离'
    },
    {
        dimension: '带宽与隧道数上限',
        publicPlan: '按捐赠计划与共享节点带宽限制',
        enterprisePlan: '完全由企业自有带宽决定，隧道与终端数无上限'
    },
    {
        dimension: '域名与 SSL 证书',
        publicPlan: '使用官方默认二级域名',
        enterprisePlan: '支持绑定企业自有泛域名与自定义 SSL 证书'
    },
    {
        dimension: '管理后台（xgrok-manage）',
        publicPlan: '仅个人客户端自助管理',
        enterprisePlan: '完整交付独立管理后台，支持用户/节点/流量/权限审计'
    },
    {
        dimension: '品牌定制与集成',
        publicPlan: '标准 XGROK 品牌',
        enterprisePlan: '支持客户端 OEM 换标、私有化接口与定制集成'
    },
    {
        dimension: '技术支持与交付方式',
        publicPlan: '社区文档 / GitHub Issues / QQ 群',
        enterprisePlan: '提供部署包、架构咨询与专属技术支持响应'
    }
]

export const enterprisePackages = [
    {
        name: '标准私有化版',
        tag: '快速落地',
        summary: '适合中小型研发团队与运维部门，快速拥有独立的企业级内网穿透平台。',
        features: [
            '完整服务端控制面（xgrok-rearend）+ 穿透节点部署包',
            '完整可视化管理后台（xgrok-manage）',
            'Docker Compose 一键部署脚本与运维手册',
            '支持自定义企业泛域名、不限用户与隧道数',
            '提供部署协助与标准周期技术支持'
        ]
    },
    {
        name: '企业定制集成版',
        tag: '深度定制',
        summary: '适合有品牌 OEM、多区域集群或现有账号体系打通诉求的中大型企业。',
        features: [
            '包含标准私有化版全部能力',
            '桌面客户端与 Web 端品牌 OEM 定制（Logo / 名称 / 默认集群）',
            '支持企业自有认证体系（SSO / LDAP / OAuth2）对接评估',
            '多地域节点集群高可用架构方案咨询',
            '专属技术顾问与优先版本更新通道'
        ]
    }
]
