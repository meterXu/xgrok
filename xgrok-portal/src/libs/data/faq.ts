import type { FaqItemType } from '@/libs/types'

export const faqList: FaqItemType[] = [
    {
        id: 'mac-damaged',
        question: 'macOS 打开提示“已损坏，无法打开”怎么办？',
        answer: '由于开源软件未经过 Apple 商业公证，macOS 会为下载的应用添加 quarantine 隔离属性。在终端中执行下方命令移除隔离属性后即可正常打开：',
        command: 'sudo xattr -r -d com.apple.quarantine /Applications/xgrok.app',
        docPath: '/docs/mac-damaged'
    },
    {
        id: 'mac-malware',
        question: 'macOS 提示“Apple 无法验证是否包含恶意软件”如何处理？',
        answer: '前往「系统设置 → 隐私与安全性」，在底部安全提示栏中点击「仍要打开」，或查看完整图文排查指南解决 xgrok-core 内核拦截问题。',
        docPath: '/docs/mac-malware'
    },
    {
        id: 'win-pua',
        question: 'Windows 提示“找到可能不需要的应用”或被安全软件拦截？',
        answer: '内网穿透核心程序常被 Windows Defender 误判为潜在风险工具。可在 Windows 安全中心的「保护历史记录」中选择允许在设备上运行，并将安装目录加入排除项。',
        docPath: '/docs/win-pua'
    },
    {
        id: 'win-start-fail',
        question: 'Windows 启动隧道服务提示“启动失败”如何排查？',
        answer: '通常由本地代理端口被占用、xgrok-core 被安全软件隔离或网络防火墙阻断所致。请确认本地端口空闲并检查客户端日志面板输出。',
        docPath: '/docs/win-start-fail'
    },
    {
        id: 'docker-deploy',
        question: 'Docker 版启动后如何访问管理界面与持久化配置？',
        answer: '启动容器后，使用浏览器访问 http://<服务器IP>:8181/ 即可打开与桌面端一致的 Web 管理界面；请务必将宿主机目录挂载到容器内的 /xgrok/conf 以保留登录与配置信息。',
        docPath: '/docs/quick-start'
    }
]
