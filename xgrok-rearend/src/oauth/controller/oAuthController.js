import ResultModel from "../../model/sys/resultModel.js";
import {body, query, request, summary, tags} from "koa-swagger-decorator";
import OAuthService from "../../service/oauthService.js";
import OauthModel from "../../model/query/oauthModel.js";
import EmailModel from "../../model/emailModel.js";
import UsersModel from "../../model/usersModel.js";
import EmailService from "../../service/emailService.js";
import OAuthUsersService from "../../service/oauthUsersService.js";
import PaginationModel from "../../model/sys/paginationModel.js";
import OrderByModel from "../../model/sys/orderByModel.js";
import OAuthTokensService from "../../service/oauthTokensService.js";
import OAuthClientsService from '../../service/oauthClientsService.js'
import {isDelete, roleType, status} from "../../utils/enum.js";
import Model from "../password/Model.js";
import config from "../../config.js";
import {isEmail} from "../../utils/index.js";
import {randomNumericCode, parseBearerToken} from "../../utils/security.js";
import {registerClientIds} from "../../config/rbac.js";
import {BizError, clientIp, count, reset, store, take} from "../../middleware/rateLimit.js";
const moment = require('moment');

const tag = tags(['OAuth2.0'])

// 限流与锁定阈值（进程内滑动窗口）
const LIMIT = {
    sendCodeEmail: {limit: 1, windowMs: 60 * 1000},
    sendCodeIp: {limit: 10, windowMs: 60 * 60 * 1000},
    codeIp: {limit: 20, windowMs: 10 * 60 * 1000},
    codeErrorEmail: {limit: 5, windowMs: 5 * 60 * 1000},
    loginIp: {limit: 30, windowMs: 15 * 60 * 1000},
    loginFail: {limit: 5, windowMs: 15 * 60 * 1000},
    checkUserIp: {limit: 20, windowMs: 60 * 1000},
    refreshIp: {limit: 30, windowMs: 60 * 1000},
}

const LOGIN_FAIL_MESSAGE = '用户名或密码错误！'

// MySQL 默认排序规则大小写不敏感，限流/锁定键必须统一去空白并小写化防止大小写绕过
function normalizeIdentity(value) {
    return typeof value === 'string' ? value.trim().toLowerCase() : ''
}

export default class OAuthController{
    constructor() {
        if(!this.oAuthService)
            this.oAuthService = new OAuthService()
        if(!this.emailService)
            this.emailService = new EmailService()
        if(!this.oAuthUsersService)
            this.oAuthUsersService = new OAuthUsersService()
        if(!this.oAuthTokensService)
            this.oAuthTokensService = new OAuthTokensService()
        if(!this.oauthClientsService)
            this.oauthClientsService = new OAuthClientsService()
    }

    @request('post', '/authorize')
    @summary('获取token')
    @body(OauthModel.swaggerDocument)
    @tag
    async getToken(ctx) {
        let _ipKey = `loginIp:${clientIp(ctx)}`
        if(!take(_ipKey, LIMIT.loginIp.limit, LIMIT.loginIp.windowMs)){
            throw new BizError('操作过于频繁，请稍后再试！', 429)
        }
        // 无 body（未带 content-type）时 koa-body 不会赋值，这里必须兜底成空对象
        let _body = ctx.request.body || {}
        let _failKey = `loginFail:${clientIp(ctx)}:${normalizeIdentity(_body.username)}`
        if(count(_failKey) >= LIMIT.loginFail.limit){
            throw new BizError(LOGIN_FAIL_MESSAGE, 429)
        }
        let compareRes = this.oAuthService.compareSignature(ctx)
        if(!compareRes.success){
            return ctx.result(compareRes)
        }
        let token = null
        try{
            token = await this.oAuthService.getToken(ctx)
        }catch (err){
            // 凭据类失败统一模糊提示并计数；403（无登录权限）与系统异常继续上抛
            if(err?.code!==400 && err?.code!==401) throw err
            store.add(_failKey, LIMIT.loginFail.windowMs)
            return ctx.result(new ResultModel(null,LOGIN_FAIL_MESSAGE,false,200))
        }
        if(!token){
            store.add(_failKey, LIMIT.loginFail.windowMs)
            // 登录失败是凭据错误而非会话失效，用 200 业务失败，避免前端误触发静默刷新/重登弹窗
            return ctx.result(new ResultModel(null,LOGIN_FAIL_MESSAGE,false,200))
        }
        reset(_failKey)
        token.accessTokenExpiresAt = token.accessTokenExpiresAt.valueOf()
        token.refreshTokenExpiresAt = token.refreshTokenExpiresAt.valueOf()
        token.client = undefined
        return ctx.result(new ResultModel(token,null,true))
    }

    @request('post', '/refreshToken')
    @summary('刷新token')
    @tag
    @body({refresh_token: { type: 'string', required: true }})
    async refreshToken(ctx) {
        if(!take(`refreshIp:${clientIp(ctx)}`, LIMIT.refreshIp.limit, LIMIT.refreshIp.windowMs)){
            throw new BizError('操作过于频繁，请稍后再试！', 429)
        }
        const model = new Model(ctx)
        let encryptToken = parseBearerToken(ctx.req.headers['authorization'])
        // 生产环境 Authorization 是签名，真实 token 必须来自 X-Access-Token；开发环境 Authorization 即明文 token
        let realToken = config.NODE_ENV === 'development' ? encryptToken : ctx.req.headers['x-access-token']
        // 认证失效统一 401，xgrok-client 的刷新流程由独立 axios 实例承载，不会自触发
        if(!model.validateToken(encryptToken, realToken, ctx.req.headers['x-access-time'])){
            return ctx.result(new ResultModel(null,'无效的token',false,401))
        }
        let token = await this.oAuthService.refreshToken(ctx.validatedBody, realToken)
        if(!token){
            return ctx.result(new ResultModel(null,'refresh_token 无效或已过期！',false,401))
        }
        token.client = undefined
        token.accessTokenExpiresAt = token.accessTokenExpiresAt.valueOf()
        token.refreshTokenExpiresAt = token.refreshTokenExpiresAt.valueOf()
        return ctx.result(new ResultModel(token,null,true))
    }

    @request('get', '/sendValidateCode')
    @summary('发送验证码')
    @tag
    @query({email:{type: "string", required: true, description: '邮箱',nullable: false},
                type:{type: "number", required: false, description: '类型',nullable: true}})
    async sendValidateCode(ctx){
        const email = ctx.validatedQuery.email
        const type = ctx.validatedQuery.type
        if(!isEmail(email)){
            return ctx.result(new ResultModel(null,'邮箱格式不正确！',false))
        }
        // 先校验双维度限额再同时扣减，避免被 IP 限额拒绝时误消耗目标邮箱冷却
        let _emailKey = `sendCodeEmail:${normalizeIdentity(email)}`
        let _ipKey = `sendCodeIp:${clientIp(ctx)}`
        if(count(_emailKey) >= LIMIT.sendCodeEmail.limit || count(_ipKey) >= LIMIT.sendCodeIp.limit){
            return ctx.result(new ResultModel(null,'操作过于频繁，请稍后再试！',false))
        }
        store.add(_emailKey, LIMIT.sendCodeEmail.windowMs)
        store.add(_ipKey, LIMIT.sendCodeIp.windowMs)
        const emailModel = new EmailModel(ctx.validatedQuery)
        emailModel.status = status.enable
        emailModel.is_delete = isDelete.false
        emailModel.expire_time = {
            gt: new Date().valueOf(),
        }
        const queryRes = await this.emailService.queryEmail(new PaginationModel({}),new OrderByModel({}),emailModel)
        if(queryRes[1].length>0){// 没过期，则不创建
            emailModel.code = queryRes[1][0].code
        }else {//过期了，则重新创建
            emailModel.code = randomNumericCode()
            emailModel.expire_time = moment().add(5, 'minutes').toDate().valueOf()
            emailModel.status = status.enable
            emailModel.is_delete = isDelete.false
            await this.emailService.addEmail(emailModel)
        }
        //发送验证码邮件
        await this.emailService.sendEmail(emailModel.email,`${type?'忘记密码':'感谢注册'} xgrok – 电子邮件验证码`,
            `您的验证码为：<span style="font-size: 24px;font-weight: bold">${emailModel.code}</span> <br/><br/><br/><span style="font-style: italic">请注意：该验证码将在5分钟后过期，请尽快验证！</span>`)
        const res = new ResultModel(null, null, true)
        ctx.result(res)
    }

    @request('post', '/validateCode')
    @summary('校验验证码')
    @tag
    @body({email:{type: "string", required: true, description: '邮箱',nullable: false},
               code:{type: "string", required: true, description: '验证码',nullable: false}})
    async validateCode(ctx) {
        const {email,code} = ctx.validatedBody
        await this._checkCodeLimit(ctx)
        const queryRes = await this._validateCode(email,code)
        if(!queryRes) await this._recordCodeFailure(email)
        const res = queryRes?new ResultModel(true, null, true)
                                                  :new ResultModel(null, "验证码不正确", false)
        ctx.result(res)
    }

    @request('post', '/register')
    @summary('用户注册')
    @tag
    @body(UsersModel.swaggerDocument)
    async register(ctx){
        // 限流必须前置在查重之前，防止通过注册接口绕过 checkUserIsExist 频控批量枚举账号
        await this._checkCodeLimit(ctx)
        const userModel = new UsersModel(ctx.validatedBody)
        const {client_id,code} = ctx.validatedBody
        if(!isEmail(userModel.username)){
            return ctx.result(new ResultModel(null,'邮箱格式不正确！',false))
        }
        if(!registerClientIds.includes(client_id)){
            return ctx.result(new ResultModel(null,"无法注册，非法请求",false))
        }
        if(await this._checkUserIsExist(userModel.username)){
            return ctx.result(new ResultModel(null,'该邮箱已注册',false))
        }
        if(await this._validateCode(userModel.username,code)){
            const client = await this.oauthClientsService.queryOAuthClients({client_id})
            if(!client){
                return ctx.result(new ResultModel(null, "无法注册，非法请求",false))
            }
            const registerRes = await this.oAuthUsersService.register(userModel,code)
            if(!registerRes){
                return ctx.result(new ResultModel(null,'注册失败，请检查邮箱与密码！',false))
            }
            const accessToken = Model.createNewToken('accessToken')
            const refreshToken = Model.createNewToken('refreshToken')
            const token = await this.oAuthTokensService.createOAuthToken({
                accessToken:accessToken.value,
                accessTokenExpiresAt:accessToken.expiresTime,
                refreshToken:refreshToken.value,
                refreshTokenExpiresAt:refreshToken.expiresTime,
                user:{id:registerRes[0].id},
                client:{id:client.id}
            })
            const data ={
                accessToken:token.access_token,
                user:{
                    id:registerRes[0].id,
                    username:registerRes[0].username,
                    type:roleType.普通用户,
                }
            }
            return ctx.result(new ResultModel(data,null,true))
        }else{
            await this._recordCodeFailure(userModel.username)
            return ctx.result(new ResultModel(null,'验证码错误或已过期',false))
        }
    }

    @request('get', '/checkUserIsExist')
    @summary('检查用户是否存在')
    @tag
    @query({username:{type: "string", required: true, description: '用户名',nullable: false}})
    async checkUserIsExist(ctx){
        if(!take(`checkUserIp:${clientIp(ctx)}`, LIMIT.checkUserIp.limit, LIMIT.checkUserIp.windowMs)){
            return ctx.result(new ResultModel(null,'操作过于频繁，请稍后再试！',false))
        }
        const res = await this._checkUserIsExist(ctx.validatedQuery.username)
        // 只回占位符，不回真实主键；前端仅要求 data 为非空字符串
        return res?ctx.result(new ResultModel('exist','已被占用',false)):ctx.result(new ResultModel(null,'未被占用',true))
    }

    @request('post', '/changePwd')
    @summary('修改密码')
    @tag
    @body(UsersModel.swaggerDocument)
    async changPwd(ctx){
        const userModel = new UsersModel(ctx.validatedBody)
        const code = ctx.validatedBody.code
        await this._checkCodeLimit(ctx)
        if(!await this._validateCode(userModel.username,code)){
            await this._recordCodeFailure(userModel.username)
            return ctx.result(new ResultModel(null,'验证码错误或已过期',false))
        }
        // 完全忽略前端 body.id，按验证码校验通过的 username 定位用户
        const userId = await this.oAuthUsersService.changePwd(userModel.username,userModel.password,code)
        if(!userId){
            return ctx.result(new ResultModel(null,'验证码错误或已过期',false))
        }
        global.webSocket&&global.webSocket.closeUserClient(userId)
        return ctx.result(new ResultModel('',null,true))
    }

    async _checkUserIsExist(username){
        const userQuery = new UsersModel({username:username})
        return await this.oAuthUsersService.queryOAuthUsers(userQuery)
    }

    async _validateCode(email,code){
        const emailQuery = new EmailModel({
            email:email,
            code:code
        })
        return await this.oAuthUsersService.validateCode(emailQuery)
    }

    async _checkCodeLimit(ctx){
        if(!take(`codeIp:${clientIp(ctx)}`, LIMIT.codeIp.limit, LIMIT.codeIp.windowMs)){
            throw new BizError('操作过于频繁，请稍后再试！', 429)
        }
    }

    /**
     * 验证码错误累计达阈值后作废该邮箱下所有可用验证码，阻断 6 位码在线爆破
     */
    async _recordCodeFailure(email){
        let _normalized = normalizeIdentity(email)
        if(!_normalized) return
        let _errorKey = `codeError:${_normalized}`
        store.add(_errorKey, LIMIT.codeErrorEmail.windowMs)
        if(count(_errorKey) < LIMIT.codeErrorEmail.limit) return
        reset(_errorKey)
        await this.oAuthUsersService.disableValidateCode(_normalized)
    }
}
