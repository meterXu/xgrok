import ResultModel from "../../model/sys/resultModel.js";
import {body, query, request, summary, tags} from "koa-swagger-decorator";
import OAuthService from "../../service/oauthService.js";
import OauthModel from "../../model/query/oauthModel.js";
import EmailModel from "../../model/emailModel.js";
import {randomNumber} from "../../utils/index.js";
import UsersModel from "../../model/usersModel.js";
import EmailService from "../../service/emailService.js";
import OAuthUsersService from "../../service/oauthUsersService.js";
import PaginationModel from "../../model/sys/paginationModel.js";
import OrderByModel from "../../model/sys/orderByModel.js";
import OAuthTokensService from "../../service/oauthTokensService.js";
import OAuthClientsService from '../../service/oauthClientsService.js'
import {roleType, status, isDelete} from "../../utils/enum.js";
import Model from "../password/Model.js";
import {isEmail} from "../../utils/index.js";
const moment = require('moment');

const tag = tags(['OAuth2.0'])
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
        let compareRes = this.oAuthService.compareSignature(ctx)
        if(!compareRes.success){
            return ctx.result(compareRes)
        }
        let token = await this.oAuthService.getToken(ctx)
        token.accessTokenExpiresAt = token.accessTokenExpiresAt.valueOf()
        token.refreshTokenExpiresAt = token.refreshTokenExpiresAt.valueOf()
        if(token){
            token.client = undefined
            return ctx.result(new ResultModel(token,null,true))
        }else{
            return ctx.result(new ResultModel(null,'该用户没有登录权限！',false,403))
        }
    }

    @request('post', '/refreshToken')
    @summary('刷新token')
    @tag
    @body({refresh_token: { type: 'string', required: true }})
    async refreshToken(ctx) {
        const model = new Model(ctx)
        if(!model.validateToken(ctx.req.headers['authorization'].split(' ')[1],ctx.req.headers['x-access-token'],ctx.req.headers['x-access-time'])){
            return ctx.result(new ResultModel(null,'无效的token',false))
        }
        let token = await this.oAuthService.refreshToken(ctx.validatedBody)
        if(token){
            token.client = undefined
            token.accessTokenExpiresAt = token.accessTokenExpiresAt.valueOf()
            token.refreshTokenExpiresAt = token.refreshTokenExpiresAt.valueOf()
            return ctx.result(new ResultModel(token,null,true))
        }else{
            return ctx.result(new ResultModel(null,'refresh_token 无效或已过期！',false))
        }
    }

    @request('get', '/sendValidateCode')
    @summary('发送验证码')
    @tag
    @query({email:{type: "string", required: true, description: '邮箱',nullable: false},
                type:{type: "number", required: false, description: '类型',nullable: true}})
    async sendValidateCode(ctx){
        const email = ctx.validatedQuery.email
        // 邮箱格式校验，避免被用于轰炸任意地址
        if(!isEmail(email)){
            return ctx.result(new ResultModel(null,'邮箱格式不正确',false))
        }
        // 发送频率限制：60 秒内同一邮箱只允许发送一次
        const recentModel = new EmailModel({email})
        recentModel.created_time = { gt: new Date().valueOf() - 60 * 1000 }
        const recentRes = await this.emailService.queryEmail(new PaginationModel({pageNumber:1,pageSize:1}),new OrderByModel({}),recentModel)
        if(recentRes[1].length>0){
            return ctx.result(new ResultModel(null,'发送过于频繁，请稍后再试',false))
        }
        const emailModel = new EmailModel(ctx.validatedQuery)
        const type = ctx.validatedQuery.type
        emailModel.expire_time = {
            gt: new Date().valueOf(),
        }
        // 仅复用未消费、未删除的验证码，避免复用已消费 code 导致永远校验失败
        emailModel.status = status.enable
        emailModel.is_delete = isDelete.false
        const queryRes = await this.emailService.queryEmail(new PaginationModel({}),new OrderByModel({}),emailModel)
        if(queryRes[1].length>0){// 没过期，则不创建
            emailModel.code = queryRes[1][0].code
        }else {//过期了，则重新创建
            emailModel.code = randomNumber(111111,999999).toString()
            emailModel.expire_time = moment().add(5, 'minutes').toDate().valueOf()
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
        const queryRes = await this._validateCode(ctx.validatedBody.email,ctx.validatedBody.code)
        const res = queryRes?new ResultModel(queryRes, null, true)
                                                  :new ResultModel(null, "验证码不正确", false)
        ctx.result(res)
    }

    @request('post', '/register')
    @summary('用户注册')
    @tag
    @body(UsersModel.swaggerDocument)
    async register(ctx){
        const userModel = new UsersModel(ctx.validatedBody)
        const {client_id} = ctx.validatedBody
        if(await this._checkUserIsExist(userModel.username)){
            return ctx.result(new ResultModel('该邮箱已注册',false))
        }
        if(await this._validateCode(userModel.username,ctx.validatedBody.code)){
            const client = await this.oauthClientsService.queryOAuthClients({client_id})
            if(client){
                const registerRes = await this.oAuthUsersService.register(userModel,ctx.validatedBody.code)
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
                return ctx.result(new ResultModel(false, "无法注册，非法请求",false))
            }
        }else{
            return ctx.result(new ResultModel(false,'验证码错误或已过期',false))
        }
    }

    @request('get', '/checkUserIsExist')
    @summary('检查用户是否存在')
    @tag
    @query({username:{type: "string", required: true, description: '用户名',nullable: false}})
    async checkUserIsExist(ctx){
        const res = await this._checkUserIsExist(ctx.validatedQuery.username)
        return res?ctx.result(new ResultModel(res.id,'已被占用',false)):ctx.result(new ResultModel(null,'未被占用',true))
    }

    @request('post', '/changePwd')
    @summary('修改密码')
    @tag
    @body(UsersModel.swaggerDocument)
    async changPwd(ctx){
        const userModel = new UsersModel(ctx.validatedBody)
        const code = ctx.validatedBody.code
        if(await this._validateCode(userModel.username,code)){
            const changed = await this.oAuthUsersService.changePwd(userModel,code)
            if(changed){
                return ctx.result(new ResultModel('',null,true))
            }
        }
        return ctx.result(new ResultModel('验证码错误或已过期',false))
    }

    async _checkUserIsExist(username){
        const userQuery = new UsersModel({username:username})
        return await this.oAuthUsersService.queryOAuthUsers(userQuery)
    }

    async _validateCode(email,code){
        const emailQuery = new EmailModel({
            email:email,
            code:code,
            status: status.enable
        })
        return await this.oAuthUsersService.validateCode(emailQuery)
    }
}


