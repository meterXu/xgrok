import OAuthUsersService from "../../service/oauthUsersService.js";
import OAuthClientsService from "../../service/oauthClientsService.js";
import OAuthTokensService from "../../service/oauthTokensService.js";
import {randomUUID} from "../../utils/index.js";
import config from "../../config.js";
import {OAuthError} from "oauth2-server";
import md5 from 'js-md5'
import {status} from "../../utils/enum";
const crypto = require('crypto');

export default class Model {
    constructor(ctx) {
        if(!this.oauthUsersService){
            this.oauthUsersService = new OAuthUsersService()
        }
        if(!this.oauthClientsService){
            this.oauthClientsService = new OAuthClientsService()
        }
        if(!this.oauthTokensService){
            this.oauthTokensService = new OAuthTokensService()
        }
        this.ctx=ctx
    }
    static createNewToken(type='accessToken'){
        return {
            value:randomUUID(true),
            expiresTime:new Date(new Date().valueOf()+(type==='accessToken'?config.accessTokenExpiresTime:config.refreshTokenExpiresTime))
        }
    }
    async getUser(username, password){
        let res = await this.oauthUsersService.queryOAuthUsers({
            username:username
        })
        if(!res){
            // 统一错误信息，避免用户名枚举
            throw new OAuthError('用户名或密码错误！')
        }else if(res.password!==password){
            throw new OAuthError('用户名或密码错误！')
        }else if(res.status===status.disable){
            throw new OAuthError('该用户已被禁用！')
        }
        delete res.password
        return res

    }
    async getClient(clientId, clientSecret){
        let res = await this.oauthClientsService.queryOAuthClients({
            client_id:clientId,
            client_secret:clientSecret
        })
        if(!res){
            throw new OAuthError('client id或secret错误！')
        }
        return res
    }
    async saveToken(token, client, user) {
        const _accessToken = {
            accessToken: token.accessToken.value,
            accessTokenExpiresAt: token.accessToken.expiresTime,
            client:client,
            refreshToken: token.refreshToken.value,
            refreshTokenExpiresAt: token.refreshToken.expiresTime,
            user: user
        };
        await this.oauthTokensService.createOAuthToken(_accessToken)
        return _accessToken;
    }
    async generateAccessToken(client, user, scope){
        return Model.createNewToken()
    }
    async generateRefreshToken(client, user, scope){
        return Model.createNewToken('refreshToken')
    }
    async getAccessToken(accessToken){
        let encryptToken = accessToken
        let realToken = this.ctx.headers['x-access-token']
        let time = this.ctx.headers['x-access-time']
        if(this.validateToken(encryptToken,realToken,time)){
            let _accessToken = await this.oauthTokensService.queryOAuthToken({
                access_token:process.env.NODE_ENV==='development'?accessToken:realToken
            })
            if(_accessToken){
                _accessToken.accessTokenExpiresAt = new Date(Number(_accessToken.accessTokenExpiresAt))
                _accessToken.refreshTokenExpiresAt = new Date(Number(_accessToken.refreshTokenExpiresAt))
                return _accessToken;
            }else{
                return null
            }
        }else{
            return null
        }
    }
    async validateScope(user, client, scope){
        return {
            scope:scope
        };
    }
    validateToken(encryptToken,realToken,time){
        if(process.env.NODE_ENV==='development'){
            return true
        }
        if(!encryptToken||!realToken){
            return false
        }
        const timeNum = parseInt(time)
        // 显式拒绝缺失/非数字时间戳，修复 NaN 绕过
        if(!Number.isFinite(timeNum)){
            return false
        }
        // 时间窗校验：绝对差，拒绝过期与未来时间戳（refreshToken 同样校验）
        if(Math.abs(new Date().valueOf()-timeNum)>config.timestampDiff){
            return false
        }
        const expected = md5([realToken,time,'isaacxu'].join(' '))
        const a = Buffer.from(String(expected))
        const b = Buffer.from(String(encryptToken))
        if(a.length!==b.length){
            return false
        }
        // 恒定时间比较，防止时序侧信道
        return crypto.timingSafeEqual(a,b)
    }
}

export const passwordModel =Model
