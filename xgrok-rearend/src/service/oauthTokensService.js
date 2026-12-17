import {randomUUID} from "../utils/index.js";
import {isDelete,status} from "../utils/enum.js";
import OAuthTokensModel from "../model/oauthTokensModel.js";
const {Prisma,PrismaClient} = require("@prisma/client");
const prisma = new PrismaClient();

export default class OAuthTokensService {
    constructor() {
    }

    async queryOAuthToken(query) {
        const oauthTokensModel = new OAuthTokensModel(query)
        let where = [
            oauthTokensModel.access_token && Prisma.sql`a.access_token = ${oauthTokensModel.access_token}`,
            oauthTokensModel.refresh_token && Prisma.sql`a.refresh_token = ${oauthTokensModel.refresh_token}`,
            oauthTokensModel.refresh_token_expires_at && Prisma.sql`a.refresh_token_expires_at >= ${oauthTokensModel.refresh_token_expires_at}`,
            oauthTokensModel.user_id && Prisma.sql`a.user_id = ${oauthTokensModel.user_id}`,
            oauthTokensModel.client_id && Prisma.sql`a.client_id = ${oauthTokensModel.client_id}`,
        ].filter(Boolean)
        const querySql = Prisma.sql`
        select
        a.id,
        a.access_token,
        a.access_token_expires_at,
        a.refresh_token,
        a.refresh_token_expires_at,
        b.id userId,
        b.username,
        b.nickname,
        e.type,
        c.id clientId,
        c.client_id,
        c.client_secret
        from oauth_tokens a
        inner join oauth_users b on a.user_id = b.id and b.status=${status.enable} and b.is_delete=${isDelete.false}
        inner join oauth_clients c on a.client_id = c.id and c.status=${status.enable} and c.is_delete=${isDelete.false}
        inner join oauth_user_role d on d.user_id = b.id and d.status=${status.enable} and d.is_delete=${isDelete.false}
        inner join oauth_role e on e.id = d.role_id and e.status=${status.enable} and e.is_delete=${isDelete.false}
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
        `
        let recordRes = await prisma.$queryRaw(querySql)
        if(recordRes.length){
            return {
                id:recordRes[0].id,
                accessToken: recordRes[0].access_token,
                accessTokenExpiresAt: recordRes[0].access_token_expires_at,
                client:{
                    id:recordRes[0].clientId,
                    clientId:recordRes[0].client_id
                },
                refreshToken: recordRes[0].refresh_token,
                refreshTokenExpiresAt: recordRes[0].refresh_token_expires_at,
                user: {
                    id:recordRes[0].userId,
                    username:recordRes[0].username,
                    type:recordRes[0].type,
                }
            }
        }else{
            return null
        }
    }
    async createOAuthToken(oauthTokensModel) {
        return prisma.OAuthTokens.create({
            data:{
                id:oauthTokensModel.id||randomUUID(),
                access_token:oauthTokensModel.accessToken,
                access_token_expires_at:typeof oauthTokensModel.accessTokenExpiresAt?.valueOf === 'function'?oauthTokensModel.accessTokenExpiresAt.valueOf():oauthTokensModel.accessTokenExpiresAt,
                client_id:oauthTokensModel.client.id,
                refresh_token:oauthTokensModel.refreshToken,
                refresh_token_expires_at:typeof oauthTokensModel.refreshTokenExpiresAt?.valueOf === 'function'?oauthTokensModel.refreshTokenExpiresAt.valueOf():oauthTokensModel.refreshTokenExpiresAt,
                user_id:oauthTokensModel.user.id,
                created_time:new Date().valueOf(),
            }
        })
    }

    async createOrUpdateOAuthToken(oauthTokensModel) {
        const _token = await this.queryOAuthToken({
            user_id:oauthTokensModel.user.id,
            client_id:oauthTokensModel.client.id
        })
        if(_token){
            await prisma.OAuthTokens.update({
                where:{
                    id:_token.id
                },
                data:{
                    access_token:oauthTokensModel.accessToken,
                    access_token_expires_at:oauthTokensModel.accessTokenExpiresAt.valueOf(),
                    client_id:oauthTokensModel.client.id,
                    refresh_token:oauthTokensModel.refreshToken,
                    refresh_token_expires_at:oauthTokensModel.refreshTokenExpiresAt.valueOf(),
                    user_id:oauthTokensModel.user.id,
                    modified_time:new Date().valueOf(),
                }
            })
            return _token
        }else{
            let res = await prisma.OAuthTokens.create({
                data:{
                    id:oauthTokensModel.id||randomUUID(),
                    access_token:oauthTokensModel.accessToken,
                    access_token_expires_at:oauthTokensModel.accessTokenExpiresAt.valueOf(),
                    client_id:oauthTokensModel.client.id,
                    refresh_token:oauthTokensModel.refreshToken,
                    refresh_token_expires_at:oauthTokensModel.refreshTokenExpiresAt.valueOf(),
                    user_id:oauthTokensModel.user.id,
                    created_time:new Date().valueOf(),
                }
            })
            return res
        }
    }

    async queryToken(pagination,orderBy,tokenQuery){
        const where = [
            tokenQuery.access_token_expires_at_end && Prisma.sql`a.access_token_expires_at <= ${tokenQuery.access_token_expires_at_end}`,
        ].filter(Boolean)
        const totalSql = Prisma.sql`
        select count(*) _all from oauth_tokens a
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`
        const querySql = Prisma.sql`
        select * from oauth_tokens a
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
        limit ${(pagination.pageNumber - 1) * pagination.pageSize}, ${pagination.pageSize}
        `
        let totalRes = await prisma.$queryRaw(totalSql)
        let recordRes = await prisma.$queryRaw(querySql)
        return [totalRes[0]._all,recordRes]
    }
    async delToken(id){
        return prisma.OAuthTokens.delete({
            where: {
                id: id
            }
        });
    }

    async deleteTokensByUserId(userId){
        return prisma.OAuthTokens.deleteMany({
            where: {
                user_id: userId
            }
        });
    }

    async rotateToken(token, accessToken, refreshToken, now){
        // 交互式事务：条件删除旧行（并发下仅一次成功）与插入新行原子完成
        return prisma.$transaction(async (tx) => {
            const delRes = await tx.OAuthTokens.deleteMany({
                where: {
                    id: token.id,
                    refresh_token: token.refreshToken
                }
            })
            if(delRes.count !== 1){
                throw new Error('refresh_token 已使用')
            }
            return tx.OAuthTokens.create({
                data:{
                    id:randomUUID(),
                    access_token:accessToken.value,
                    access_token_expires_at:accessToken.expiresTime.valueOf(),
                    client_id:token.client.id,
                    refresh_token:refreshToken.value,
                    refresh_token_expires_at:refreshToken.expiresTime.valueOf(),
                    user_id:token.user.id,
                    created_time:now,
                }
            })
        })
    }

    async detailToken(token){
        // 校验 access_token 未过期、用户/客户端均启用，防止过期 token 建连
        const rows = await prisma.$queryRaw`
            select a.id, a.access_token, a.access_token_expires_at, a.client_id, a.user_id
            from oauth_tokens a
            inner join oauth_users b on a.user_id = b.id and b.status=${status.enable} and b.is_delete=${isDelete.false}
            inner join oauth_clients c on a.client_id = c.id and c.status=${status.enable} and c.is_delete=${isDelete.false}
            where a.access_token = ${token} and a.access_token_expires_at > ${new Date().valueOf()}
            limit 1`
        return rows.length ? rows[0] : null
    }
}
