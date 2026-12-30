# 快速入门指南

欢迎使用 **XGROK**！通过以下三步，即可将本地电脑、NAS 或服务器中的服务安全映射到公网访问。

## 一、桌面客户端快速上手（Windows / macOS）

### 1. 下载并安装

前往 [下载中心](/download) 获取对应系统的安装包：

- **Windows**：双击运行 `xgrok-Setup-*.exe`，按向导完成安装。如遇到系统安全拦截提示，请参考 [Windows 报毒与拦截处理](/docs/win-pua)。
- **macOS**：打开 `.dmg` 镜像并将 `xgrok.app` 拖入「应用程序」目录。如首次打开提示“已损坏”，请参考 [macOS 已损坏处理指南](/docs/mac-damaged)。

### 2. 登录并选择节点

打开 XGROK 客户端，使用邮箱注册并登录账号。在首页可以看到当前可用的穿透节点列表（包含地区、运营商、带宽上限与实时延迟），点击即可切换节点。

### 3. 添加隧道并按下 POWER 启动

- **网页隧道（HTTP / HTTPS）**：填写本地服务端口与期望的子域名，系统会自动分配可访问的 HTTPS 地址。
- **服务隧道（TCP / UDP / STCP）**：适合 SSH、MySQL、远程桌面（RDP/VNC）及敏感内网服务的点对点加密访问。
- 配置完成后，点击首页右上角 **XGROK POWER** 开关，等待状态灯变绿即可立即访问。

## 二、Docker 容器快速部署（NAS / Linux 服务器）

如果你需要在群晖 NAS、软路由或 Linux 服务器上长期后台运行，推荐使用 Docker Web 版：

```bash
# 1. 创建配置持久化目录
mkdir -p /etc/xgrok/conf
```

```yaml
# 2. 创建 docker-compose.yml 并执行 docker compose up -d
version: "3"
services:
  xgrok:
    image: meterxu/xgrok:latest
    container_name: xgrok
    ports:
      - 8181:8181
    volumes:
      - /etc/xgrok/conf:/xgrok/conf
    restart: always
```

启动完成后，浏览器访问 `http://<你的服务器IP>:8181/` 即可在 Web 界面中完成登录、节点选择与隧道管理。
