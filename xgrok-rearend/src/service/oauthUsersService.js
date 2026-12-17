import OAuthUsersModel from "../model/oauthUsersModel.js";
import {isDelete, roleId, status} from "../utils/enum.js";
import {Prisma} from "@prisma/client";
import {isNullOrUndefined, randomUUID} from "../utils/index.js";
import EmailService from "./emailService.js";
import OrderByModel from "../model/sys/orderByModel.js";
import PaginationModel from "../model/sys/paginationModel.js";
const {PrismaClient} = require("@prisma/client");
const prisma = new PrismaClient();

export default class OAuthUsersService {
    constructor() {
        if(!this.emailService)
            this.emailService = new EmailService()
    }

    async queryOAuthUsers(query) {
        let oauthUsersModel = new OAuthUsersModel(query)
        let where = [
            oauthUsersModel.username && Prisma.sql`a.username = ${oauthUsersModel.username}`,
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

    async register(userModel,validateCode){
        userModel.id = randomUUID()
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
            }),
            prisma.ng_email.updateMany({
                where:{
                    email:userModel.username,
                    code:validateCode,
                    status:status.enable,
                    is_delete:isDelete.false,
                },
                data:{
                    status:status.disable,
                    modified_time:new Date().valueOf(),
                }
            })
        ])
        return res
    }

    async validateCode(emailQuery){
        emailQuery.expire_time = {
            gt: new Date().valueOf(),
        }
        // 强制仅匹配未消费、未删除的验证码
        emailQuery.status = status.enable
        emailQuery.is_delete = isDelete.false
        const queryRes = await this.emailService.queryEmail(new PaginationModel({pageNumber:1,pageSize:1}),new OrderByModel({}),emailQuery)
        return queryRes[1].length>0?queryRes[1][0]:null
    }

    async changePwd(userModel,validateCode){
        const now = new Date().valueOf()
        // 忽略客户端传入的 id，仅按 username 定位用户，杜绝跨账号 IDOR
        const user = await this.queryOAuthUsers({username: userModel.username})
        if(!user){
            return false
        }
        // 原子消费验证码：仅当 邮箱+验证码 仍有效时消费一次
        const consumed = await prisma.ng_email.updateMany({
            where:{
                email: userModel.username,
                code: validateCode,
                status: status.enable,
                is_delete: isDelete.false,
                expire_time: { gt: now }
            },
            data:{
                status: status.disable,
                modified_time: now
            }
        })
        if(consumed.count !== 1){
            return false
        }
        // 更新密码并撤销该用户所有已签发 token
        await prisma.$transaction([
            prisma.OAuthUsers.update({
                where: { id: user.id },
                data: {
                    password: userModel.password,
                    modified_time: now
                }
            }),
            prisma.OAuthTokens.deleteMany({ where: { user_id: user.id } })
        ])
        return true
    }

    async detail(userId){
        // 字段白名单，绝不回传 password
        return await prisma.OAuthUsers.findUnique({
            where:{
                id:userId
            },
            select:{
                id:true,
                username:true,
                nickname:true,
                creator:true,
                editor:true,
                sort:true,
                status:true,
                is_delete:true,
                created_time:true,
                modified_time:true,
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
        // 字段白名单，避免前端任意覆盖审计/角色字段
        const data = {
            username: userModel.username,
            nickname: userModel.nickname,
            sort: userModel.sort,
            status: userModel.status,
            is_delete: userModel.is_delete,
            modified_time: userModel.modified_time,
        }
        if(userModel.password){
            data.password = userModel.password
        }
        const res = await prisma.OAuthUsers.update({where: {id: userModel.id}, data: data})
        // 禁用或删除用户时撤销其所有已签发 token
        if(userModel.status === status.disable || userModel.is_delete === isDelete.true){
            await prisma.OAuthTokens.deleteMany({where: {user_id: userModel.id}})
        }
        return res
    }

    createUser(userModel) {
        userModel.id = randomUUID()
        return prisma.$transaction([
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
    }

    delUser(ids,isPhysics=false){
        if(isPhysics){
            return prisma.$transaction([
                prisma.UserRole.deleteMany({where:{user_id:{in:ids}}}),
                prisma.OAuthTokens.deleteMany({where:{user_id:{in:ids}}}),
                prisma.OAuthUsers.deleteMany({where:{id:{in:ids}}})
            ])
        }else{
            return prisma.$transaction([
                prisma.UserRole.updateMany({data:{is_delete: isDelete.true,}, where:{user_id:{in:ids}}}),
                prisma.OAuthTokens.deleteMany({where:{user_id:{in:ids}}}),
                prisma.OAuthUsers.updateMany({data: {is_delete: isDelete.true,}, where: {id:{in:ids}}}),
            ])
        }
    }
}
