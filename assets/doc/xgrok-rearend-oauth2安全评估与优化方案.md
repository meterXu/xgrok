# xgrok-rearend OAuth 2.0 安全性评估与优化方案

> **评估日期**：2026-12-17（**进度更新**：2026-12-18，P0/P1 代码加固已全部落地并上线生产环境）  
> **评估范围**：`xgrok-rearend` 认证与授权体系（`oauth2-server`、鉴权中间件、OAuth 接口、Token/User/Client/Email 服务及 WebSocket 鉴权），并交叉核对 `xgrok-client` 与 `xgrok-manage` 消费端契约  
> **核心约束**：**不改变现有整体架构（Koa + Prisma + `oauth2-server` + MySQL 单服务形态），不破坏现有前后端 HTTP/WebSocket 契约，不做破坏性数据库 Schema 变更**

---

## 一、评估结论摘要

**当前安全评级：中低危（受控）** —— 原高危评估中的 **P0-1 ~ P0-4、P1-1 ~ P1-5 全部代码侧修复与部分 P2 工程加固已于 2026-12-18 上线生产环境**；剩余待优化项集中在**存量沉睡账号密码离线迁移、运维侧网关/安全组配套、P2 工程项（CORS 统一、OAuth2 实例化优化、Token 哈希落库）及中长期契约演进**，详见 [第八章：线上落地进度与剩余待优化项](#八线上落地进度与剩余待优化项)。

> **历史基线说明（2026-12-17 初始评估结论）**：初始版本存在认证可绕过、任意账号可接管、管理端权限完全失守、凭据弱存储与明文日志泄漏四大结构性问题；现已按“零架构改动、零前端契约破坏、零 DDL 变更”原则完成 P0/P1 主体止血与纵深加固。

### 风险总览矩阵

| 编号 | 级别 | 问题类别 | 核心代码位置 | 当前状态（2026-12-18） |
| --- | --- | --- | --- | --- |
| **P0-1** | **致命** | 缺头/`NaN` 绕过 `validateToken` + `queryOAuthToken` 空 `WHERE` 退化，可无凭证冒充库中首个有效会话（影响 `/api/*` 与 `/oauth/refreshToken`） | `src/oauth/password/Model.js`<br>`src/service/oauthTokensService.js`<br>`src/oauth/controller/oAuthController.js` | **已上线**（含 `client_secret` 空串严校验与 `refreshToken` 严格头解析） |
| **P0-2** | **致命** | `authIgnores` 采用非锚定子串正则 `new RegExp(c).test(path)`，路径含白名单子串即跳过鉴权 | `src/middleware/routerResponse.js`<br>`src/config.js` | **已上线**（精确 `Set` + 严格 `/^\/web(\/|$)/` + `normalizePath` 小写/防 `..`） |
| **P0-3** | **致命** | `/oauth/changePwd` 未校验 `id` 与已验证邮箱归属 + 验证码不检 `status`、不判空、可重复使用，叠加 `/oauth/checkUserIsExist` 泄露 `user.id` 导致任意账号接管 | `src/oauth/controller/oAuthController.js`<br>`src/service/oauthUsersService.js`<br>`src/model/emailModel.js` | **已上线**（事务原子消费验证码、`username` 定位改密、吊销旧会话、占位符 `'exist'`） |
| **P0-4** | **致命** | Scope/RBAC 授权边界完全缺失：普通用户可用 `client_id=manage` 登录管理端并调用全部管理员接口，且用户侧资源存在水平越权（IDOR） | `src/oauth/password/Model.js`<br>`src/config/rbac.js`<br>`src/controller/*.js` | **已上线**（`manage` 强绑管理员、37 条管理路由 RBAC 含 `HEAD` 归一、四类资源 IDOR 隔离及缺 `id` 守卫） |
| **P1-1** | **高危** | 密码无盐 MD5 直接落库与等值比对；登录签名 `timestamp` 存在 `NaN` 绕过且时间窗配置存在千倍歧义 | `src/utils/security.js`<br>`src/oauth/password/Model.js`<br>`src/service/oauthService.js`<br>`scripts/migratePasswords.js` | **代码已上线，待执行离线迁移**（`$s1$` `scrypt` + 懒迁移 + `[1m,15m]` 钳位已生效；存量沉睡账号待跑 `migratePasswords.js`） |
| **P1-2** | **高危** | Token/验证码依赖 `Math.random()`；`refreshToken` 100 年有效期；刷新非原子；改密/禁号不吊销旧 Token；过期 Token 永不清理 | `src/utils/security.js`<br>`src/config.js`<br>`src/service/oauthService.js`<br>`src/works/childThread.js` | **核心已上线**（CSPRNG、`refreshToken` 30 天、`manage` `accessToken` 24h、原子轮换、改密/管理重置密码/禁删联动吊销、定时清理；Token `sha256` 落库列为待优化项） |
| **P1-3** | **高危** | WebSocket 握手鉴权未校验 Token 过期时间与用户/客户端启用状态，且缺少空值守卫 | `src/middleware/webSocket.js`<br>`src/service/oauthTokensService.js` | **代码已上线，待运维日志脱敏**（握手校验与主动断连已生效；Nginx/DCDN `?token=` 日志脱敏待运维收口） |
| **P1-4** | **高危** | 中间件全量明文打印 `headers`、`body`、`query` 与 `ctx.body`，实时泄露 Token、密码、验证码与密钥 | `src/middleware/routerResponse.js`<br>`src/utils/security.js` | **已上线**（全链路 `sanitizeForLog` 脱敏 + 异常响应收敛为通用 500） |
| **P1-5** | **高危** | OAuth 全部公开接口无频率限制与失败锁定 | `src/middleware/rateLimit.js`<br>`src/oauth/controller/oAuthController.js`<br>`src/index.js` | **代码已上线，待源站安全组收口**（2 层可信代理取真实 IP、容量受限滑动窗口、大小写归一化、注册限流前置已生效；源站仅放行 DCDN 回源 IP 待运维确认） |
| **P2-1** | **中危** | `NODE_ENV` 降级、CORS 头冲突过宽、异常泄露、`ResultModel` 参数错位、Prisma/OAuth2 重复实例化、停更依赖、残留 RSA 私钥 | `src/config.js`<br>`src/middleware/routerResponse.js`<br>`src/index.js` | **部分已上线，部分待优化**（`NODE_ENV` fail-closed、异常收敛、`ResultModel`、Prisma 单例、清理 `RSA.js` 等已完成；**CORS 统一、OAuth2 实例化优化、库演进待优化**） |

---

## 二、现状认知与前后端契约基线

### 2.1 现有认证与授权链路

```mermaid
flowchart TD
    Client["消费端 (xgrok-client / xgrok-manage)"] -->|"POST /oauth/authorize"| AuthCtrl["oAuthController.getToken"]
    AuthCtrl -->|"1. MD5(pwd+secret+ts)"| Sig["oauthService.compareSignature"]
    Sig -->|"2. oauth2-server token()"| Grant["PasswordGrantType"]
    Grant -->|"getClient / getUser / saveToken"| DB[("MySQL: oauth_clients / oauth_users / oauth_tokens")]

    Client -->|"GET/POST/PUT/DELETE /api/*"| MW["routerResponse 中间件"]
    MW -->|"RegExp 子串匹配 authIgnores"| Bypass{"命中白名单?"}
    Bypass -->|"是"| Next["进入 Controller"]
    Bypass -->|"否"| OAuthAuth["oauth2-server authenticate()"]
    OAuthAuth -->|"getAccessToken -> validateToken"| DB
    OAuthAuth -->|"仅写入 ctx.token，无角色/归属校验"| Next

    Client -->|"401 自动静默刷新 (仅 xgrok-client)"| Refresh["POST /oauth/refreshToken"]
    Refresh -->|"validateToken + delToken + createOAuthToken"| DB

    Client -->|"WS /websockets?token=...&clientId=..."| WS["middleware/webSocket.js"]
    WS -->|"detailToken (仅按 access_token 查表)"| DB
```

### 2.2 已核实的前后端契约（不可破坏边界）

通过核对 `xgrok-client/view/api/`、`xgrok-client/view/pages/` 与 `xgrok-manage/src/api/`，以下契约必须在优化过程中保持 **100% 兼容**：

1. **登录接口 `POST /oauth/authorize`**（`application/x-www-form-urlencoded`）：
   - 请求体：`grant_type="password"`、`scope="all"`、`username`、`password`（前端传 `md5(明文密码)`）、`client_id`（`app` / `web` / `manage`）、`client_secret`、`timestamp`（毫秒）、`signature`（`md5(password + client_secret + timestamp)`）。
   - 成功响应：`{ code: 200, success: true, message, data: { accessToken, accessTokenExpiresAt, refreshToken, refreshTokenExpiresAt, user } }`，过期时间为毫秒时间戳。
   - **关键事实**：`xgrok-manage/src/api/index.ts:55-68` 登录时传入 `client_id: "manage"`，**不传 `type` 字段**；且 `xgrok-manage` **未实现 401 自动刷新 Token**（见 `xgrok-manage/src/api/manage.ts` 与 `dealwithError.ts`）。
2. **业务接口鉴权头（`/api/*`）**：
   - 生产环境：`Authorization: Bearer <md5([realToken, time, 'isaacxu'].join(' '))>`、`X-Access-Token: <realToken>`、`X-Access-Time: <ms>`。
   - 开发环境：`Authorization: Bearer <realToken>`。
   - **状态码契约**：认证失效（缺 Token、签名无效、Token 过期）**必须返回 HTTP 401**，以触发 `xgrok-client` 的静默刷新与 `xgrok-manage` 的重登弹窗；权限不足（角色不符、越权访问）应返回 **HTTP 403**，避免前端误触发刷新死循环。
3. **刷新接口 `POST /oauth/refreshToken`**：
   - 请求头携带旧 Token 生成的 `Authorization` / `X-Access-Token` / `X-Access-Time`（`xgrok-client/view/api/manage.js:11` 每次请求均动态生成当前时间戳 `new Date().valueOf()`），请求体为 `{ refresh_token }`。
   - 响应体结构须保留 `data.accessToken`、`data.refreshToken`、`data.accessTokenExpiresAt`、`data.refreshTokenExpiresAt`、`data.user`（含 `username`、`id`、`type`）。
4. **注册、验码与找回密码链路**：
   - `GET /oauth/checkUserIsExist?username=...`：账号已存在返回 `{ success: false, data: <非空字符串>, message: '已被占用' }`；不存在返回 `{ success: true, data: null, message: '未被占用' }`。
     - **关键依赖**：`xgrok-client/view/pages/ForgotPassword.vue:35-36` 在 `res.success === false` 时执行 `form.id = res.data; validateRes['id'].valid = true`，随后将该 `id` 原样提交至 `/oauth/changePwd`。因此只需保证 `data` 为非空字符串（无需真实数据库 UUID）即可保持兼容。
   - `POST /oauth/validateCode`：`Register.vue:56` 与 `ForgotPassword.vue:49` 仅判断 `res.success && res.data` 为真，不依赖返回整条数据库记录。
   - `POST /oauth/changePwd`：请求体包含 `{ id, username, password: md5(明文), code }`。
   - `POST /oauth/register`：请求体包含 `{ username, password: md5(明文), code, client_id }`，响应体包含 `{ success: true, data: { accessToken, user: { id, username, type } } }`。
5. **WebSocket 握手**：
   - URL：`/websockets?token=<accessToken>&clientId=<deviceId>`；子协议头 `Sec-WebSocket-Protocol: isaacxu, app|web`。
6. **数据库字段长度约束（`prisma/schema.prisma`）**：
   - `oauth_users.password`：`VARCHAR(100)`（决定了后端新哈希格式总长度必须 `<= 100` 字节）。
   - `oauth_tokens.access_token` / `refresh_token`：`VARCHAR(300)`。

---

## 三、安全风险深度评估（按影响面降序）

### 3.1 【P0-1】空值/`NaN` 绕过签名校验叠加动态 `WHERE` 退化导致无凭证身份冒充

- **受影响模块**：`src/oauth/password/Model.js:72-108`、`src/service/oauthTokensService.js:11-41`、`src/oauth/controller/oAuthController.js:57-62`、`src/service/oauthUsersService.js:17-34`、`src/service/oauthClientsService.js:10-22`
- **根因分析**：
  1. **`validateToken` 缺少非空与数值合法性校验**：
     - `Model.js:103` 执行 `new Date().valueOf() - parseInt(time) > config.timestampDiff`。当请求未携带 `X-Access-Time`（`time === undefined`）或传入非数字时，`parseInt(time)` 返回 `NaN`，而 `NaN > config.timestampDiff` 恒为 `false`，直接绕过时间窗校验。
     - 随后 `Model.js:106` 执行 `md5([realToken, time, 'isaacxu'].join(' ')) === encryptToken`。在缺头情况下，`[undefined, undefined, 'isaacxu'].join(' ')` 恒为固定常量字符串 `"  isaacxu"`，任何外部调用方都能本地计算出匹配的 `Authorization` 头，使 `validateToken` 返回 `true`。
     - 此外，时间差未取绝对值（`Math.abs`），传入极大未来时间戳会使差值为负，永远小于 `config.timestampDiff`。
  2. **`queryOAuthToken` 动态 `WHERE` 空条件退化**：
     - 校验通过后，`Model.js:77` 在生产环境调用 `queryOAuthToken({ access_token: realToken })`（此时 `realToken` 为 `undefined`）。
     - `oauthTokensService.js:13-19` 对所有条件执行 `.filter(Boolean)`，全空时 `where.length === 0`，Line 39 输出 `Prisma.empty`，最终执行的 SQL **完全没有 `WHERE` 子句**，直接返回 `oauth_tokens` 表中连表匹配到的第一条记录（`recordRes[0]`）。
  3. **同类漏洞波及多个入口**：
     - `/oauth/refreshToken`（`oAuthController.js:59-62`）：同样调用 `validateToken`，且若请求体 `refresh_token` 为空串或缺失，`queryOAuthToken` 同样无 `WHERE` 返回第一条记录，进而直接删掉受害者旧会话并签发一组新的有效 `accessToken` + `refreshToken` 返回给调用方。同时 `ctx.req.headers['authorization'].split(' ')[1]` 未判空，缺头时会抛 `TypeError` 引发 500。
     - `OAuthClientsService.queryOAuthClients`（`oauthClientsService.js:10-19`）：当 `/oauth/register` 传入空或缺失 `client_id` 时，Prisma `findFirst` 会忽略 `undefined` 属性，退化为返回 `oauth_clients` 第一行。
     - `OAuthUsersService.queryOAuthUsers`（`oauthUsersService.js:17-33`）：若 `username` 为空，仅保留 `is_delete = 0`，同样返回首位有效用户。
- **具体后果**：未认证的外部访问者无需任何密码或合法 Token，即可直接通过认证中间件并冒充数据库中首个有效会话对应的用户（包括管理员），或通过 `/oauth/refreshToken` 直接接管并签发新会话。

### 3.2 【P0-2】`authIgnores` 非锚定正则匹配导致鉴权白名单绕过

- **受影响模块**：`src/middleware/routerResponse.js:50`、`src/config.js:14-34`
- **根因分析**：
  - `routerResponse.js:50` 使用 `config.authIgnores.some(c => new RegExp(c).test(ctx.request.path))`。
  - `config.authIgnores` 中的条目（如 `'/web'`、`'/api/redirect'`、`'/swagger-html'` 等）既未做正则元字符转义，也未加 `^...$` 起止锚定，等价于**路径任意位置子串包含即放行**。
  - 生产环境未移除 `'/swagger-html'`、`'/api/swagger-html'`、`'/api/swagger-json'`、`'/oauth/swagger-html'`、`'/oauth/swagger-json'` 放行条目（虽 `router/index.js:16` 仅在非生产注册 Swagger 路由，但规则本身构成冗余暴露面）。
- **具体后果**：任何包含 `/web` 等子串的接口路径（例如后续新增路径、或静态/路由路径解析差异场景）将直接跳过 `ctx.oauth.authenticate()`，导致受保护接口暴露在未认证状态下。

### 3.3 【P0-3】`/oauth/changePwd` 账号接管与邮箱验证码校验链全面失效

- **受影响模块**：`src/oauth/controller/oAuthController.js:152-187`、`src/service/oauthUsersService.js:36-107`、`src/model/emailModel.js:4-16`
- **根因分析**：
  1. **身份校验与更新目标解耦**：`oAuthController.js:168-169` 先用请求体中的 `username` 校验邮箱验证码（`_validateCode(userModel.username, code)`），但 `oauthUsersService.js:87-90` 更新密码时使用的条件却是**请求体可控的 `where: { id: userModel.id }`**，从未验证 `id` 是否对应刚通过验证码校验的 `username`。
  2. **未认证接口直接泄露用户主键**：`/oauth/checkUserIsExist`（在 `authIgnores` 中公开暴露，`oAuthController.js:158`）直接将目标用户的真实数据库主键 `res.id` 作为 `data` 返回。
  3. **验证码状态从未校验（一次性失效形同虚设）**：`EmailModel` 构造函数（`emailModel.js:14-15`）未赋予 `status = 1`、`is_delete = 0` 默认值，因此 `validateCode()` 传给 Prisma `findMany` 的 `where` 中 `status` 与 `is_delete` 均为 `undefined`（Prisma 自动忽略）。尽管 `register()` 和 `changePwd()` 事务里执行了 `status: status.disable`，但后续校验完全不检查 `status`，导致同一验证码在 5 分钟内可无限次重用。
  4. **验证码空值退化与跨用户误伤**：`changePwd` / `register` 未强制校验 `code` 为非空字符串，缺省 `code` 时 Prisma 会忽略 `code` 字段，匹配该邮箱下任意未过期记录；而失效语句 `ng_email.updateMany({ where: { code: validateCode } })` 未限定 `email`，会波及恰好同码的其他用户。
  5. **改密后未吊销旧会话**：`changePwd` 未清理该用户在 `oauth_tokens` 中的存量 Token，原被盗会话可继续长期有效。
- **具体后果**：任何外部人员只需使用自己的邮箱获取验证码，再配合 `/oauth/checkUserIsExist` 获取任意目标用户（含超级管理员）的 `id`，即可直接重置目标账号密码并完成账号完全接管。

### 3.4 【P0-4】OAuth 2.0 授权（Authorization）与 RBAC/归属校验完全缺失

- **受影响模块**：`src/oauth/password/Model.js:91-95`、`src/service/oauthService.js:23-38`、`src/oauth/controller/oAuthController.js:42-50` 及全部业务 `src/controller/*.js`
- **根因分析**：
  1. **Scope 形同虚设**：`Model.validateScope` 无条件放行任何 scope，鉴权中间件未校验 scope。
  2. **管理端登录门禁失效且存在先签发后校验缺陷**：
     - `xgrok-manage` 登录时传 `client_id: "manage"`，不传 `type`。`oauthService.js:28` 仅当 `ctx.request.body.type` 有值时才比对角色类型，导致任意普通用户都能用 `client_id: "manage"` 正常签发 Token。
     - 即使请求中传入了不匹配的 `type`，`oauthService.js:27` 已先调用 `ctx.oauth.token()` 将有效 Token 写入了 `oauth_tokens` 表，然后才返回 `null`；紧接着 `oAuthController.js:43-44` 在 `if (token)` 之前访问 `token.accessTokenExpiresAt.valueOf()` 引发空指针异常（500），但数据库中已成功残留可用 Token。
  3. **后端零处校验管理员角色（全局垂直越权）**：
     - 全仓库 `src/controller/` 中没有任何接口检查 `ctx.token.user.type === roleType.管理员`。
     - 任意普通用户持自己的 `accessToken` 即可直接调用全部后台管理接口：
       - `GET /api/user/query`、`GET /api/user/detail`（`oauthUsersService.detail` 直接返回含 `password` 字段的完整行）、`POST/PUT/DELETE /api/user`（修改/删除含管理员在内的任意账号）、`POST /api/user/notify`（全站推送）；
       - `GET /api/email/query`（**直接读取全站所有用户尚未过期的邮箱验证码**，进一步扩大任意账号接管面）、`POST/PUT/DELETE /api/email`（前端实际完全未调用该组接口）；
       - `GET /api/order/query`、`POST /api/order/manual`（任意伪造免费 VIP 订单）、`POST /api/order/refund`（发起支付宝退款）、`PUT/DELETE /api/order`；
       - `POST/PUT/DELETE /api/server`、`POST/PUT/DELETE /api/portRange`、`GET /api/system/*`（后台统计报表）。
  4. **用户侧资源普遍缺失归属校验（水平越权 IDOR）**：
     - `tunnelWebController`（`detail`/`edit`/`del`/`deleteBatch`）、`tunnelServiceController`（`detail`/`edit`/`del`/`deleteBatch`）、`clientController`（`detail`/`edit`/`del`）、`orderController`（`detail`/`check`/`close`）均直接按入参 `id` 操作，未核对记录 `creator === ctx.token.user.id`。
- **具体后果**：普通注册用户可直接越权获取管理员权限、读取全站验证码、篡改或删除任意用户/隧道/服务器配置、伪造 VIP 订单甚至触发退款。

### 3.5 【P1-1】密码弱存储（无盐 MD5）与登录签名校验缺陷

- **受影响模块**：`src/oauth/password/Model.js:29-43`、`src/service/oauthUsersService.js:43, 92, 160`、`src/service/oauthService.js:59-72`、`src/config.js:47`
- **根因分析**：
  1. **无盐 MD5 直接落库与等值比对**：前端对密码做一次 `md5(明文)` 后提交，后端直接原样写入 `oauth_users.password`，登录时仅做 `res.password !== password`。一旦数据库备份或读权限泄露，攻击者既可直接 Pass-the-Hash 登录，也可通过彩虹表快速还原明文。
  2. **登录签名防重放存在 `NaN` 绕过与配置单位错乱**：
     - `oauthService.compareSignature`（Line 61）使用 `Math.abs(new Date().valueOf() - parseInt(timestamp)) > config.timestampDiff`。若请求省略 `timestamp`（注意 `OauthModel.swaggerDocument` 中并未声明 `timestamp` 为必填）或传入非数字，表达式值为 `false`，直接绕过时间窗校验。
     - `config.js:47` 写为 `timestampDiff: process.env.timestampDiff || 86400, //24H`：默认值 `86400` 实际是 86.4 秒（误把秒当毫秒），而 `.env.template:15` 写为 `86400000`（24 小时），且读取环境变量未做 `Number()` 转换，同时 24 小时的重放窗口过于宽松。
  3. **公开客户端密钥**：`client_secret`（`abf7162029b76303d1ed302545a56b31`）与签名盐 `'isaacxu'` 均硬编码在开源仓库前端中，不能作为机密认证因子。
- **具体后果**：数据库泄露即等价于全员账号沦陷；登录请求在长窗口内可被重放。

### 3.6 【P1-2】Token 随机性不足、百年有效期与生命周期管理失控

- **受影响模块**：`src/utils/index.js:13-41`、`src/oauth/password/Model.js:23-28`、`src/config.js:37-38`、`src/middleware/routerResponse.js:12`、`src/service/oauthService.js:40-58`、`src/works/mainThread.js`
- **根因分析**：
  1. **非密码学安全随机数**：`randomUUID(true)` 与 6 位邮箱验证码 `randomNumber(111111, 999999)` 均基于 `Math.random()`，不具备密码学不可预测性。
  2. **Refresh Token 100 年有效期 + 生命周期配置冲突**：`config.js:38` 将 `refreshTokenExpiresTime` 设为 `3600 * 24 * 36500 * 1000`（100 年）；同时 `routerResponse.js:12` 配置 `accessTokenLifetime: 4 * 60 * 60`（4 小时，单位秒），与 `config.accessTokenExpiresTime`（7 天，单位毫秒）完全不一致，因 `Model.saveToken` 覆写了自定义 `expiresTime` 而被掩盖。
  3. **刷新流程非原子且缺乏绑定校验**：`oauthService.refreshToken` 先查、再 `delToken`、再 `createOAuthToken`，未使用数据库事务，并发刷新可能触发 `P2025` 报错或删库后创建失败导致会话丢失；且未校验请求头中旧 `accessToken` 与 body 中 `refresh_token` 是否属于同一条记录。
  4. **缺乏主动吊销与过期清理**：改密、禁用用户、删除用户时未删除 `oauth_tokens` 记录；每次登录均插入新行，且 `mainThread.js` / `childThread.js` 从未执行过期 Token 清理，长期运行会导致表膨胀。
  5. **Token 明文存库**：`oauth_tokens` 表直接存储明文 `access_token` / `refresh_token`。
- **具体后果**：Token 泄露后长达百年有效且无法随改密/封禁失效；高并发刷新存在竞态异常；Token 存在被预测及表膨胀风险。

### 3.7 【P1-3】WebSocket 鉴权绕过过期与用户状态校验

- **受影响模块**：`src/middleware/webSocket.js:24-34, 108`、`src/service/oauthTokensService.js:140-146`
- **根因分析**：
  - `webSocket.js:30` 调用 `detailToken(token)` 直接按 `access_token` 查单表，**不检查 `access_token_expires_at` 是否已过期**，也**不关联 `oauth_users` / `oauth_clients` 检查启用状态与逻辑删除标记**。
  - 未对 `token` 做非空校验，且 `webSocket.js:108` 存在逻辑缺陷（`client.client_id === client.client_id` 永真）。
  - Query 参数传明文 `token` 易落入反向代理访问日志。
- **具体后果**：已过期 Token 或被禁用账号仍可建立并保持 WebSocket 长连接，持续接收服务端通知推送。

### 3.8 【P1-4】生产日志全量明文记录敏感凭据

- **受影响模块**：`src/middleware/routerResponse.js:24-26, 36-38, 45-49`
- **根因分析**：中间件对除 `/api/server/checkServerOnline` 外的全部请求无差别打印完整 `headers`、`query`、`body` 以及响应 `ctx.body`。
- **具体后果**：`Authorization`、`X-Access-Token`、`password`、`client_secret`、`refresh_token`、邮箱验证码 `code` 以及新签发的 `accessToken` / `refreshToken` 全部明文落盘，日志泄露即全站会话与凭据泄露。

### 3.9 【P1-5】认证与验证码接口缺乏频控与失败锁定

- **受影响模块**：`src/oauth/controller/oAuthController.js` 全部 7 个接口
- **根因分析**：无 IP/账号维度速率限制与错误次数限制；`/oauth/sendValidateCode` 未校验发送冷却间隔与邮箱格式（`isEmail`），且 5 分钟内可反复触发邮件发送；6 位验证码无错误锁定，易在有效期内在线爆破；登录接口区分输出 `'该用户不存在！'` / `'密码错误！'` / `'该用户已被禁用！'`。
- **具体后果**：面临账号撞库、6 位验证码爆破、Resend 邮件额度耗尽及批量账号枚举风险。

### 3.10 【P2-1】配置安全基线、工程健壮性与附带发现

1. **`NODE_ENV` 缺省回退 `'development'` 触发鉴权静默降级**（`config.js:9` + `Model.js:78, 97`）：一旦生产部署漏设 `NODE_ENV=production`（或带尾部空格），系统直接跳过 `validateToken` 签名验证、跳过邮件发送并开放 Swagger。
2. **CORS 头冲突且过宽**（`src/index.js:27` + `src/middleware/routerResponse.js:41-44`）：重复设置 `Access-Control-Allow-Origin: *` 与 `Access-Control-Allow-Credentials: true`（违反 Fetch/CORS 规范），且未包含自定义头 `Authorization`/`X-Access-Token`/`X-Access-Time`。
3. **全局异常信息泄露**（`routerResponse.js:61-65`）：将 `err?.meta?.cause || err?.message` 直接回传前端，易暴露 Prisma/MySQL 表名、约束名或堆栈细节。
4. **`ResultModel` 参数错位**（`oAuthController.js:119, 172`）：`new ResultModel('验证码错误或已过期', false)` 少传 `data` 参数，导致 `message` 为 `false`、`success` 为 `undefined`，被 `ctx.fail` 覆盖为 `'请求失败！'`。
5. **每请求新建 `OAuth2` 实例与多处 `new PrismaClient()`**（`routerResponse.js:9-13` 及 19 个 Service 文件）：高并发认证路径上易造成数据库连接池耗尽与无谓对象分配。
6. **停更依赖与历史私钥残留**：`oauth2-server@^3.1.1` 已多年归档停更；仓库中存在未被引用的 `src/common/RSA.js`（硬编码 1024-bit RSA 私钥及不安全 `RSA_PKCS1_PADDING`），建议直接移除（已确认 `src/keys/production/alipayApp/private-key.pem` 非线上真实密钥，无凭据泄露风险）。

---

## 四、不改变架构与前后端契约的优化方案

### 4.1 架构边界与新增内部组件

严格保持现有 `Koa + Prisma + oauth2-server + MySQL` 架构及目录分层规范（`middleware/`、`oauth/`、`service/`、`utils/`），仅在后端内部新增 3 个高内聚、可单测的轻量模块，**零外部依赖新增、零数据库 DDL 变更、零前端代码改动**：

```text
xgrok-rearend/src/
├── utils/
│   ├── prisma.js          # [新增] 全局单例 PrismaClient，消除 19 处重复连接池
│   └── security.js        # [新增] scrypt 密码哈希/校验、CSPRNG 生成器、timingSafeEqual、日志脱敏
├── config/
│   └── rbac.js            # [新增] 声明式路由权限策略表（精确白名单 + 管理员独占路由 + 资源归属策略）
├── middleware/
│   ├── rateLimit.js       # [新增] 进程内滑动窗口限流中间件（预留 Store 接口，未来可无缝切 Redis）
│   ├── routerResponse.js  # [改造] 精确白名单 + RBAC 守卫 + 日志脱敏 + 异常收敛 + CORS 清理
│   └── webSocket.js       # [改造] 复用 queryOAuthToken + 过期时间/状态校验 + 修复 line 108 bug
├── oauth/
│   ├── controller/oAuthController.js  # [改造] 修复 changePwd/register/refreshToken/checkUserIsExist/ResultModel
│   └── password/Model.js              # [改造] 严格 validateToken + scrypt 懒迁移 + CSPRNG + client 角色门禁
└── service/
    ├── oauthService.js        # [改造] 事务原子 refreshToken + 绑定校验 + compareSignature 严校验
    ├── oauthTokensService.js  # [改造] 空条件拒查守卫 + 按用户批量吊销 + 过期清理
    ├── oauthUsersService.js   # [改造] 空条件拒查守卫 + 改密按 username 定位 + 吊销旧 token + detail 脱敏
    └── oauthClientsService.js # [改造] 空条件拒查守卫 + 强制 status=1 & is_delete=0
```

---

### 4.2 阶段一：P0 紧急止血（优先级最高，可 1 天内独立上线）

#### 1. 封堵 `validateToken` / `compareSignature` 空值与 `NaN` 绕过
- **改造位置**：`src/oauth/password/Model.js`、`src/service/oauthService.js`
- **关键规则**：
  - 所有参与签名与认证的输入（`encryptToken`、`realToken`、`time`、`password`、`client_secret`、`timestamp`、`signature`）必须先校验为**非空字符串**（`typeof v === 'string' && v.trim().length > 0`），任一为空立即返回 `false`。
  - 时间戳校验使用正则 `/^\d{10,15}$/` + `Number(time)` + `Number.isFinite(ts)`，且采用**双向窗口** `Math.abs(Date.now() - ts) <= config.timestampDiff`（同时拒绝过旧与过远未来的时间戳）。
  - 摘要比对统一使用 `crypto.timingSafeEqual`（先校验 Buffer 长度相等，避免抛错）。
  - `/oauth/refreshToken` 不再跳过时间戳校验（已核实 `xgrok-client/view/api/manage.js:11` 每次请求都会生成新的 `X-Access-Time`），且安全地解析 `Authorization` 头（避免 `split` 空指针）。

#### 2. 强制所有认证查询 Service 增加“空条件即拒绝”守卫
- **改造位置**：`src/service/oauthTokensService.js`、`src/service/oauthUsersService.js`、`src/service/oauthClientsService.js`
- **关键规则**：
  - `queryOAuthToken(query)`：在组装 `where` 后，若 `where.length === 0`，**直接 `return null`**，绝不发出无 `WHERE` 的全表查询；且对于按 `access_token` 或 `refresh_token` 的查询，要求对应字符串非空。
  - `queryOAuthUsers(query)`：必须显式包含非空 `username`（或 `id`），否则直接 `return null`。
  - `queryOAuthClients(query)`：必须显式包含非空 `client_id`（鉴权场景还须包含非空 `client_secret`），且强制附加 `status: status.enable, is_delete: isDelete.false` 条件；缺参直接 `return null`。

#### 3. 重构 `authIgnores` 为精确匹配 + 受控前缀匹配
- **改造位置**：`src/config.js`、`src/middleware/routerResponse.js`
- **关键规则**：
  - 在匹配前对 `ctx.request.path` 规范化（拒绝包含 `..` 或异常空字节，剥离末尾多余斜杠 `/` 但保留根路径）。
  - 拆分为：
    - `authIgnoreExact`（`Set` 精确匹配）：`/api/gateway`、`/api/gateway/notify`、`/api/redirect`、`/api/server/checkServerOnline`、`/api/version/latest`、`/api/version/list`、`/oauth/authorize`、`/oauth/refreshToken`、`/oauth/sendValidateCode`、`/oauth/register`、`/oauth/validateCode`、`/oauth/checkUserIsExist`、`/oauth/changePwd`。
    - `authIgnorePrefixes`（严格前缀正则）：仅 `/^\/web(\/|$)/`；Swagger 路径（`/swagger-html`、`/api/swagger-html` 等）仅当 `config.NODE_ENV === 'development'` 时加入精确白名单，生产环境彻底关闭放行。

#### 4. 修复 `/oauth/changePwd`、`/oauth/validateCode`、`/oauth/register` 与 `/oauth/checkUserIsExist`
- **改造位置**：`src/oauth/controller/oAuthController.js`、`src/service/oauthUsersService.js`、`src/model/emailModel.js`
- **关键规则**：
  1. **`_validateCode(email, code)`**：
     - 入参 `email`、`code` 任一非空校验不通过直接返回 `null`；
     - 查询 `ng_email` 时强制带条件 `email`、`code`、`status: status.enable`、`is_delete: isDelete.false`、`expire_time: { gt: Date.now() }`；
     - `/oauth/validateCode` 校验通过仅返回 `new ResultModel(true, null, true)`，不再暴露整条数据库记录（完全兼容前端 `res.success && res.data` 判断）。
  2. **`POST /oauth/changePwd`**：
     - **完全忽略前端提交的 `body.id`**，改为以已通过 `_validateCode` 校验的 `userModel.username` 查出对应有效用户（`username` + `is_delete: 0`）；
     - 同一 Prisma 事务内完成三件事：① 按该用户真实 `id` 更新新密码；② 仅将 `where: { email: userModel.username, code }` 置为 `status: status.disable`；③ **`prisma.OAuthTokens.deleteMany({ where: { user_id: user.id } })` 立即吊销该用户所有旧会话**，并通知 `global.webSocket` 断开其活跃连接。
  3. **`POST /oauth/register`**：
     - 必须校验 `client_id` 为允许注册的客户端白名单（仅允许 `'app'` / `'web'`，禁止 `'manage'`）；
     - 事务内失效验证码同样限定 `where: { email: userModel.username, code }`；
     - 修复 `oAuthController.js:119, 172` 的 `ResultModel` 传参错位为 `new ResultModel(null, '该邮箱已注册', false)` 与 `new ResultModel(null, '验证码错误或已过期', false)`。
  4. **`GET /oauth/checkUserIsExist`**：
     - 账号已存在时返回 `new ResultModel('exist', '已被占用', false)`，不再泄露数据库真实 `user.id`（实测完全满足 `ForgotPassword.vue:35-36` 与 `Register.vue:40-45` 的前端逻辑）。

#### 5. 补齐 OAuth 客户端角色隔离 + 全局 RBAC 守卫 + IDOR 资源归属校验
- **改造位置**：`src/config/rbac.js`、`src/middleware/routerResponse.js`、`src/oauth/password/Model.js`、`src/oauth/controller/oAuthController.js`、`src/service/oauthUsersService.js`、相关业务 Controller/Service
- **关键规则**：
  1. **客户端与角色强绑定（先校验、后落库）**：
     - 已确认 `oauth_clients` 仅包含 `app`、`web`、`manage` 三个客户端。在 `Model.saveToken` 执行前（或 `Model.validateScope` 阶段），强制白名单校验 `client_id ∈ ['app', 'web', 'manage']`，且 `client.client_id === 'manage'` 时仅允许 `user.type === roleType.管理员`；同时若请求体传了 `type`，也在落库前校验 `user.type === parseInt(type)`，不匹配直接抛出 `new OAuthError('该用户没有登录权限！', { code: 403 })`，避免无效登录污染 `oauth_tokens` 表，并修复 `oAuthController.js:43-45` 的空指针顺序。
  2. **管理端路由 RBAC 守卫（基于前端真实调用矩阵精确划分，不误伤 `xgrok-client`）**：
     - 在 `routerResponse.js` 完成 `ctx.oauth.authenticate()` 之后、进入 `await next()` 之前，对照 `src/config/rbac.js` 校验管理端独占路由，非管理员（`ctx.token.user.type !== roleType.管理员`）直接返回 **HTTP 403** `ResultModel(null, '无权访问该接口！', false, 403)`：

     | 类别 | 管理端独占路由（要求 `user.type === roleType.管理员`） | 共享/用户侧路由（普通用户可访问，但需数据隔离） |
     | --- | --- | --- |
     | **用户** | `GET /api/user/query`、`GET /api/user/detail`、`POST/PUT/DELETE /api/user`、`GET /api/user/manage/*`、`POST /api/user/notify` | `GET /api/user/tunnelWebConfig`、`tunnelServiceConfig`、`queryPayPlan`、`queryTunnelCount`、`queryTunnelStatistics`、`checkName`、`checkPort`、`checkWeb`、`checkService`、`getRandomSubName`、`validateServerNameAndSecret` |
     | **邮件验证码** | `GET/POST/PUT/DELETE /api/email*`（已确认无任何内外部调用方，建议直接下线或仅管理员独占） | 无 |
     | **订单** | `GET /api/order/query`、`POST /api/order/manual`、`POST /api/order/refund`、`PUT/DELETE /api/order` | `POST /api/order`、`GET /api/order/detail`、`GET /api/order/check`、`PUT /api/order/close`（需校验 `order.creator === ctx.token.user.id`） |
     | **服务器/端口** | `POST/PUT/DELETE /api/server`、`POST/PUT/DELETE /api/portRange` | `GET /api/server/query`、`GET /api/server/detail`、`GET /api/portRange/query`、`GET /api/portRange/getFreePort` |
     | **系统统计** | `GET /api/system/numberStatistics`、`salesVolumeStatistics`、`productSales`、`userOrderTop`、`userTunnelTop`、`tunnelUsage`、`serverUsage` | `GET /api/system/checkTcpLatency`、`GET /api/system/speedAndTraffic` |
     | **商品/字典/优惠券** | 写操作（`POST/PUT/DELETE`）全部管理员独占 | `GET /api/product/query`、`GET /api/product/detail`、`GET /api/sysDict/query`、`GET /api/assets/detail` |

  3. **资源归属校验（IDOR 防护）与字段脱敏**：
     - `tunnelWeb`、`tunnelService`、`client`、`order` 的 `detail`/`edit`/`del`/`deleteBatch`/`close`/`check`：若 `ctx.token.user.type !== roleType.管理员`，所有查询与写条件强制追加 `creator = ctx.token.user.id`。
     - `oauthUsersService.detail`：Prisma `select` 明确排除 `password` 字段，防止管理员端接口也意外回传密码哈希。

---

### 4.3 阶段二：P1 纵深加固（1 周内平滑迁移，零前端改动）

#### 1. 后端透明 `scrypt` 加盐慢哈希 + 存量密码无感迁移
- **设计思路**：前端仍按原契约提交 `password = md5(明文)`，后端将其视为“输入口令”，使用 Node.js 内置 `crypto.scrypt` 做服务端加盐慢哈希，**不引入任何 C++ 原生编译依赖，不改动 `VARCHAR(100)` 列宽**：
  - 存储格式：`$s1$<saltBase64Url(22位)>$<keyBase64Url(43位)>`
  - 参数：`salt = crypto.randomBytes(16)`，`keylen = 32`，`N = 16384, r = 8, p = 1`
  - 总长度：`4 + 22 + 1 + 43 = 70` 字符（远小于 `VARCHAR(100)` 上限）
- **平滑迁移双策略**：
  - **运行时双栈校验 + 懒迁移**：`Model.getUser` 校验时，若库中值以 `$s1$` 开头，走 `scrypt` + `timingSafeEqual`；若为旧 32 位 hex MD5，走 `timingSafeEqual` 校验通过后立即异步回写升级为 `$s1$...`。
  - **一次性离线全量迁移脚本（推荐）**：由于存量值本身就是前端提交的 `md5(明文)`，可直接对 `oauth_users` 中未带 `$s1$` 前缀的所有行离线执行一次 `hashPassword(row.password)` 升级（先备份 `oauth_users` 表），让**从未重新登录的沉睡账号也立刻消除 Pass-the-Hash 风险**。
  - 所有写密码入口（`register`、`changePwd`、`createUser`、`editUser` 当 `password` 非空时）统一调用 `hashPassword()`。

#### 2. Token 密码学强化、合理 TTL、原子轮换与主动吊销
- **CSPRNG 替换**：
  - `Model.createNewToken` 使用 `crypto.randomBytes(24).toString('hex')`（48 位 hex，192-bit 熵，满足 `VARCHAR(300)`）。
  - 6 位邮箱验证码使用 `crypto.randomInt(100000, 1000000).toString()`。
- **差异化 TTL 与配置收敛**（兼容 `xgrok-manage` 未实现静默刷新的现状）：
  - `accessTokenExpiresTime`：环境变量可配，默认 `app`/`web` 为 `24h`（或保持 `7d`），`manage` 建议 `12h~24h`（因管理端无自动刷新，避免过短影响操作体验，同时大幅缩短泄露窗口）；
  - `refreshTokenExpiresTime`：从 **36500 天（100 年）降至 30 天**（环境变量可配，且与 `routerResponse.js` 保持统一，消除 `4 * 60 * 60` 死配置）。
- **原子刷新与绑定校验**（`oauthService.refreshToken`）：
  - 校验请求头解析出的旧 `access_token` 必须与 `refresh_token` 命中同一条数据库记录（且属于同一 `user_id`、`client_id`），阻断跨会话拼装；
  - 使用 `prisma.$transaction` 原子执行：`deleteMany({ where: { id: token.id, refresh_token: body.refresh_token } })` → 校验 `deleted.count === 1`（防止并发重放重复签发）→ `create` 新 Token 对；
  - 对同一 `(user_id, client_id)` 活跃 Token 数量设上限（如保留最新 5 条），防止无限堆积。
- **联动吊销与后台定时清理**：
  - 在 `changePwd`、管理员禁用用户（`editUser` 将 `status` 置 `0`）、删除用户（`delUser`）时，统一执行 `deleteMany({ where: { user_id } })` 并主动关闭该用户的 WebSocket 连接。
  - 在 `childThread.js` 现有定时任务循环中增加清理任务（每小时一次）：删除 `refresh_token_expires_at < Date.now()` 的 `oauth_tokens` 记录，以及 `expire_time < Date.now() - 86400000` 的历史 `ng_email` 记录。

#### 3. WebSocket 鉴权加固
- **改造位置**：`src/middleware/webSocket.js`
- **关键改动**：
  - 握手阶段先判空：`if (!rawToken || typeof rawToken !== 'string' || protocols[0] !== 'isaacxu') return _ws.close(4001, 'Unauthorized')`；
  - 将 `detailToken(token)` 替换为 `queryOAuthToken({ access_token: rawToken })`（复用已加空值守卫且连表检查用户/客户端 `status=1, is_delete=0` 的查询）；
  - 显式校验过期时间：`if (!tokenInfo || Number(tokenInfo.accessTokenExpiresAt) <= Date.now()) return _ws.close(4001, 'Token expired')`；
  - 顺带修复 `webSocket.js:108` 的笔误：`client.client_id === data.client_id`。

#### 4. 全链路日志脱敏与异常响应收敛
- **改造位置**：`src/middleware/routerResponse.js`、`src/utils/security.js`
- **关键改动**：
  - 实现 `sanitizeForLog(obj)` 递归脱敏工具，打印 `headers`、`query`、`body`、`ctx.body` 前，对 `authorization`、`x-access-token`、`cookie`、`password`、`client_secret`、`accessToken`、`access_token`、`refreshToken`、`refresh_token`、`code`、`signature` 等键统一掩码为 `"[REDACTED]"`；对 `originalUrl` 中的 `token=` query 参数脱敏。
  - `catch (err)` 分流处理：仅对显式业务/认证错误（`err instanceof OAuthError` 或自定义 `BizError`）透出 `err.message` 与合法 HTTP 状态码（400/401/403/429）；对 Prisma/系统未捕获异常仅记录完整错误到服务端日志，对外统一返回 `ResultModel(null, '服务繁忙，请稍后再试！', false, 500)`。

#### 5. OAuth 接口轻量限流与验证码防爆破
- **改造位置**：`src/middleware/rateLimit.js`、`src/oauth/controller/oAuthController.js`
- **策略建议（纯内存 Map + 定时清理，零架构变更）**：

| 接口 | 限流维度与阈值 | 附加安全控制 |
| --- | --- | --- |
| `GET /oauth/sendValidateCode` | 同邮箱 `1 次 / 60s`（前端倒计时 120s）；同 IP `10 次 / 小时` | 强制校验 `isEmail(email)`；同一邮箱 5 分钟内重发须受冷却控制 |
| `POST /oauth/validateCode` / `register` / `changePwd` | 同邮箱验证码累计错误 `5 次` 自动作废该验证码（置 `status=0`）；同 IP `20 次 / 10 分钟` | 失败不区分泄露过多细节 |
| `POST /oauth/authorize` | 同 `(IP, username)` 连续失败 `5 次` 锁定 `15 分钟`；同 IP `30 次 / 15 分钟` | 登录失败统一返回模糊提示 `'用户名或密码错误！'`（封禁状态可保留或统一提示） |
| `GET /oauth/checkUserIsExist` | 同 IP `20 次 / 分钟` | 返回占位值 `'exist'` 替代真实 `user.id` |
| `POST /oauth/refreshToken` | 同 IP `30 次 / 分钟` | 校验 `access_token` 与 `refresh_token` 同源绑定 |

> **防伪造真实 IP 配置（已结合线上“阿里云 DCDN → Nginx → Koa”双层链路确认）**：
> 线上链路为 `Client → 阿里云 DCDN → Nginx ($proxy_add_x_forwarded_for) → Koa`，到达 Koa 的 `X-Forwarded-For` 形态为 `[客户端伪造值...,] <真实客户端IP>, <DCDN回源IP>`。
> - **陷阱 1**：若仅设 `app.proxy = true` 不设 `maxIpsCount`，Koa 取最左侧 IP（`ips[0]`），可被伪造头绕过限流；
> - **陷阱 2**：若 `maxIpsCount = 1`，Koa 取最右侧 `<DCDN回源IP>`，会导致同节点正常用户共享配额被误限流；
> - **正确配置（无需改动 Nginx）**：已核实 `koa@2.15.3`（`lib/request.js:439-456`）执行 `ips.slice(-app.maxIpsCount)[0]`，在 `src/index.js` 设置 `app.proxy = true` 且 `app.maxIpsCount = Number(process.env.TRUST_PROXY_HOPS) || 2`（对应 DCDN + Nginx 共 2 层可信代理），即可精确取到倒数第 2 位的 `<真实客户端IP>`；
> - **源站纵深防护提醒**：为防攻击者绕过 DCDN 直连源站 IP 伪造第 2 跳头，建议在源站安全组/防火墙限制仅放行阿里云 DCDN 回源 IP 段访问（或在 Nginx 校验 DCDN 回源鉴权头）。

---

### 4.4 阶段三：P2 工程与运行态稳健性（2 周内完成）

1. **`NODE_ENV` Fail-Closed 与 `timestampDiff` 校正**：
   - `config.js` 统一对 `process.env.NODE_ENV` 做 `.trim()`，并将 `timestampDiff` 显式转为正整数毫秒（生产默认推荐 `5 * 60 * 1000` 即 5 分钟，而非 24 小时；若担心客户端设备时钟偏差可放宽至 `15 * 60 * 1000`）。
   - `Model.validateToken` 的开发跳过分支仅允许在 `config.NODE_ENV === 'development'` 时生效；若 `process.env.NODE_ENV` 未显式设置，生产启动脚本（`package.json` `prod`）保持强制 `NODE_ENV=production`，且默认按严格模式运行。
2. **统一 CORS 配置**：
   - 删除 `routerResponse.js:41-44` 手工硬编码的冲突 CORS 头，交由 `src/index.js` 的 `koa2-cors` 统一管理：通过环境变量 `CORS_ORIGINS` 配置允许的域名白名单（Electron `file://` 或 `null` origin 需按实际客户端运行形态放行），`allowHeaders` 显式声明 `['Origin', 'X-Requested-With', 'Content-Type', 'Accept', 'Authorization', 'X-Access-Token', 'X-Access-Time']`，关闭不兼容的 `*` + `credentials: true` 组合。
3. **资源单例化与死代码清理**：
   - 抽离 `src/utils/prisma.js` 全局单一 `PrismaClient`，替换 19 个 Service 中的重复实例化；
   - 复用 `OAuthUsersService`/`OAuthClientsService`/`OAuthTokensService` 实例，减少每次请求 `new OAuth2()` 时的重复实例化开销；
   - 删除未引用的 `src/common/RSA.js`。
4. **可选增强：Token 哈希落库（`sha256`）**：
   - **收益**：彻底消除数据库只读泄露导致全站在线会话被劫持的风险，且 64 位 hex 完全兼容 `VARCHAR(300)` 与全部前端契约。
   - **平滑方式**：`queryOAuthToken` 支持先查 `sha256(token)`、过渡期内未命中再回退查明文（7 天 `accessToken` 周期或 30 天 `refreshToken` 周期结束后移除回退逻辑）；写入侧全部只存 `sha256(token)`。

---

## 五、架构取舍分析（明确“放弃了什么”）

在不改变现有架构和前后端契约的约束下，本方案**明确做出以下取舍，并接受其对应的安全边界**：

| 放弃项 / 残余风险 | 原因（受现有架构与契约限制） | 当前缓解方式 | 中长期演进方向（允许改契约时） |
| --- | --- | --- | --- |
| **OAuth 2.1 合规（Authorization Code + PKCE）** | 现有桌面端与管理端均为 `grant_type=password`（ROPC），改动需重构登录流 | 加固 ROPC 校验链 + 频控 + 客户端角色绑定 | 演进为标准 Bearer 会话中间件或 OAuth 2.1 Auth Code + PKCE；并评估去除已停更的 `oauth2-server@^3.1.1`（或迁移 `@node-oauth/oauth2-server`） |
| **真正的客户端机密认证** | `client_secret` 与签名盐 `'isaacxu'` 硬编码在开源前端中，本质上属于 Public Client | 放弃将其视为机密认证依据，仅作基础防重放与结构校验，安全防线全部前移至后端 Token 熵值、RBAC 与频控 | 去掉无效的 MD5 双头伪签名，改为标准 HTTPS + `Authorization: Bearer <token>`（消除复杂度与自制加密风险） |
| **前端明文传密（TLS 保护）与 HttpOnly Cookie 存储** | 现有前端均发送 `md5(明文)` 且将 Token 存在 `localStorage` | 后端套 `scrypt` 消除库内明文等效；缩短 Token TTL + 改密吊销；依赖全站 HTTPS 与 CSP/防 XSS | 新版前端改为 HTTPS 直传密码（后端直算 scrypt/Argon2），Web 端 `refreshToken` 迁至 `HttpOnly + Secure + SameSite` Cookie |
| **彻底消除邮箱注册状态枚举** | `Register.vue` / `ForgotPassword.vue` 强依赖 `/oauth/checkUserIsExist` 实时失焦提示“已注册/不存在” | 按 IP 严格限流 + 移除真实 `user.id` 泄露 | 产品交互改为提交时统一反馈或引入图形验证码/人机验证 |
| **WebSocket 握手去 Query Token** | 现有客户端通过 `?token=...` 建连 | 后端强制校验过期与用户状态 + 日志脱敏 | 改为连接建立后首帧发送认证消息，或申请一次性短效 WS Ticket（30s 失效） |
| **分布式多实例共享限流** | 已确认无多实例水平扩容计划，不引入 Redis | 单机进程内滑动窗口限流（保留轻量 Store 接口） | 若远期扩容多实例，实现 `RedisRateLimitStore` 无缝替换 |

---

## 六、影响面、迁移与回滚路径

### 6.1 受影响模块清单

- **前端影响**：`xgrok-client`、`xgrok-manage`、`xgrok-portal`、`xgrok-client-web` **零代码改动**。
- **后端受影响文件**：
  - 新增：`src/utils/prisma.js`、`src/utils/security.js`、`src/config/rbac.js`、`src/middleware/rateLimit.js`
  - 核心修改：`src/config.js`、`src/index.js`、`src/middleware/routerResponse.js`、`src/middleware/webSocket.js`、`src/oauth/controller/oAuthController.js`、`src/oauth/password/Model.js`、`src/service/oauthService.js`、`src/service/oauthTokensService.js`、`src/service/oauthUsersService.js`、`src/service/oauthClientsService.js`、`src/works/childThread.js`
  - IDOR 归属补齐：`src/controller/tunnelWebController.js`、`tunnelServiceController.js`、`clientController.js`、`orderController.js` 及对应 Service
  - 清理：移除未使用的 `src/common/RSA.js`
- **数据库影响**：**无表结构（DDL）变更**；仅在执行阶段二密码离线升级时更新 `oauth_users.password` 字段数据（总长 70 字符，满足 `VARCHAR(100)`）。

### 6.2 发布顺序与回滚路径

1. **阶段一（P0 止血）发布与回滚**：
   - 仅涉及纯代码逻辑，**无数据格式变化**；
   - 如线上发现个别合法路由被 `authIgnores` 或 `rbac.js` 误拦，可直接通过 Git 回滚发布包或仅热修正 `rbac.js` 路由表，秒级恢复。
2. **阶段二（密码 `scrypt` 迁移）发布与回滚**：
   - **发布前**：备份 `oauth_users` 表；
   - **第一步**：先上线“支持 `$s1$` 与旧 MD5 双栈读取 + 新注册/改密写 `$s1$`”版本，观察 24 小时；
   - **回滚约束**：一旦已有新用户或改密用户写入 `$s1$` 格式密码，直接回退到旧代码会导致这部分用户登录失败；因此建议**先上线双栈兼容读逻辑，确认稳定后再跑全量离线迁移脚本**，回滚时只需停止懒迁移/离线脚本并保留 `$s1$` 校验逻辑即可平滑兜底。
3. **阶段二（`refreshToken` 缩短至 30 天 & 可选 `sha256` Token 存库）**：
   - 缩短新签发 `refreshToken` 有效期仅影响新签发/刷新后的 Token，不影响存量会话；
   - 若启用 Token `sha256` 落库，采取“双查（先查 hash、再查明文）+ 仅写 hash”的过渡窗口，待 1 个完整过期周期后再下线明文兜底查询。

### 6.3 上线前必做验收清单

| 类别 | 验证项 | 预期结果 |
| --- | --- | --- |
| **认证绕过回归** | 缺失 `X-Access-Token`/`X-Access-Time`、传入非数字 `X-Access-Time`、传入过旧或远未来时间戳请求 `/api/*` | 均返回 HTTP 401，绝不放行 |
| **刷新接口安全** | `/oauth/refreshToken` 传空 `refresh_token`、缺头、或配对其他会话的 `access_token` | 均拒绝刷新，不删除他人会话 |
| **白名单严格性** | 请求含白名单子串的受保护路径（如 `/api/user/query/web` 等） | 不命中白名单，返回 401 |
| **找回密码安全** | 用账号 A 验证码提交账号 B 的 `id` 调用 `/oauth/changePwd`；重复使用已消费的验证码 | 仅更新账号 A 或拒绝；已使用验证码立即失效；改密后旧 Token 返回 401 |
| **RBAC 与 IDOR** | 普通用户用 `client_id=manage` 登录；普通用户调用 `/api/user/query`、`/api/email/query`、`/api/order/manual`、`/api/order/refund`；用户 A 删除用户 B 的隧道 | 登录管理端返回 403 且 `oauth_tokens` 无新增行；管理接口与跨用户资源操作返回 403 |
| **前后端契约兼容** | `xgrok-client`（Electron + Web）完整走通注册、登录、401 静默刷新、忘记密码、隧道增删改查、WS 连接；`xgrok-manage` 管理员完整走通登录、用户/订单/服务器/统计查询与编辑 | 全部功能 100% 正常，无异常弹窗或契约报错 |
| **日志脱敏** | 执行登录、发码、刷新后检查服务端日志 | 日志中无任何明文 `password`、`accessToken`、`refreshToken`、`client_secret`、`code` |

---

## 七、已确认部署与业务边界（全部闭环，无未决项）

1. **代理链路与真实 IP 策略**：`Client → 阿里云 DCDN → Nginx ($proxy_add_x_forwarded_for) → Koa`（2 层可信代理）→ Koa 锁定配置 `app.proxy = true` + `app.maxIpsCount = Number(process.env.TRUST_PROXY_HOPS) || 2`；同时建议源站安全组仅放行阿里云 DCDN 回源 IP 段，杜绝绕过 DCDN 直连源站伪造头。
2. **传输层加密**：全站 `/oauth/*`、`/api/*`、`/websockets` 已强制 HTTPS/WSS → 传输链路防窃听前提成立，当前契约下的客户端 MD5 密码与 WS Query Token 均受 TLS 保护（仅需同步落实服务端与 Nginx/DCDN 访问日志中的 `token` 脱敏）。
3. **`oauth_clients` 清单**：仅存在 `app`、`web`、`manage` 三个客户端 → 锁定 `client_id` 严格白名单，`register` 仅放行 `app`/`web`，`manage` 强绑定管理员角色。
4. **仓库外调用方**：无外部脚本依赖 `/api/email/*` 或 `checkUserIsExist` 真实 `user.id` → `/api/email/*` 安全收归管理员独占（或直接下线），`checkUserIsExist` 安全改为返回占位字符串 `'exist'`。
5. **扩容形态**：无多实例水平扩容计划 → 单进程内存滑动窗口限流完全满足需求，无需引入 Redis。
6. **`alipayApp/private-key.pem`**：非线上真实密钥 → 无需轮换清理。

---

## 八、线上落地进度与剩余待优化项

> **更新时间**：2026-12-18  
> **已上线范围**：P0-1 ~ P0-4 全量止血、P1-1 ~ P1-5 代码侧纵深加固、部分 P2 工程清理（`NODE_ENV` 生产 fail-closed 与本地 `.env.development` 兼容、`timestampDiff` `[1m, 15m]` 钳位、异常响应收敛、`ResultModel` 参数修复、`src/utils/prisma.js` 全局单例化、清理未引用 `RSA.js`/`sign.js`/`userParams.js`），并附带修复支付宝 `WAIT_BUYER_PAY` 扫码未付款误推 WS 支付成功缺陷。

### 8.1 近期收口项（无需改代码，建议尽快在生产/运维侧执行）

| 序号 | 关联编号 | 待办项 | 具体动作与收益 |
| --- | --- | --- | --- |
| **1** | **P1-1** | **执行存量沉睡账号密码离线迁移** | 当前线上仅“重新登录/改密/新注册”用户会转为 `$s1$` 加盐 `scrypt`，长期未登录的沉睡账号仍以无盐 MD5 存库。**操作**：先备份生产 `oauth_users` 表，在双栈代码稳定运行后依次执行 `NODE_ENV=production node scripts/migratePasswords.js --dry-run` 与 `--execute`，彻底消除数据库只读泄露下的 Pass-the-Hash 风险。 |
| **2** | **P1-5** | **源站安全组/Nginx 封堵绕过 DCDN 直连** | 当前 Koa 已按 2 层代理（`DCDN → Nginx → Koa`）配置 `app.maxIpsCount = 2`。若公网仍可直接访问源站 IP，攻击者可自行伪造 2 跳 `X-Forwarded-For` 绕过限流。**操作**：源站安全组/防火墙仅放行阿里云 DCDN 回源 IP 段（或在 Nginx 校验 DCDN 回源鉴权头）。 |
| **3** | **P1-3** | **Nginx / DCDN 访问日志对 WS Query Token 脱敏** | 服务端应用日志已完成全链路脱敏，但 `/websockets?token=<accessToken>` 仍可能落入 Nginx / DCDN 访问日志。**操作**：在 Nginx 日志格式中对 `token=` 参数做正则掩码，并检查 DCDN 日志投递脱敏配置。 |

### 8.2 阶段三：P2 工程与安全纵深待优化项（不改前后端契约，择期排期）

| 序号 | 优先级 | 待优化项 | 涉及位置 | 说明与建议方案 |
| --- | --- | --- | --- | --- |
| **1** | **P2-高** | **Token `sha256` 哈希落库** | `src/service/oauthTokensService.js`<br>`src/oauth/password/Model.js`<br>`src/service/oauthService.js` | 目前 `oauth_tokens` 仍存明文 `access_token`/`refresh_token`，若出现数据库只读泄露仍可劫持在途会话。建议采用“**写入只存 `sha256(token)`（64 位 hex `<= VARCHAR(300)`）+ 过渡期先查 hash 未命中回退查明文 + 30 天周期后移除明文回退**”零感知迁移。 |
| **2** | **P2-中** | **统一与收紧 CORS 响应头** | `src/middleware/routerResponse.js:80-83`<br>`src/index.js:31` | `routerResponse.js` 仍手工硬编码了 `Access-Control-Allow-Origin: *` 与 `Access-Control-Allow-Credentials: true`（违反 Fetch/CORS 规范，且与 `index.js` 的 `koa2-cors` 重复、漏配自定义头 `Authorization`/`X-Access-Token`/`X-Access-Time`）。建议移除 `routerResponse.js:80-83`，统一由 `koa2-cors` 按环境变量 `CORS_ORIGINS` 白名单管理（兼容 Electron `file://` 与 `null` origin）。 |
| **3** | **P2-低** | **消除每请求重复实例化 `OAuth2` 与 OAuth Service** | `src/middleware/routerResponse.js:46-52`<br>`src/oauth/password/Model.js:18-28` | Prisma 已全局单例化，但每个 HTTP 请求仍会 `new OAuth2` 并新建 3 个 Service 实例。建议将 `OAuthUsersService`/`OAuthClientsService`/`OAuthTokensService` 提升为模块级单例复用，降低认证热路径 GC 与对象分配开销。 |
| **4** | **P2-低** | **补充契约与接口边界打磨** | `src/model/query/oauthModel.js`<br>`src/controller/orderController.js`<br>`src/controller/couponController.js` | ① `OauthModel.swaggerDocument` 补齐 `timestamp` 字段文档声明；② `order/detail|check|close` 越权访问已做 `creator` 数据隔离（现返 HTTP 200 空/false），后续如统一接口规范且完成客户端回归可收口为 403；③ `GET /api/coupon/query` 当前允许任意登录用户分页拉取优惠券列表，如优惠券码属私密/定向发放，建议改为仅允许按精确 `code` 核验或收归管理端独占。 |

### 8.3 中长期架构演进项（允许升级前后端契约的大版本规划）

| 序号 | 演进方向 | 当前边界 / 触发时机 |
| --- | --- | --- |
| **1** | **移除归档停更的 `oauth2-server@^3.1.1`** | 实际仅用到随机 Token 签发、查库与过期校验；可在允许重构认证层时替换为轻量自实现 Bearer 中间件或 `@node-oauth/oauth2-server`，并评估升级 OAuth 2.1（Authorization Code + PKCE）。 |
| **2** | **移除硬编码 `client_secret` 与自研 MD5 双头伪签名** | 开源前端硬编码密钥本质为 Public Client；大版本升级客户端后改为标准 HTTPS + `Authorization: Bearer <token>`，降低复杂度与维护成本。 |
| **3** | **前端直传密码（TLS）与 Web 端 `HttpOnly` Cookie** | 新版前端去掉前端 MD5 预处理，后端直算 `scrypt`/Argon2；Web 端 `refreshToken` 迁至 `HttpOnly + Secure + SameSite` Cookie，降低 XSS 窃取面。 |
| **4** | **WebSocket 握手去除 Query Token** | 改为建连后首帧认证或申请 30s 一次性短效 WS Ticket，从源头消除 URL 凭据暴露。 |
| **5** | **抗账号枚举交互与分布式限流扩展** | 产品交互允许时将 `checkUserIsExist` 实时提示改为提交时统一反馈或叠加人机验证；未来若扩容多实例，基于 `src/middleware/rateLimit.js` 预留 Store 接口无缝切换 Redis。 |
