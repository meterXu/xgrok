import {roleType} from "../utils/enum.js"

// 已确认 oauth_clients 仅这三个，白名单之外的 client_id 一律拒绝
export const oauthClientIds = ['app', 'web', 'manage']
export const registerClientIds = ['app', 'web']

// 管理端独占路由（按前端真实调用矩阵划分，不误伤 xgrok-client 的用户侧接口）
const manageRoutes = [
    {method: "get", path: "/api/user/query"},
    {method: "get", path: "/api/user/detail"},
    {method: "post", path: "/api/user"},
    {method: "put", path: "/api/user"},
    {method: "delete", path: "/api/user"},
    {method: "get", path: "/api/user/manage/tunnelWebConfig"},
    {method: "get", path: "/api/user/manage/tunnelServiceConfig"},
    {method: "post", path: "/api/user/notify"},
    {method: "get", path: "/api/email/query"},
    {method: "get", path: "/api/email/detail"},
    {method: "post", path: "/api/email"},
    {method: "put", path: "/api/email"},
    {method: "delete", path: "/api/email"},
    {method: "get", path: "/api/order/query"},
    {method: "post", path: "/api/order/manual"},
    {method: "post", path: "/api/order/refund"},
    {method: "put", path: "/api/order"},
    {method: "delete", path: "/api/order"},
    {method: "post", path: "/api/server"},
    {method: "put", path: "/api/server"},
    {method: "delete", path: "/api/server"},
    {method: "post", path: "/api/portRange"},
    {method: "put", path: "/api/portRange"},
    {method: "delete", path: "/api/portRange"},
    {method: "get", path: "/api/system/numberStatistics"},
    {method: "get", path: "/api/system/salesVolumeStatistics"},
    {method: "get", path: "/api/system/productSales"},
    {method: "get", path: "/api/system/userOrderTop"},
    {method: "get", path: "/api/system/userTunnelTop"},
    {method: "get", path: "/api/system/tunnelUsage"},
    {method: "get", path: "/api/system/serverUsage"},
    {method: "post", path: "/api/product"},
    {method: "put", path: "/api/product"},
    {method: "delete", path: "/api/product"},
    {method: "post", path: "/api/sysDict"},
    {method: "put", path: "/api/sysDict"},
    {method: "delete", path: "/api/sysDict"}
]

const manageRouteSet = new Set(manageRoutes.map(c => `${c.method} ${c.path.toLowerCase()}`))

export function isManageRoute(method, path) {
    // koa-router 会为每个 GET 路由自动挂载 HEAD，必须一并按 get 拦截防止绕过
    let _method = String(method || "").toLowerCase()
    if(_method === "head") _method = "get"
    // 路由默认大小写不敏感，这里统一小写比较，防止用大写路径绕过管理员独占校验
    let _path = typeof path === 'string' ? path.toLowerCase() : path
    return manageRouteSet.has(`${_method} ${_path}`)
}

export function isAdmin(user) {
    return user?.type === roleType.管理员
}

export default {oauthClientIds, registerClientIds, manageRoutes, isManageRoute, isAdmin}
