import ResultModel from "../model/sys/resultModel.js";
import config from "../config.js";
import {Request, Response} from "oauth2-server";
import {passwordModel} from "../oauth/password/Model.js";
import {isAdmin, isManageRoute} from "../config/rbac.js";
import {sanitizeForLog} from "../utils/security.js";
import {BizError} from "./rateLimit.js";
const OAuth2 = require('oauth2-server');
const {OAuthError} = require('oauth2-server');

// Swagger 仅在开发环境放行，生产彻底关闭
const swaggerIgnores = new Set(['/swagger-html', '/api/swagger-html', '/api/swagger-json', '/oauth/swagger-html', '/oauth/swagger-json'])

function normalizePath(path) {
    if(typeof path !== 'string' || path.length === 0) return null
    let _path = path
    // 防住 %2e%2e 这类编码绕过后仍能落进路由的形态
    try{
        _path = decodeURIComponent(_path)
    }catch (err){
        return null
    }
    if(_path.indexOf('..') > -1 || _path.indexOf('\0') > -1) return null
    if(!_path.startsWith('/')) _path = `/${_path}`
    // 路由匹配大小写不敏感，白名单与 RBAC 判定必须同样小写化，否则可用大写路径绕过
    _path = _path.toLowerCase()
    while (_path.length > 1 && _path.endsWith('/')) {
        _path = _path.slice(0, -1)
    }
    return _path
}

function isAuthIgnored(path) {
    if(config.authIgnoreExact.has(path)) return true
    if(config.NODE_ENV === 'development' && swaggerIgnores.has(path)) return true
    return config.authIgnorePrefixes.some(reg => reg.test(path))
}

function isIgnoredLog(path) {
    let _path = typeof path === 'string' ? path.toLowerCase() : path
    return config.logIgnores.some(c => c === _path)
}

export default function (){
    return async function(ctx,next){
        ctx.oauth = new OAuth2({
            grants: config.grants,
            model: new passwordModel(ctx),
            // TTL 以 config 为唯一来源，避免与 Model.createNewToken 的配置冲突
            accessTokenLifetime: config.accessTokenExpiresTime / 1000,
            refreshTokenLifetime: config.refreshTokenExpiresTime / 1000
        });
        ctx.result = function (result){
            result.success?ctx.success(result):ctx.fail(result)
        }
        // 通过success区分业务服务成功或失败，状态码都是200
        ctx.success = function (result) {
            ctx.response.body = ctx.response.body||'json'
            if(!result.code) result.code = 200
            if(!result.success) result.success = true
            if(!result.message) result.message = '请求成功！'
            ctx.body = result
            if(!isIgnoredLog(ctx.request.path)){
                console.log(`ctx.body: ${JSON.stringify(sanitizeForLog(ctx.body))}`)
            }
        }

        ctx.fail = function (result) {
            ctx.response.body = ctx.response.body||'json'
            if(!result.code) result.code = 200
            if(!result.success) result.success = false
            if(!result.message) result.message = '请求失败！'
            ctx.body = Object.assign(result)
            ctx.status = result.code;
            if(!isIgnoredLog(ctx.request.path)){
                console.error(`ctx.body: ${JSON.stringify(sanitizeForLog(ctx.body))}`)
            }
        }
        try{
            ctx.set('Access-Control-Allow-Origin', '*')
            ctx.set('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept')
            ctx.set('Access-Control-Allow-Methods', 'PUT, POST, GET, DELETE, OPTIONS')
            ctx.set('Access-Control-Allow-Credentials', true) // 允许带上 cookie
            // 无 content-type 时 koa-body 不会赋值 body，装饰器校验会抛 TypeError 变成 500
            if(ctx.request.body===undefined) ctx.request.body = {}
            let path = normalizePath(ctx.request.path)
            if(!path){
                ctx.status = 400
                return ctx.body = new ResultModel(null,'非法请求路径！',false,400)
            }
            if(!isIgnoredLog(path)){
                console.log(`request.originalUrl: ${JSON.stringify(sanitizeForLog(ctx.request.originalUrl))}`)
                console.log(`request.headers: ${JSON.stringify(sanitizeForLog(ctx.request.headers))}`)
                console.log(`request.query: ${JSON.stringify(sanitizeForLog(ctx.request.query))}, request.body: ${JSON.stringify(sanitizeForLog(ctx.request.body))}`)
            }
            // 校验参数后才进入业务，异常统一在下方 catch 收敛
            if(isAuthIgnored(path)){
                await next();
            }else{
                const request = new Request(ctx.request);
                const response = new Response(ctx.response);
                let token = await ctx.oauth.authenticate(request, response);
                // 认证通过后再做管理端独占校验，权限不足返回 403 避免前端误触发刷新
                if(isManageRoute(ctx.request.method, path) && !isAdmin(token?.user)){
                    ctx.fail(new ResultModel(null,'无权访问该接口！',false,403))
                    return
                }
                ctx.token = token
                await next();
            }
        }catch (err){
            console.error(err)
            if(err instanceof BizError) {
                return ctx.fail(new ResultModel(null, err.message, false, err.code))
            }
            // OAuth 错误保留合法状态码与文案，Prisma/系统异常统一收敛为 500 通用文案
            if(err instanceof OAuthError) {
                let _status = [400, 401, 403, 429].includes(err.code) ? err.code : 500
                let _message = _status===500 ? '服务繁忙，请稍后再试！' : (err.message || '请求失败！')
                return ctx.fail(new ResultModel(null, _message, false, _status))
            }
            // koa-swagger-decorator 的入参校验错误带 status=400，属于客户端参数问题，不应报 500
            if(err?.status===400 && err?.field){
                return ctx.fail(new ResultModel(null, '请求参数不正确！', false, 400))
            }
            return ctx.fail(new ResultModel(null,'服务繁忙，请稍后再试！',false,500))
        }
    }
}
