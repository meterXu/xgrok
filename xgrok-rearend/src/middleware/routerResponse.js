import ResultModel from "../model/sys/resultModel.js";
import config from "../config.js";
import {Request, Response} from "oauth2-server";
import {passwordModel} from "../oauth/password/Model.js";
import {roleType} from "../utils/enum.js";
const OAuth2 = require('oauth2-server');

// 需要脱敏的敏感字段，避免日志泄露 token/密码/密钥
const SENSITIVE_KEYS = ['authorization','x-access-token','x-access-time','password','client_secret','refresh_token','code','signature','token','secret','secret_key']

function redact(obj){
    if(obj===null||obj===undefined) return obj
    if(typeof obj === 'string'){
        // 对字符串不做整体替换，交由上层逐字段处理
        return obj
    }
    if(Array.isArray(obj)){
        return obj.map(redact)
    }
    if(typeof obj === 'object'){
        const res = {}
        for(const k of Object.keys(obj)){
            if(SENSITIVE_KEYS.includes(String(k).toLowerCase())){
                res[k] = '[REDACTED]'
            }else{
                res[k] = redact(obj[k])
            }
        }
        return res
    }
    return obj
}

export default function (){
    return async function(ctx,next){
        ctx.oauth = new OAuth2({
            grants: ['password'],
            model: new passwordModel(ctx),
            accessTokenLifetime: 4 * 60 * 60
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
            if(!config.logIgnores.some(c=>c===ctx.request.path)){
                console.log(`ctx.body: ${JSON.stringify(redact(ctx.body))}`)
            }
        }

        ctx.fail = function (result) {
            ctx.response.body = ctx.response.body||'json'
            if(!result.code) result.code = 200
            if(!result.success) result.success = false
            if(!result.message) result.message = '请求失败！'
            ctx.body = Object.assign(result)
            ctx.status = result.code;
            if(!config.logIgnores.some(c=>c===ctx.request.path)){
                console.error(`ctx.body: ${JSON.stringify(redact(ctx.body))}`)
            }
        }
        try{
            ctx.set('Access-Control-Allow-Origin', '*')
            ctx.set('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept')
            ctx.set('Access-Control-Allow-Methods', 'PUT, POST, GET, DELETE, OPTIONS')
            ctx.set('Access-Control-Allow-Credentials', true) // 允许带上 cookie
            if(!config.logIgnores.some(c=>c===ctx.request.path)){
                console.log(`request.originalUrl: ${JSON.stringify(ctx.request.originalUrl)}`)
                console.log(`request.headers: ${JSON.stringify(redact(ctx.request.headers))}`)
                console.log(`request.query: ${JSON.stringify(redact(ctx.request.query))}, request.body: ${JSON.stringify(redact(ctx.request.body))}`)
            }
            // 白名单匹配：精确匹配或路径段前缀匹配（避免 /web 子串误匹配 /webxxx，同时保留 /web/** 静态资源目录语义）
            if(config.authIgnores.some(c=>ctx.request.path===c || ctx.request.path.startsWith(c+'/'))){
                await next();
            }else{
                const request = new Request(ctx.request);
                const response = new Response(ctx.response);
                ctx.token  = await ctx.oauth.authenticate(request, response);
                // 授权层：管理接口需管理员角色
                if(isAdminRequired(ctx) && (!ctx.token || ctx.token.user.type !== roleType.管理员)){
                    return ctx.fail(new ResultModel(null,'无权限访问',false,403))
                }
                await next();
            }
        }catch (err){
            console.error(err)
            // 全局服务异常，不向客户端泄露内部错误细节
            ctx.fail(new ResultModel(
                null,
                '接口异常！',
                false,
                typeof(err.code)!=='number'?500:err.code))
        }
    }
}

function isAdminRequired(ctx){
    const method = ctx.request.method.toUpperCase()
    const path = ctx.request.path
    const action = `${method} ${path}`
    if(config.adminActions && config.adminActions.some(a=>a===action)){
        return true
    }
    if(config.adminPathPrefixes && config.adminPathPrefixes.some(p=>path===p || path.startsWith(p+'/'))){
        return true
    }
    return false
}

