import OAuthUsersService from './oauthUsersService.js'
import {Request, Response} from "oauth2-server";
import OAuthClientsService from "./oauthClientsService.js";
import OAuthTokensService from "./oauthTokensService.js";
import md5 from 'js-md5'
import ResultModel from "../model/sys/resultModel.js";
import Model from "../oauth/password/Model.js";
import config from '../config.js'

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
        const type = ctx.request.body.type
        let token = await ctx.oauth.token(request, response);
        if(type){
            if(token.user.type===parseInt(type))
                return token
            else{
                return null
            }
        }
        else{
            return token
        }
    }

    async refreshToken(body){
        let token = await this.oauthTokensService.queryOAuthToken(body)
        if(token&&token.refreshTokenExpiresAt.valueOf() >= new Date().valueOf()){
            // 生成新的 token 对
            let accessToken = Model.createNewToken()
            let refreshToken  = Model.createNewToken('refreshToken')
            const now = new Date().valueOf()
            try{
                // 事务内原子轮换：删除旧 token 行（消耗掉当前 refresh_token）并插入新行，避免并发重放
                await this.oauthTokensService.rotateToken(token, accessToken, refreshToken, now)
            }catch(e){
                // 并发重放等场景下轮换失败，视为 refresh_token 无效
                return null
            }
            token.accessToken = accessToken.value
            token.refreshToken = refreshToken.value
            token.accessTokenExpiresAt  = accessToken.expiresTime.valueOf()
            token.refreshTokenExpiresAt  = refreshToken.expiresTime.valueOf()
            return token
        }else{
            return null
        }

    }
    compareSignature(ctx){
        const {password,client_secret,timestamp,signature} = ctx.request.body
        const timestampNum = parseInt(timestamp)
        // 显式拒绝缺失/非数字时间戳
        if(!Number.isFinite(timestampNum)){
            return new ResultModel(null,'timestamp超时！',false,500)
        }
        if(Math.abs(new Date().valueOf()-timestampNum)> config.timestampDiff){
            return new ResultModel(null,'timestamp超时！',false,500)
        }else{
            const _signature = md5(password+client_secret+timestamp)
            if(_signature!==signature){
                return new ResultModel(null,'signature鉴权错误！',false,500)
            }else{
                return new ResultModel(null,null,true,200)
            }
        }

    }

}

