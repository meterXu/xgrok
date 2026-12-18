import dotenv from 'dotenv'
import path from 'path'

const RAW_ENV = (process.env.NODE_ENV||'').trim()

// 必须在 dotenv 之前取原始值：环境文件里的 NODE_ENV 不能反过来把生产降级成 development
// 进程变量未显式设置时按生产严格模式运行（fail-closed），同时统一 trim
const RESOLVED_ENV = RAW_ENV||'production'
process.env.NODE_ENV = RESOLVED_ENV

dotenv.config({
    path: path.resolve(`.env.${RESOLVED_ENV}`)
})

// 旧 .env 里写的是 86400000（24 小时），重放窗口过宽且会被环境变量覆盖掉默认值，
// 这里在解析处直接夹到 [1 分钟, 15 分钟]，保证配置笔误不会把时间窗放大
const MAX_TIMESTAMP_DIFF = 15*60*1000
const MIN_TIMESTAMP_DIFF = 60*1000
function resolveTimestampDiff() {
    let _value = Number(process.env.timestampDiff)
    if(!Number.isFinite(_value) || _value <= 0) return MAX_TIMESTAMP_DIFF
    return Math.min(Math.max(_value, MIN_TIMESTAMP_DIFF), MAX_TIMESTAMP_DIFF)
}

export default {
    NODE_ENV:RESOLVED_ENV,
    port:process.env.port||11525,
    enableSsl:process.env.enableSsl!=='false',
    ssl_key:process.env.ssl_key||null,
    ssl_cert:process.env.ssl_cert||null,
    // 路由大小写不敏感，白名单统一存小写，与 normalizePath 的小写化保持一致
    authIgnoreExact:new Set([
        '/api/gateway'
        ,'/api/gateway/notify'
        ,'/api/redirect'
        ,'/api/server/checkserveronline'
        ,'/api/version/latest'
        ,'/api/version/list'
        ,'/oauth/authorize'
        ,'/oauth/refreshtoken'
        ,'/oauth/sendvalidatecode'
        ,'/oauth/register'
        ,'/oauth/validatecode'
        ,'/oauth/checkuserisexist'
        ,'/oauth/changepwd'
    ]),
    // 仅剩静态资源前缀需要前缀放行
    authIgnorePrefixes:[/^\/web(\/|$)/],
    logIgnores:['/api/server/checkserveronline'],
    grants:['password'],
    accessTokenExpiresTime:Number(process.env.accessTokenExpiresTime)||3600*24*7*1000, //有效期7天
    refreshTokenExpiresTime:Number(process.env.refreshTokenExpiresTime)||3600*24*30*1000, //有效期30天
    send_mail_user:process.env.send_mail_user||null,
    send_mail_password:process.env.send_mail_password||null,
    send_mail_from:process.env.send_mail_from||null,
    alipay_appId:process.env.alipay_appId||null,
    alipay_gateway:process.env.alipay_gateway||null,
    notify_url:process.env.notify_url||null,
    github_api_url:process.env.github_api_url||null,
    resend:process.env.resend||null,
    timestampDiff:resolveTimestampDiff(),//最长15分钟
}
