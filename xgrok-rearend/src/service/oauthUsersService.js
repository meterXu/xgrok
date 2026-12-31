import OAuthUsersModel from "../model/oauthUsersModel.js";
import {isDelete, roleId, status} from "../utils/enum.js";
import {Prisma} from "@prisma/client";
import {isNullOrUndefined, randomUUID} from "../utils/index.js";
import {hashPassword, isNonEmptyString} from "../utils/security.js";
import EmailService from "./emailService.js";
import OrderByModel from "../model/sys/orderByModel.js";
import PaginationModel from "../model/sys/paginationModel.js";
import prisma from "../utils/prisma.js"

export default class OAuthUsersService {
    constructor() {
        if(!this.emailService)
            this.emailService = new EmailService()
    }

    async queryOAuthUsers(query) {
        let oauthUsersModel = new OAuthUsersModel(query)
        // 空条件会让 where 只剩 is_delete，退化成取表内首个用户，必须拒绝
        if(!isNonEmptyString(oauthUsersModel.username) && !isNonEmptyString(oauthUsersModel.id)){
            return null
        }
        let where = [
            isNonEmptyString(oauthUsersModel.username) && Prisma.sql`a.username = ${oauthUsersModel.username}`,
            isNonEmptyString(oauthUsersModel.id) && Prisma.sql`a.id = ${oauthUsersModel.id}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
        ].filter(Boolean)
        let querySql = Prisma.sql`
            select a.id,a.username,a.password,a.nickname,a.created_time,c.type,a.status from oauth_users a
            inner join oauth_user_role b on a.id=b.user_id and b.is_delete=${isDelete.false} and b.status=${status.enable}
            inner join oauth_role c on c.id=b.role_id and c.is_delete=${isDelete.false} and c.status=${status.enable}
            ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`
        let recordRes = await prisma.$queryRaw(querySql)
        if(recordRes.length>0){
            return recordRes[0]
        }else{
            return null
        }
    }

    async register(userModel,code){
        if(!isNonEmptyString(userModel.username) || !isNonEmptyString(userModel.password) || !isNonEmptyString(code)){
            return null
        }
        userModel.id = randomUUID()
        userModel.password = await hashPassword(userModel.password)
        // 与 changePwd 同样以 count===1 原子消费验证码，避免并发重复注册
        let res = await prisma.$transaction(async (tx)=>{
            let _codeRes = await tx.ng_email.updateMany({
                where:{
                    email: userModel.username,
                    code: code,
                    status: status.enable,
                    is_delete: isDelete.false,
                    expire_time: {
                        gt: new Date().valueOf()
                    }
                },
                data:{
                    status:status.disable,
                    modified_time:new Date().valueOf(),
                }
            })
            if(_codeRes.count!==1){
                return null
            }
            let _user = await tx.OAuthUsers.create({
                data: {
                    id: userModel.id,
                    username: userModel.username,
                    password: userModel.password,
                    nickname: userModel.nickname,
                    sort: userModel.sort,
                    creator: userModel.creator,
                    editor: userModel.editor,
                    created_time: userModel.created_time||new Date().valueOf(),
                    modified_time: userModel.modified_time,
                    status: status.enable,
                    is_delete: isDelete.false,
                }
            })
            await tx.UserRole.create({
                data:{
                    id:randomUUID(),
                    user_id:userModel.id,
                    role_id:roleId.普通用户,
                    status: status.enable,
                    is_delete: isDelete.false,
                    created_time:new Date().valueOf(),
                }
            })
            return _user
        })
        return res?[res]:null
    }

    async validateCode(emailQuery){
        if(!isNonEmptyString(emailQuery?.email) || !isNonEmptyString(emailQuery?.code)){
            return null
        }
        emailQuery = Object.assign(emailQuery, {
            status: status.enable,
            is_delete: isDelete.false,
            expire_time: {
                gt: new Date().valueOf(),
            }
        })
        const queryRes = await this.emailService.queryEmail(new PaginationModel({pageNumber:1,pageSize:1}),new OrderByModel({}),emailQuery)
        return queryRes[1].length>0?queryRes[1][0]:null
    }

    /**
     * 以已通过验证码校验的 username 定位用户，前端传入的 id 一律忽略
     */
    async changePwd(username,password,code){
        if(!isNonEmptyString(username) || !isNonEmptyString(password) || !isNonEmptyString(code)){
            return null
        }
        let user = await this.queryOAuthUsers({username})
        if(!user){
            return null
        }
        let _password = await hashPassword(password)
        // 验证码消费与改密同事务，count===1 才算抢占成功，阻断并发重复使用
        let _changed = await prisma.$transaction(async (tx)=> {
            let _codeRes = await tx.ng_email.updateMany({
                where:{
                    email: username,
                    code: code,
                    status: status.enable,
                    is_delete: isDelete.false,
                    expire_time: {
                        gt: new Date().valueOf()
                    }
                },
                data:{
                    status:status.disable,
                    modified_time:new Date().valueOf(),
                }
            })
            if(_codeRes.count!==1){
                return false
            }
            await tx.OAuthUsers.update({
                where: {
                    id: user.id
                },
                data: {
                    password: _password,
                    modified_time: new Date().valueOf(),
                }
            })
            await tx.OAuthTokens.deleteMany({
                where: {
                    user_id: user.id
                }
            })
            return true
        })
        return _changed?user.id:null
    }

    /**
     * 验证码错误累计达阈值后作废该邮箱下所有可用验证码，阻断 6 位码在线爆破
     */
    async disableValidateCode(email){
        if(!isNonEmptyString(email)){
            return null
        }
        return prisma.ng_email.updateMany({
            where:{
                email: email,
                status: status.enable,
                expire_time: {
                    gt: new Date().valueOf()
                }
            },
            data:{
                status:status.disable,
                modified_time:new Date().valueOf(),
            }
        })
    }

    async upgradePassword(userId,password){
        let _password = await hashPassword(password)
        return prisma.OAuthUsers.update({
            where: {id: userId},
            data: {
                password: _password,
                modified_time: new Date().valueOf(),
            }
        })
    }

    async detail(userId){
        return await prisma.OAuthUsers.findUnique({
            where:{
                id:userId
            },
            select:{
                id: true,
                username: true,
                nickname: true,
                creator: true,
                editor: true,
                sort: true,
                status: true,
                is_delete: true,
                created_time: true,
                modified_time: true
            }
        })
    }

    async query(pagination, orderBy, oauthUsersModel){
        const where = [
            oauthUsersModel.created_time_start && Prisma.sql`a.created_time >= ${oauthUsersModel.created_time_start}`,
            oauthUsersModel.created_time_end && Prisma.sql`a.created_time <= ${oauthUsersModel.created_time_end}`,
            oauthUsersModel.username && Prisma.sql`a.username like ${`%${oauthUsersModel.username}%`}`,
            !isNullOrUndefined(oauthUsersModel.status) && Prisma.sql`a.status = ${oauthUsersModel.status}`,
            !isNullOrUndefined(oauthUsersModel.is_delete) && Prisma.sql`a.is_delete = ${oauthUsersModel.is_delete}`,
        ].filter(Boolean)

        const totalSql = Prisma.sql`
        select count(*) _all from oauth_users a
        left join oauth_user_role b on a.id=b.user_id
        left join oauth_role c on c.id = b.role_id
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`

        const querySql = Prisma.sql`
        select a.id,c.id as role_id,a.username,a.created_time,c.name as role_name,a.nickname,count(distinct d.id) web_count,count(distinct e.id) service_count,a.is_delete,a.status from oauth_users a
        left join oauth_user_role b on a.id=b.user_id
        left join oauth_role c on c.id = b.role_id
        left join ng_tunnel_web d on a.id=d.creator and d.is_delete=0 and d.status=1
        left join ng_tunnel_service e on a.id=e.creator and e.is_delete=0 and e.status=1
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
        group by a.id,role_id,a.username,a.created_time,role_name,a.nickname,a.is_delete,a.status
        order by a.sort asc,a.created_time desc
        limit ${(pagination.pageNumber - 1) * pagination.pageSize}, ${pagination.pageSize}
        `
        let totalRes = await prisma.$queryRaw(totalSql)
        let recordRes = await prisma.$queryRaw(querySql)
        return [totalRes[0]._all,recordRes]
    }

    async editUser(userModel) {
        userModel.modified_time = userModel.modified_time || new Date().valueOf()
        let _passwordChanged = false
        if(isNonEmptyString(userModel.password)){
            userModel.password = await hashPassword(userModel.password)
            _passwordChanged = true
        }else{
            delete userModel.password
        }
        userModel = this._omitUndefined(userModel)
        let res = await prisma.OAuthUsers.update({where: {id: userModel.id}, data: userModel});
        // 改密、禁用或逻辑删除后旧会话必须立即失效，同时断开该用户的 WebSocket 长连接
        if(_passwordChanged || userModel.status===status.disable || userModel.is_delete===isDelete.true){
            await this.revokeTokens(userModel.id)
            global.webSocket&&global.webSocket.closeUserClient(userModel.id)
        }
        return res
    }

    async createUser(userModel) {
        userModel.id = randomUUID()
        if(isNonEmptyString(userModel.password)){
            userModel.password = await hashPassword(userModel.password)
        }
        const res = await prisma.$transaction([
            prisma.OAuthUsers.create({
                data: {
                    id: userModel.id,
                    username: userModel.username,
                    password: userModel.password,
                    nickname: userModel.nickname,
                    sort: userModel.sort,
                    creator: userModel.creator,
                    editor: userModel.editor,
                    created_time: userModel.created_time||new Date().valueOf(),
                    modified_time: userModel.modified_time,
                    status: status.enable,
                    is_delete: isDelete.false,
                }
            }),
            prisma.UserRole.create({
                data:{
                    id:randomUUID(),
                    user_id:userModel.id,
                    role_id:roleId.普通用户,
                    status: status.enable,
                    is_delete: isDelete.false,
                    created_time:new Date().valueOf(),
                }
            })
        ])
        return res
    }

    async delUser(ids,isPhysics=false){
        const _delRes = isPhysics?await prisma.$transaction([
                prisma.UserRole.deleteMany({where:{user_id:{in:ids}}}),
                prisma.OAuthTokens.deleteMany({where:{user_id:{in:ids}}}),
                prisma.OAuthUsers.deleteMany({where:{id:{in:ids}}})
            ]):await prisma.$transaction([
                prisma.UserRole.updateMany({data:{is_delete: isDelete.true,}, where:{user_id:{in:ids}}}),
                prisma.OAuthUsers.updateMany({data: {is_delete: isDelete.true,}, where: {id:{in:ids}}}),
                prisma.OAuthTokens.deleteMany({where:{user_id:{in:ids}}}),
            ])
        for(let id of ids){
            global.webSocket&&global.webSocket.closeUserClient(id)
        }
        return _delRes
    }

    revokeTokens(userId){
        return prisma.OAuthTokens.deleteMany({where: {user_id: userId}})
    }

    _omitUndefined(userModel){
        let res = {}
        for(let [key, value] of Object.entries(userModel)){
            if(value!==undefined) res[key] = value
        }
        return res
    }
}
