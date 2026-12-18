import OAuthUsersService from './oauthUsersService.js'
import {Request, Response} from "oauth2-server";
import OAuthClientsService from "./oauthClientsService.js";
import OAuthTokensService from "./oauthTokensService.js";
import md5 from 'js-md5'
import ResultModel from "../model/sys/resultModel.js";
import Model from "../oauth/password/Model.js";
import config from '../config.js'
import {isNonEmptyString, isTimestamp, safeEqual} from "../utils/security.js";

export default class OAuthService{
    constructor() {
        if(!this.oauthUsersService){
            this.oauthUsersService = new OAuthUsersService()
        }
        if(!this.oauthClientsService){
            this.oauthClientsService = new OAuthClientsService()
        }
        if(!this.oauthTokensService){
            this.oauthTokensService = new OAuthTokensService()
        }
    }

    async getToken(ctx){
        let request = new Request(ctx.request);
        let response = new Response(ctx.response);
        return await ctx.oauth.token(request, response);
    }

    /**
     * @param body refresh_token
     * @param accessToken 请求头中的旧 access_token，必须与 refresh_token 指向同一条会话
     */
    async refreshToken(body, accessToken){
        let refreshToken = body?.refresh_token
        if(!isNonEmptyString(refreshToken) || !isNonEmptyString(accessToken)){
            return null
        }
        let token = await this.oauthTokensService.queryOAuthToken({refresh_token: refreshToken})
        if(!token){
            return null
        }
        if(!safeEqual(token.accessToken, accessToken) || Number(token.refreshTokenExpiresAt) <= Date.now()){
            return null
        }
        let nowAccessToken = Model.createNewToken('accessToken', token.client?.clientId)
        let nowRefreshToken = Model.createNewToken('refreshToken')
        // 原子轮换：删除与创建同事务，且以 count===1 阻断并发重放
        let rotateRes = await this.oauthTokensService.rotateToken({
            id: token.id,
            refresh_token: refreshToken,
            client_id: token.client.id,
            user_id: token.user.id,
            accessToken: nowAccessToken.value,
            accessTokenExpiresAt: nowAccessToken.expiresTime.valueOf(),
            refreshToken: nowRefreshToken.value,
            refreshTokenExpiresAt: nowRefreshToken.expiresTime.valueOf()
        })
        if(!rotateRes){
            return null
        }
        token.accessToken = nowAccessToken.value
        token.accessTokenExpiresAt  = nowAccessToken.expiresTime.valueOf()
        token.refreshToken = nowRefreshToken.value
        token.refreshTokenExpiresAt  = nowRefreshToken.expiresTime.valueOf()
        return token
    }

    compareSignature(ctx){
        // koa-body 在缺少 content-type 时不会赋值 body，解构前必须兜底
        const {password,client_secret,timestamp,signature} = ctx.request.body||{}
        // 登录失败属于凭据错误而非会话失效，统一 200 业务失败，避免触发前端 401 重登/静默刷新
        if(!isNonEmptyString(password) || !isNonEmptyString(client_secret)
            || !isNonEmptyString(signature) || !isTimestamp(timestamp)){
            return new ResultModel(null,'signature鉴权错误！',false,200)
        }
        let _timestamp = Number(timestamp)
        if(!Number.isFinite(_timestamp) || Math.abs(Date.now()-_timestamp)> config.timestampDiff){
            return new ResultModel(null,'timestamp超时！',false,200)
        }
        let _signature = md5(password+client_secret+timestamp)
        if(!safeEqual(_signature, signature)){
            return new ResultModel(null,'signature鉴权错误！',false,200)
        }
        return new ResultModel(null,null,true,200)
    }

}
