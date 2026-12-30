# xgrok-portal 门户改版设计方案（Vue 3 + 现代深色极客工具风）

> 文档版本：v2.0（路线 A · 与客户端 1:1 视觉统一版，由 v1.2 Pixelium 方案收敛升级）  
> 适用项目：`xgrok-portal`（**Vue 3 + Vite + `vite-ssg` + TypeScript + Tailwind CSS v4**）  
> 视觉基准：100% 对齐 `xgrok-client`（`assets/软件界面`）现代深色极简工具风与翡翠绿品牌色系

---

## 一、现状诊断与改版决策

### 1.1 为什么收敛为「路线 A：现代深色极客工具风」

1. **品牌一致性**：`xgrok-client` 客户端真实界面为**现代深色极简工具风**（`8px` 微圆角、`1px` 细边框、翡翠绿 `#37D18A` 柔光反馈、清晰无衬线排版）。官网采用同源视觉语言，用户从官网浏览到下载打开客户端完全无缝衔接，零割裂感。
2. **企业 B 端信任感**：新增的「企业私有化部署（`/enterprise`）」面向企业研发负责人与运维团队，克制、精致、高对比度的现代深色工具美学比 8-bit 复古像素风更具专业感与安全托付感。
3. **极速首屏与 SEO 瘦身**：移除重型第三方 UI 组件库（`@pixelium/web-vue`）与 `880 KB` 像素字体，改为 **Tailwind CSS v4 + 极轻量原生 Vue 3 基础组件（`src/components/ui/`）**，打包体积直降 60%+，配合 `vite-ssg` 预渲染获得更佳的 Lighthouse 分数与搜索引擎抓取表现。

### 1.2 核心技术栈与能力目标

| 维度 | 选型与落地方式 |
|---|---|
| **框架与构建** | `Vue 3.5` + `Vite 6` + **`vite-ssg`** + `TypeScript` + `Vue Router 4` + `@unhead/vue` + `Tailwind CSS v4` |
| **组件策略** | 零重型 UI 库依赖；在 `src/components/ui/` 沉淀 9 个极简高复用原生组件（`UiButton`、`UiTag`、`UiDialog`、`UiDrawer`、`UiPopover`、`UiCollapse`、`UiAlert`、`UiEmpty`、`UiToast`、`UiBackTop`），完全 SSR 安全 |
| **图标与文档** | 现代线性 SVG 图标（`1.75px` 描边，与客户端 IconPark/MDI 风格一致）+ `markdown-it` + `axios` |
| **SEO 与预渲染** | `vite-ssg` 构建期预渲染全部 13 个静态路由（含首页、下载、企业版、更新日志、文档与协议）；`@unhead/vue` 注入路由级 `<title>` / `description` / OpenGraph；自动生成 `sitemap.xml` 与 `robots.txt` |
| **实时数据联动** | 版本号与更新日志对接 `/api/version/latest`、`/api/version/list`；**计划价格直连后台 `GET /api/product/query`** |
| **社群与商务转化** | 保留 **QQ 交流群图标**（`VITE_APP_qqGroupQr` 链接占位）、**GitHub Issues 反馈入口**，新增 `/enterprise` 企业私有化页（`VITE_APP_contactEmail` 邮箱占位） |

---

## 二、视觉设计系统（与 `xgrok-client` 1:1 统一）

### 2.1 色彩体系（Dark 默认，支持 Light 切换）

主色调与表面色阶直接取自 `xgrok-client/view/assets/css/main.less` 与客户端截图：

#### 品牌与语义色

| Token 名称 | Dark 默认值 | Light 对应值 | 对应客户端来源与用途 |
|---|---|---|---|
| `--portal-primary` | `#37D18A` | `#28B876` | 客户端主绿，Logo 底色、主 CTA 按钮、选中描边、在线状态点 |
| `--portal-primary-hover` | `#4CE09B` | `#3BD989` | 按钮与链接 Hover 高亮态 |
| `--portal-primary-active` | `#23A669` | `#1E945D` | 按钮 Active 按压态 |
| `--portal-primary-soft` | `rgba(55, 209, 138, 0.12)` | `rgba(59, 217, 137, 0.14)` | 带宽标签、在线徽章、选中态柔底 |
| `--portal-primary-glow` | `rgba(55, 209, 138, 0.24)` | `rgba(40, 184, 118, 0.18)` | POWER 开关与推荐卡片的柔和外发光 |
| `--portal-accent-amber` | `#FC6A07` | `#E85D00` | VIP 闪电图标、流量/统计数字强调、地区标签 |
| `--portal-accent-yellow` | `#F5B841` | `#D49312` | 节点闪电徽章、热门套餐标注 |
| `--portal-danger` | `#F56C6C` | `#E04848` | 延迟数值高亮、云厂商标签、错误警示 |
| `--portal-info` | `#409EFF` | `#2B85E4` | 文档提示、STCP 加密标签、Docker 标识 |

#### 中性表面与文字色阶

| Token 名称 | Dark 默认值 | Light 对应值 | 用途说明 |
|---|---|---|---|
| `--portal-bg-canvas` | `#18191B` | `#F8FAFD` | 页面最底层背景（Hero 局部叠加极淡翡翠绿径向微光与细网格） |
| `--portal-bg-surface` | `#212223` | `#FFFFFF` | 主容器、顶栏、文档侧栏背景（与客户端 `--container-bg` 一致） |
| `--portal-bg-card` | `#262729` | `#FFFFFF` | 卡片、弹窗、对比表背景（与客户端 `--primary-bg-3` 一致） |
| `--portal-bg-elevated` | `#2E3031` | `#F1F3F6` | 窗口顶栏、Hover 浮起态（与客户端 `--header-bg` 一致） |
| `--portal-bg-code` | `#141517` | `#1B1D20` | 终端代码块背景 |
| `--portal-border` | `#2F3136` | `#E5E8F0` | 精致 `1px` 默认边框（与客户端 `--border-color` 一致） |
| `--portal-border-hover` | `#43474F` | `#CBD2DC` | 次级悬停边框 |
| `--portal-text-primary` | `#EBEEF2` | `#242B3A` | 标题与核心正文 |
| `--portal-text-secondary` | `#9CA3AF` | `#565656` | 说明文字、卡片描述 |
| `--portal-text-muted` | `#6B7280` | `#86929A` | 辅助信息、时间戳、页脚备案号 |

### 2.2 现代极客造型与排版规范

1. **圆角与边框**：
   - 卡片与窗口容器：`border-radius: 12px`，`1px solid var(--portal-border)`。
   - 按钮、输入框、标签：`border-radius: 8px`（胶囊徽章 `9999px`）。
   - 选中/主推卡片：`1px solid var(--portal-primary)` + 柔和微光 `box-shadow: 0 0 0 1px rgba(55,209,138,0.25), 0 12px 32px -8px rgba(55,209,138,0.18)`，与客户端 `c1.webp` / `c4.webp` 保持完全一致。
   - 顶栏导航：半透明毛玻璃 `backdrop-filter: blur(12px)` + `1px` 底部分割线。
2. **字体体系**：
   - **全局无衬线字体**：`'Source Han Sans CN', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`（清晰现代、中英混排均衡，直接复用项目内置思源黑体）。
   - **数字与代码等宽字体**：`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`（版本号、延迟 `ms`、带宽 `Mbps`、端口映射、Docker 命令、终端日志，配合 `font-variant-numeric: tabular-nums` 对齐）。
3. **微动效规范**：克制顺滑的 `150ms~200ms cubic-bezier(0.2, 0.8, 0.2, 1)` 过渡；Hover 轻微上浮 `translateY(-2px)` 与边框提亮；在线状态点柔和呼吸脉冲。

---

## 三、信息架构与菜单项设计

### 3.1 顶部导航栏菜单（Sticky Glass Navbar，高度 64px）

```text
+-------------------------------------------------------------------------------------------------------------+
| [Logo] XGROK  v1.1.9-patch1      首页  功能特性  快速开始  计划方案  企业私有化  更新日志  文档      [QQ][GitHub][☀/☾][立即下载] |
+-------------------------------------------------------------------------------------------------------------+
```

| 位置 | 菜单项 / 控件 | 链接 / 行为 | 说明 |
|---|---|---|---|
| **左侧品牌区** | 圆形翡翠绿 Logo + `XGROK` + 版本胶囊 | 点击回 `/`；版本胶囊点击跳 `/changelog` | 与客户端左上角 Logo 形态一致；版本加载失败则隐藏胶囊 |
| **中间主导航** | `首页` | `/` | 门户主着陆页 |
| | `功能特性` | `/#features`（平滑滚动） | 核心能力矩阵与客户端实景预览 |
| | `快速开始` | `/#quickstart`（平滑滚动） | 桌面端 & Docker 三步上手 |
| | `计划方案` | `/#pricing`（平滑滚动） | 后台动态价格与捐赠方案 |
| | `企业私有化` | `/enterprise`（配精巧琥珀色 `PRO` 胶囊） | 企业私有化部署方案与邮箱咨询 |
| | `更新日志` | `/changelog` | 版本迭代时间轴 |
| | `文档` | `/docs` | 快速入门、安装排障与法律协议 |
| **右侧工具区** | **QQ 交流群图标** | 悬停/点击 `UiPopover` 弹出二维码（`VITE_APP_qqGroupQr` 占位） | 未填链接时展示精致占位卡片 |
| | **GitHub 图标** | 外链 `https://github.com/meterXu/xgrok` | 新窗口打开 |
| | **主题切换（`☀ / ☾`）** | 切换 Dark / Light 并持久化到 `localStorage` | 默认 Dark，与客户端一致 |
| | **主 CTA：`立即下载`** | 跳 `/download` | 翡翠绿实心圆角按钮 |

> **移动端（`< 1024px`）**：中间主导航收进右侧菜单按钮，点击展开右侧滑出抽屉 `UiDrawer`（包含全部导航、企业私有化、QQ 群与 GitHub Issues 入口）；顶栏保留 Logo、主题切换与「下载」按钮。

### 3.2 站点路由规划（Vue Router History + `vite-ssg` 预渲染）

| 路由路径 | 页面名称 | 页面组件 | 预渲染策略 | 核心职责 |
|---|---|---|---|---|
| `/` | 官网首页 | `views/home/HomeView.vue` | `vite-ssg` 预渲染 | 品牌传达、互动控制台预览、功能矩阵、截图预览、快速上手、动态价格、FAQ |
| `/download` | 下载中心 | `views/download/DownloadView.vue` | `vite-ssg` 预渲染 | 全平台安装包分发（Win / macOS Apple & Intel / Docker / Linux 预告）与排障入口 |
| `/enterprise` | 企业私有化部署 | `views/enterprise/EnterpriseView.vue` | `vite-ssg` 预渲染 | 现代矢量架构插画、企业优势、场景方案、公私对比、交付模式、邮箱商务咨询 |
| `/changelog` | 更新日志 | `views/changelog/ChangelogView.vue` | `vite-ssg` 预渲染外壳 | 现代时间轴展示 `/api/version/list` 完整版本迭代记录 |
| `/docs` | 帮助文档首页 | `views/docs/DocsView.vue` | `vite-ssg` 预渲染 | 默认展示「快速入门指南」与左侧完整目录 |
| `/docs/:slug` | 文档详情页 | `views/docs/DocsView.vue` | `includedRoutes` 全量预渲染 | 渲染快速入门与 4 篇 macOS/Windows 安装排障文档 |
| `/document/:type` | 法律与协议页 | `views/document/DocumentView.vue` | `includedRoutes` 全量预渲染 | **兼容现有路径**（`termsOfService`、`privacyAgreement`、`donationAgreement`），不破坏客户端内嵌链接 |
| `/:pathMatch(.*)*` | 404 兜底页 | `views/error/NotFoundView.vue` | 客户端兜底 | 简洁空态提示 + 返回首页按钮 |

### 3.3 页脚导航（Footer）

采用 4 列网格布局 + 底部版权备案条：
- **列 1（品牌与社群）**：翡翠绿 Logo + 一句话定位 + GPL-3.0 徽章 + **QQ 交流群图标（`UiPopover` 弹窗二维码）** + **GitHub Issues 反馈按钮（`https://github.com/meterXu/xgrok/issues`）**。
- **列 2（产品）**：下载中心、功能特性、计划方案、**企业私有化部署**、更新日志。
- **列 3（支持与反馈）**：快速入门指南、macOS 安装排障、Windows 拦截排障、开源仓库（GitHub）、**建议与问题反馈（GitHub Issues）**。
- **列 4（合规）**：服务条款（`/document/termsOfService`）、隐私策略（`/document/privacyAgreement`）、捐赠协议（`/document/donationAgreement`）。
- **底栏**：`© 2024-2026 XGROK` | `ICP备案号：苏ICP备20001603号-2`（保留工信部备案链接）。

---

## 四、核心页面布局与内容描述

### 4.1 首页（`/`）8 大区块

#### 区块 1：Hero 首屏区（12 栅格双栏：左 6 / 右 6，背景叠加克制的翡翠绿径向微光）

- **左侧内容**：
  - **状态胶囊**：呼吸绿点 + `开源免费 · v1.1.9-patch1`（版本加载失败时优雅降级为 `开源免费 · 跨平台`）。
  - **主标题**：副标 `简单 · 自由 · 安全`，主标 `你的应用，访问 无界限`（“无界限”翡翠绿渐变高亮）。
  - **副文案**：1~2 句精炼说明，点出核心价值（无需公网 IP、HTTP/HTTPS、TCP/UDP、STCP 加密、桌面端 + Docker 全覆盖）。
  - **主操作组**：
    - 主按钮（翡翠绿实心按钮）：智能识别操作系统（Windows 直接触发下载，macOS 弹出 Apple Silicon / Intel 选择弹窗），旁附「全部平台 →」跳 `/download`。
    - 次按钮（深色细边框按钮）：`Docker 部署`（打开 Docker Compose 弹窗，一键复制）。
  - **底部标签条**：`Windows 10/11`、`macOS Apple / Intel`、`Docker Web 面板`、`企业私有化部署 →`。
- **右侧互动控制台预览（`HeroSandbox.vue`）**：
  - 高保真复刻客户端首页的现代暗黑窗口（`12px` 圆角、红黄绿窗口点、节点卡片 `xgrok ⚡ 200Mbps`、`上海`、`阿里云`、实时延迟 `8.46 ms` 以及标志性的 **XGROK POWER 柔光开关**）。
  - 访客点击 POWER 开关可实时切换启动/待机状态，下方终端区域动态展示 HTTPS/TCP/STCP 隧道连通状态。

#### 区块 2：关键数据指标条（Stats Strip）

4 列圆角数据卡片（等宽数字 `tabular-nums`）：
- `5 种` 支持传输协议（HTTP / HTTPS / TCP / UDP / STCP）
- `200 Mbps` 高速节点峰值带宽
- `3 端` 全平台形态（Windows · macOS · Docker Web）
- `100%` 客户端核心开源（GPL-3.0）

#### 区块 3：核心功能特性矩阵（`#features`，3×2 现代圆角卡片网格）

| 卡片 | 线性图标 | 标题 | 内容描述 | 特性标签 |
|---|---|---|---|---|
| 1 | 地球 | **Web 网页穿透** | 一键将本地 Web 服务映射至公网 HTTPS 域名，支持自定义子域名与在线状态实时检测。 | `HTTP/HTTPS` `自动 SSL` |
| 2 | 端口插头 | **TCP / UDP 服务映射** | 轻松穿透 SSH、MySQL、远程桌面（RDP/VNC）、游戏联机等非 Web 服务，端口段灵活分配。 | `TCP` `UDP` |
| 3 | 加密锁 | **STCP 加密点对点** | 敏感内网服务不直接暴露公网端口，访问端与服务端需配对密钥方可建立加密隧道。 | `STCP` `零暴露` |
| 4 | 护盾 | **反向代理与隐私保护** | 内置本地反向代理引擎，支持透传或**隐藏真实客户端 IP**，无需额外配置 Nginx。 | `反向代理` `隐藏 IP` |
| 5 | 仪表盘 | **实时流量与延迟监控** | 客户端首页直观呈现节点往返延迟（ms）、实时上下行速率与累计流量，异常断线自动重连。 | `心跳保活` `可视化` |
| 6 | 容器 | **跨平台与 Docker Web** | 提供 Windows / macOS 原生桌面客户端（开机自启、托盘驻留）及 Docker Web 面板，NAS/软路由开箱即用。 | `Win/Mac` `Docker` |

#### 区块 4：客户端实景预览（`ClientShowcase.vue`）

- 胶囊分段选项卡（Segmented Control）切换 4 张真实客户端截图（`c1~c4.webp`）：`仪表盘总览` / `网页隧道` / `服务与加密隧道` / `计划与捐赠`。
- 随官网 Dark / Light 主题切换自动联动展示 `screenshots/dark/` 与 `screenshots/light/` 对应截图，支持点击灯箱放大查看。

#### 区块 5：三步快速上手（`#quickstart`）

分段切换「桌面客户端（Win / Mac）」与「Docker Web 部署（NAS / Linux）」：
- 桌面端：3 列编号步骤卡（`01 下载安装` → `02 登录选节点` → `03 按下 POWER 启动`）。
- Docker 端：3 步指引 + 现代终端代码块（`docker-compose.yml` / `docker run` 双 Tab + 一键复制）。

#### 区块 6：计划与捐赠方案（`#pricing`，对接后台价格接口）

- 调用后端 **`GET /api/product/query`** 动态获取并按 `type === 0`（免费计划）在前、`type >= 1` 按 `sort` 升序排列；`remark` 按 `\n` 拆分为逐条权益列表。
- **全状态覆盖**：
  - Loading：4 列圆角脉冲骨架卡（无布局抖动）。
  - Error：现代警告提示条 +「重新加载价格」与「前往下载客户端」按钮（不伪造假价格）。
  - Empty：空态提示。
- 卡片样式复刻客户端 `c4.webp` 风格（推荐卡片翡翠绿细边框 + 柔和外发光 + 右上角「推荐」徽章），底部注明“捐赠计划均在客户端内完成，支持支付宝即时生效”并附「查看企业私有化部署方案 →」引流。

#### 区块 7：常见问题与排障精选（`FaqSection.vue`）

现代手风琴折叠面板（`UiCollapse`），收录 macOS“已损坏”/“恶意软件”、Windows 误报/启动失败、Docker 挂载 5 大高频问题，内置一键复制终端命令与「查看完整图文详解 →」链接。

#### 区块 8：底部行动召唤 Banner（Bottom CTA）

翡翠绿微光描边圆角大卡片：主按钮「立即下载 XGROK」、次按钮「GitHub Issues 反馈」、社群入口「QQ 交流群」弹窗。

---

### 4.2 下载中心（`/download`）

- 顶部版本状态条（显示最新版本号 +「查看更新日志 →」）；版本接口异常时展示警告条并平滑降级至 GitHub Releases，**绝不隐藏下载按钮**。
- Windows（`.exe`）、macOS（Apple Silicon `arm64` + Intel `x64` 双按钮及 `xattr` 命令一键复制）、Docker（`docker-compose.yml` / `docker run`）、Linux（规划中占位）分区卡片。

### 4.3 企业私有化部署方案页（`/enterprise`）

面向企业 CTO、架构师与运维负责人，采用**现代暗黑科技感矢量拓扑插画 + 高可读性对比矩阵 + 商务邮箱转化**：

1. **企业 Hero 区（双栏）**：左栏价值主张与双 CTA（「获取私有化方案与报价」「了解交付模式」），右栏**现代矢量架构拓扑插画（`EnterpriseHeroIllustration.vue`）**——平滑圆角卡片、柔和翡翠绿/科技蓝渐变连接线与安全盾牌边界，清晰呈现企业 VPC 内独立部署的 `xgrok-rearend`、`xgrok-manage`、`MySQL` 与私有穿透节点，以及多端安全接入关系。
2. **4 大企业级核心优势**：数据 100% 自主可控、带宽与泛域名无上限、开箱即用的可视化管理后台（`xgrok-manage`）、容器化一键交付 & 品牌 OEM 定制。
3. **3 大典型企业应用场景（`EnterpriseScenarios.vue`）**：交替图文 + 每场景专属现代线性矢量插画（远程研发与 Webhook 联调 / 客户现场交付与边缘运维 / 分支机构与混合云互联）。
4. **公共版 vs 企业私有化对比表**：现代细边框对比矩阵，企业列以翡翠绿柔底高亮。
5. **交付模式（2 张方案卡）**：`标准私有化版` 与 `企业定制集成版` 清晰权益清单。
6. **商务联系咨询卡（`EnterpriseContactCard.vue`）**：展示预留邮箱 `VITE_APP_contactEmail`（未配置时显示占位提示），提供「一键复制邮箱」与 `mailto:` 直呼按钮，底部保留 QQ 交流群与 GitHub Issues 辅助沟通入口。

### 4.4 更新日志（`/changelog`）、帮助文档（`/docs/:slug`）与协议页（`/document/:type`）

- `/changelog`：调用 `GET /api/version/list`，以现代垂直时间轴展示历史版本（最新版本翡翠绿发光圆点）与 Markdown 变更详情，失败降级跳转 GitHub Releases。
- `/docs/:slug`：左侧 240px 固定目录栏（入门指南 / 安装与启动排障 / 法律与协议），右侧 780px 阅读容器；Markdown 文档放于 `src/content/doc/` 并通过 `?raw` 静态导入，保证 `vite-ssg` 构建期直出完整 HTML。
- `/document/:type`：向下兼容现有 `/document/termsOfService`、`/document/privacyAgreement` 并补全 `donationAgreement`，带顶部协议切换标签与返回首页入口。

---

## 五、交互细节与全状态覆盖规范

| 状态类型 | 触发场景 | 具体视觉与交互表现 |
|---|---|---|
| **Loading 态** | 版本号、价格列表、更新日志加载中 | 圆角脉冲骨架屏，预留固定高度避免 CLS 抖动 |
| **Error 降级态** | `/api/version/latest` 或 `/api/version/list` 失败 | 顶部展示柔和警告条，**下载按钮绝不隐藏**，自动降级跳转 GitHub Releases |
| **价格异常态** | `/api/product/query` 请求失败 | 展示警告条 +「重新加载价格」按钮，不回落硬编码假价格 |
| **Empty 态** | 更新日志/价格列表为空、文档 404 | 现代线性空态图标 + 清晰引导文案 + 「返回首页」按钮 |
| **Disabled 态** | Linux 桌面版按钮 | 降透明度 + 虚线细边框，`cursor-not-allowed` |
| **弹窗与抽屉** | macOS 架构选择、Docker 配置、截图灯箱、移动端导航 | 纯 Vue 3 `<Teleport to="body">` + `<Transition>`，支持 `Esc` 关闭、点击遮罩关闭、打开时锁 `body` 滚动 |
| **社群弹窗态** | 悬停/点击 QQ 图标 | 展示 `VITE_APP_qqGroupQr` 二维码；未填链接或加载失败时展示精致占位框并引导 GitHub Issues |
| **复制反馈态** | Docker 命令、macOS 命令、企业联系邮箱 | 按钮切为 `✓ 已复制`（2 秒）+ 顶部浮现轻量 Toast 提示 |

---

## 六、组件拆分与工程落地清单

### 6.1 Vue 3 工程目录结构（`xgrok-portal/`）

```text
xgrok-portal/
├── index.html                      # 防闪烁暗色主题脚本与基础 Meta
├── vite.config.ts                  # Vue 3 + Tailwind v4 + vite-ssg（13 路由预渲染 + sitemap.xml）
├── .env.template                   # VITE_APP_baseApi / VITE_APP_oss / VITE_APP_qqGroupQr / VITE_APP_contactEmail
├── public/
│   ├── robots.txt
│   ├── fonts/                      # SourceHanSansCN
│   └── screenshots/                # dark/ 与 light/ 客户端 WebP 截图
└── src/
    ├── main.ts                     # ViteSSG(App, { routes, scrollBehavior })
    ├── App.vue                     # Navbar + RouterView + Footer + UiToastHost + UiBackTop
    ├── content/doc/                # 3 篇法律协议 + 5 篇入门与排障 Markdown（?raw 导入）
    ├── styles/
    │   ├── tokens.css              # 客户端同源 Dark/Light 变量（#212223 / #37D18A / #FC6A07）
    │   └── main.css                # 字体、卡片微光、细网格背景与 Markdown 样式
    ├── api/
    │   ├── request.ts              # axios 封装
    │   └── index.ts                # versionLatest / versionList / queryProduct
    ├── libs/
    │   ├── hooks/                  # useTheme / useVersion / useCopy / usePlatform / useToast
    │   ├── types/index.ts
    │   └── data/                   # features / enterprise / faq / docsNav
    ├── components/
    │   ├── ui/                     # 轻量原生 Vue 3 基础组件（零重型 UI 库依赖，SSR 安全）
    │   │   ├── UiButton.vue
    │   │   ├── UiTag.vue
    │   │   ├── UiDialog.vue
    │   │   ├── UiDrawer.vue
    │   │   ├── UiPopover.vue
    │   │   ├── UiAlert.vue
    │   │   ├── UiEmpty.vue
    │   │   ├── UiToastHost.vue
    │   │   └── UiBackTop.vue
    │   ├── AppIcon.vue             # 现代线性 SVG 图标集（1.75px 描边）
    │   ├── Navbar.vue
    │   ├── Footer.vue
    │   ├── QqGroupPopover.vue
    │   ├── CodeBlock.vue
    │   └── DownloadDialog.vue
    ├── router/index.ts
    └── views/
        ├── home/                   # HomeView + 7 个子模块
        ├── enterprise/             # EnterpriseView + 现代矢量插画与邮箱咨询模块
        ├── download/DownloadView.vue
        ├── changelog/ChangelogView.vue
        ├── docs/DocsView.vue
        ├── document/DocumentView.vue
        └── error/NotFoundView.vue
```

### 6.2 前后端边界与依赖前提

| 数据项 | 来源 / 接口路径 | 状态 | 说明 |
|---|---|---|---|
| **最新版本号** | `GET /api/version/latest` | 已免鉴权 | 兼容后端裸对象返回，前端超时降级 GitHub Releases |
| **历史更新日志** | `GET /api/version/list` | 已免鉴权 | 用于 `/changelog` 现代时间轴 |
| **计划价格列表** | `GET /api/product/query` | 已放行并加匿名限定 | 匿名请求后端强制 `status=1, is_delete=0`，前端按 `type`/`sort` 渲染 |
| **QQ 交流群二维码** | `VITE_APP_qqGroupQr` | 环境变量占位 | 填入图片 URL 即生效 |
| **企业咨询邮箱** | `VITE_APP_contactEmail` | 环境变量占位 | 填入真实邮箱即生效并激活 `mailto:` 按钮 |
| **安装包下载** | `{VITE_APP_oss}/release/{version}/...` | OSS 分发 | 保留既有环境变量 |
| **帮助与协议文档** | `src/content/doc/*.md` | `?raw` 静态导入 | `vite-ssg` 构建期直接输出完整 HTML |

### 6.3 视觉切换实施清单（从 v1.2 切换至 v2.0 路线 A）

1. **移除 Pixelium 依赖**：从 `xgrok-portal/package.json` 卸载 `@pixelium/web-vue`，移除 `main.ts` 中的 Pixelium CSS 与 `fusion-pixel` 字体引用。
2. **沉淀轻量原生 `src/components/ui/` 与现代线性 `AppIcon.vue`**：统一 `8px~12px` 圆角、`1px` 细边框、毛玻璃顶栏与翡翠绿柔光卡片。
3. **升级业务组件与企业矢量插画**：替换页面中对 `@pixelium/web-vue` 组件的引用，将 `EnterpriseHeroIllustration.vue` 与 `EnterpriseScenarios.vue` 升级为现代平滑圆角矢量拓扑插画。
4. **回归验证**：运行 `npm run build`（`vue-tsc --noEmit && vite-ssg build`），确认 13 页预渲染通过且包体积大幅瘦身。
