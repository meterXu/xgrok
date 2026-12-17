import dotenv from 'dotenv'
import path from 'path'

dotenv.config({
    path: path.resolve(`.env.${(process.env.NODE_ENV||'production').trim()}`)
})

export default {
    NODE_ENV:process.env.NODE_ENV||'production',
    port:process.env.port||11525,
    enableSsl:process.env.enableSsl!=='false',
    ssl_key:process.env.ssl_key||null,
    ssl_cert:process.env.ssl_cert||null,
    authIgnores:[
        '/web'
        ,'/swagger-html'
        ,'/api/swagger-html'
        ,'/api/swagger-json'
        ,'/oauth/swagger-html'
        ,'/oauth/swagger-json'
        ,'/api/gateway'
        ,'/api/gateway/notify'
        ,'/api/redirect'
        ,'/api/server/checkServerOnline'
        ,'/oauth/authorize'
        ,'/oauth/refreshToken'
        ,'/oauth/sendValidateCode'
        ,'/oauth/register'
        ,'/oauth/validateCode'
        ,'/oauth/checkUserIsExist'
        ,'/oauth/changePwd'
        ,'/api/version/latest'
        ,'/api/version/list',
    ],
    logIgnores:['/api/server/checkServerOnline'],
    grants:['password'],
    accessTokenExpiresTime:3600*24*7*1000, //有效期7天
    refreshTokenExpiresTime:3600*24*30*1000, //有效期30天
    // 需要管理员角色（oauth_role.type=1）才能访问的接口，格式为 "METHOD path"
    // 路径为含 /api 前缀的完整路径；其余接口维持普通用户可用，避免误伤客户端正常功能
    adminActions:[
        'GET /api/user/query',
        'GET /api/user/detail',
        'PUT /api/user',
        'POST /api/user',
        'DELETE /api/user',
        'GET /api/user/manage/tunnelWebConfig',
        'GET /api/user/manage/tunnelServiceConfig',
        'POST /api/user/notify',
        'POST /api/server',
        'PUT /api/server',
        'DELETE /api/server',
        'GET /api/order/query',
        'POST /api/order/manual',
        'PUT /api/order',
        'DELETE /api/order',
        'POST /api/order/refund',
        'POST /api/product',
        'PUT /api/product',
        'DELETE /api/product',
        'POST /api/portRange',
        'PUT /api/portRange',
        'DELETE /api/portRange',
        'GET /api/system/numberStatistics',
        'GET /api/system/salesVolumeStatistics',
        'GET /api/system/productSales',
        'GET /api/system/userOrderTop',
        'GET /api/system/userTunnelTop',
        'GET /api/system/tunnelUsage',
        'GET /api/system/serverUsage',
        'GET /api/assets/query',
    ],
    // 纯管理端模块，整段前缀需要管理员角色
    // 注意：/api/assets/detail 被桌面客户端「关于页」用于展示二维码，必须保持普通用户可访问
    adminPathPrefixes:['/api/sysDict','/api/email','/api/coupon'],
    send_mail_user:process.env.send_mail_user||null,
    send_mail_password:process.env.send_mail_password||null,
    send_mail_from:process.env.send_mail_from||null,
    alipay_appId:process.env.alipay_appId||null,
    alipay_gateway:process.env.alipay_gateway||null,
    notify_url:process.env.notify_url||null,
    github_api_url:process.env.github_api_url||null,
    resend:process.env.resend||null,
    timestampDiff:process.env.timestampDiff||86400,//单位毫秒，默认 86.4 秒（签名时间戳允许偏差）
}
