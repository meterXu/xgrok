import OAuthUsersService from "../../service/oauthUsersService.js";
import OAuthClientsService from "../../service/oauthClientsService.js";
import OAuthTokensService from "../../service/oauthTokensService.js";
import config from "../../config.js";
import {oauthClientIds} from "../../config/rbac.js";
import {OAuthError} from "oauth2-server";
import md5 from 'js-md5'
import {roleType, status} from "../../utils/enum";
import {
    isNonEmptyString,
    isTimestamp,
    randomToken,
    safeEqual,
    verifyPassword
} from "../../utils/security.js";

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
    static createNewToken(type='accessToken', clientId=null){
        let _ttl = type==='accessToken'
            ? (clientId==='manage'?config.manageAccessTokenExpiresTime:config.accessTokenExpiresTime)
            : config.refreshTokenExpiresTime
        return {
            value:randomToken(),
            expiresTime:new Date(new Date().valueOf()+_ttl)
        }
    }
    async getUser(username, password){
        if(!isNonEmptyString(username) || !isNonEmptyString(password)){
            throw new OAuthError('用户名或密码错误！', {code:400})
        }
        let res = await this.oauthUsersService.queryOAuthUsers({
            username:username
        })
        if(!res){
            throw new OAuthError('用户名或密码错误！', {code:400})
        }
        let verifyRes = await verifyPassword(password, res.password)
        if(!verifyRes.match){
            throw new OAuthError('用户名或密码错误！', {code:400})
        }
        if(res.status===status.disable){
            throw new OAuthError('该用户已被禁用！', {code:400})
        }
        // 旧 md5 校验通过后懒迁移为加盐慢哈希，沉睡账号也能逐步消除 Pass-the-Hash 风险
        if(verifyRes.needsRehash){
            this.oauthUsersService.upgradePassword(res.id, password).catch(err=>{
                console.error(`upgrade password of user[${res.id}] failed`, err)
            })
        }
        delete res.password
        return res

    }
    async getClient(clientId, clientSecret){
        if(!isNonEmptyString(clientId) || !isNonEmptyString(clientSecret)){
            throw new OAuthError('client id或secret错误！', {code:400})
        }
        let res = await this.oauthClientsService.queryOAuthClients({
            client_id:clientId,
            client_secret:clientSecret
        })
        if(!res || !oauthClientIds.includes(res.client_id)){
            throw new OAuthError('client id或secret错误！', {code:400})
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
        return Model.createNewToken('accessToken', client?.client_id)
    }
    async generateRefreshToken(client, user, scope){
        return Model.createNewToken('refreshToken')
    }
    async getAccessToken(accessToken){
        let encryptToken = accessToken
        let realToken = this.ctx.headers['x-access-token']
        let time = this.ctx.headers['x-access-time']
        if(!this.validateToken(encryptToken,realToken,time)){
            return null
        }
        let _queryToken = config.NODE_ENV==='development'?encryptToken:realToken
        if(!isNonEmptyString(_queryToken)){
            return null
        }
        let _accessToken = await this.oauthTokensService.queryOAuthToken({
            access_token:_queryToken
        })
        if(!_accessToken){
            return null
        }
        _accessToken.accessTokenExpiresAt = new Date(Number(_accessToken.accessTokenExpiresAt))
        _accessToken.refreshTokenExpiresAt = new Date(Number(_accessToken.refreshTokenExpiresAt))
        return _accessToken;
    }
    async validateScope(user, client, scope){
        // 先校验后落库：客户端白名单与角色强绑定，避免无效登录污染 oauth_tokens
        if(!oauthClientIds.includes(client?.client_id)){
            throw new OAuthError('该用户没有登录权限！', {code:403})
        }
        if(client.client_id==='manage' && user?.type!==roleType.管理员){
            throw new OAuthError('该用户没有登录权限！', {code:403})
        }
        // 前端显式传 type 时也要在落库前校验
        let _type = this.ctx?.request?.body?.type
        if(_type!==undefined && _type!==null && _type!=='' && parseInt(_type)!==user?.type){
            throw new OAuthError('该用户没有登录权限！', {code:403})
        }
        return {
            scope:scope
        };
    }
    validateToken(encryptToken,realToken,time){
        if(config.NODE_ENV==='development'){
            return isNonEmptyString(encryptToken)
        }
        if(!isNonEmptyString(encryptToken) || !isNonEmptyString(realToken) || !isTimestamp(time)){
            return false
        }
        let _time = Number(time)
        if(!Number.isFinite(_time)){
            return false
        }
        // 双向时间窗，同时拒绝过旧与过远未来的时间戳
        if(Math.abs(Date.now()-_time)>config.timestampDiff){
            return false
        }
        return safeEqual(md5([realToken,time,'isaacxu'].join(' ')),encryptToken)
    }
}

export const passwordModel =Model
