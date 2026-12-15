import {isDelete, status, VIPType} from "../utils/enum.js";
import {Prisma} from "@prisma/client";
import TunnelWebService from "./tunnelWebService.js";
import TunnelServiceService from "./tunnelServiceService.js";
import ResultModel from "../model/sys/resultModel.js";
import OrderService from "./orderService.js";
import {randomString} from "../utils";

const {PrismaClient} = require("@prisma/client");
const prisma = new PrismaClient();
export default class UserService {
    constructor() {
        if (!this.tunnelWebService)
            this.tunnelWebService = new TunnelWebService()
        if (!this.tunnelServiceService)
            this.tunnelServiceService = new TunnelServiceService()
        if (!this.orderService)
            this.orderService = new OrderService()
    }

    async queryTunnelWebConfig(serverId, userId, clientId) {
        let querySql = Prisma.sql`
            select a.*
            from ng_tunnel_web a
            where a.creator = ${userId}
              and server_id = ${serverId}
              and client_id = ${clientId}
              and a.is_delete = ${isDelete.false}
            order by created_time desc, sort asc`
        return prisma.$queryRaw(querySql)
    }

    async queryTunnelServiceConfig(serverId, userId, clientId) {
        let querySql = Prisma.sql`
            select a.*
            from ng_tunnel_service a
            where a.creator = ${userId}
              and server_id = ${serverId}
              and client_id = ${clientId}
              and a.is_delete = ${isDelete.false}
            order by created_time desc, sort asc`
        return prisma.$queryRaw(querySql)
    }

    async checkTunnelNum(userId, server_id, client_id, type) {
        let nowPlan = await this.orderService.queryPayPlan(userId)
        if (nowPlan.value === VIPType.no.value) {
            let countRes = await this.queryTunnelCount(userId, server_id, client_id)
            if (countRes[type] >= 1) {
                return new ResultModel(countRes, "抱歉！免费计划用户只能添加一个网页隧道和一个服务隧道！", false)
            }
        }
        return new ResultModel(null, null, true)
    }

    async queryTunnelCount(userId, serverId, clientId) {
        let where = [
            Prisma.sql`a.status = ${status.enable}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
            Prisma.sql`b.status = ${status.enable}`,
            Prisma.sql`b.is_delete = ${isDelete.false}`,
            userId && Prisma.sql`a.creator = ${userId}`,
            serverId && Prisma.sql`a.server_id = ${serverId}`,
            clientId && Prisma.sql`a.client_id = ${clientId}`,
        ].filter(Boolean)
        let whereAll = [
            Prisma.sql`a.status = ${status.enable}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
            Prisma.sql`b.status = ${status.enable}`,
            Prisma.sql`b.is_delete = ${isDelete.false}`,
            userId && Prisma.sql`a.creator = ${userId}`,
            serverId && Prisma.sql`a.server_id = ${serverId}`,
        ].filter(Boolean)
        let webQuery = Prisma.sql`select a.*
                        from ng_tunnel_web a
                                 inner join ng_client b on a.client_id = b.id
                            ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
                        order by b.hostname desc`
        let webQueryAll = Prisma.sql`select a.*
                                 from ng_tunnel_web a
                                          inner join ng_client b on a.client_id = b.id
                                     ${whereAll.length ? Prisma.sql`where ${Prisma.join(whereAll, " AND ")}` : Prisma.empty}
                                 order by b.hostname desc`
        let serviceQuery = Prisma.sql`select a.*
                            from ng_tunnel_service a
                                     inner join ng_client b on a.client_id = b.id
                                ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
                            order by b.hostname desc`
        let serviceQueryAll = Prisma.sql`select a.*
                                     from ng_tunnel_service a
                                              inner join ng_client b on a.client_id = b.id
                                         ${whereAll.length ? Prisma.sql`where ${Prisma.join(whereAll, " AND ")}` : Prisma.empty}
                                     order by b.hostname desc`
        let queryRes = await prisma.$transaction([
            prisma.$queryRaw(webQuery),
            prisma.$queryRaw(serviceQuery),
            prisma.$queryRaw(webQueryAll),
            prisma.$queryRaw(serviceQueryAll),
        ])
        return {
            web: queryRes[0],
            service: queryRes[1],
            allWeb: queryRes[2],
            allService: queryRes[3],
        }
    }

    async queryManageTunnelWebConfig(pagination, userId) {
        const where = [
            Prisma.sql`a.status = ${status.enable}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
            Prisma.sql`a.creator = ${userId}`,
        ].filter(Boolean)
        const totalSql = Prisma.sql`
        select count(a.id) _all from ng_tunnel_web a
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`
        let querySql = Prisma.sql`select a.id,
                               b.name    server_name,
                               b.id   as server_id,
                               c.hostname,
                               c.id   as client_id,
                               a.name as name,
                               b.domain,
                               b.http_port,
                               b.https_port,
                               a.host,
                               a.type,
                               a.port,
                               a.remark,
                               a.status,
                               a.is_delete
                        from ng_tunnel_web as a
                                 left join ng_server b on a.server_id = b.id
                                 left join ng_client c on a.client_id = c.id
                            ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
                        order by a.created_time desc
                            limit ${(pagination.pageNumber - 1) * pagination.pageSize}, ${pagination.pageSize}`
        let totalRes = await prisma.$queryRaw(totalSql)
        let recordRes = await prisma.$queryRaw(querySql)
        return [totalRes[0]._all, recordRes]
    }

    async queryManageTunnelServiceConfig(pagination, userId) {
        const where = [
            Prisma.sql`a.status = ${status.enable}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
            Prisma.sql`a.creator = ${userId}`,
        ].filter(Boolean)
        const totalSql = Prisma.sql`
        select count(a.id) _all from ng_tunnel_service a
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`
        let querySql = Prisma.sql`select a.id,
                               b.name    server_name,
                               b.id   as server_id,
                               c.hostname,
                               c.id   as client_id,
                               a.name as name,
                               b.domain,
                               a.remote_port,
                               a.type,
                               a.host,
                               a.port,
                               a.remark,
                               a.status,
                               a.is_delete
                        from ng_tunnel_service as a
                                 left join ng_server b on a.server_id = b.id
                                 left join ng_client c on a.client_id = c.id
                            ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
                        order by a.created_time desc
                            limit ${(pagination.pageNumber - 1) * pagination.pageSize}, ${pagination.pageSize}`
        let totalRes = await prisma.$queryRaw(totalSql)
        let recordRes = await prisma.$queryRaw(querySql)
        return [totalRes[0]._all, recordRes]
    }

    async getRandomSubName(serverId) {
        const subName = randomString(6)
        let randomCount = 0
        while (randomCount < 10) {
            const tunnels = await prisma.$transaction([
                prisma.TunnelWeb.findMany({
                    where: {
                        server_id: serverId,
                        name: subName,
                        status: status.enable,
                        is_delete: isDelete.false
                    }
                }),
                prisma.TunnelService.findMany({
                    where: {
                        server_id: serverId,
                        name: subName,
                        status: status.enable,
                        is_delete: isDelete.false
                    }
                })
            ])
            if ((tunnels[0].length+tunnels[1].length) === 0) {
                return subName
            } else {
                randomCount++
            }
        }
        return null
    }

    async validateServerNameAndSecret(serverId,serverName,secretKey) {
        let where = [
            Prisma.sql`a.server_id = ${serverId}`,
            Prisma.sql`a.name = ${serverName}`,
            Prisma.sql`a.secret_key = ${secretKey}`,
        ].filter(Boolean)
        let totalSql = Prisma.sql`
        select count(a.id) _all from ng_tunnel_service a
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`
        let totalRes = await prisma.$queryRaw(totalSql)
        return totalRes[0]._all>0
    }

    async queryTunnelStatistics(userId, serverId, clientId){
        let where = [
            Prisma.sql`a.status = ${status.enable}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
            Prisma.sql`b.status = ${status.enable}`,
            Prisma.sql`b.is_delete = ${isDelete.false}`,
            userId && Prisma.sql`a.creator = ${userId}`,
            serverId && Prisma.sql`a.server_id = ${serverId}`,
            clientId && Prisma.sql`a.client_id = ${clientId}`,
        ].filter(Boolean)
        let whereAll = [
            Prisma.sql`a.status = ${status.enable}`,
            Prisma.sql`a.is_delete = ${isDelete.false}`,
            Prisma.sql`b.status = ${status.enable}`,
            Prisma.sql`b.is_delete = ${isDelete.false}`,
            userId && Prisma.sql`a.creator = ${userId}`,
            serverId && Prisma.sql`a.server_id = ${serverId}`,
        ].filter(Boolean)
        let webQuery = Prisma.sql`select count(a.id) as num
                        from ng_tunnel_web a
                                 inner join ng_client b on a.client_id = b.id
                            ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
                        order by b.hostname desc`
        let webQueryAll = Prisma.sql`select count(a.id) as num
                                 from ng_tunnel_web a
                                          inner join ng_client b on a.client_id = b.id
                                     ${whereAll.length ? Prisma.sql`where ${Prisma.join(whereAll, " AND ")}` : Prisma.empty}
                                 order by b.hostname desc`
        let serviceQuery = Prisma.sql`select count(a.id) as num
                            from ng_tunnel_service a
                                     inner join ng_client b on a.client_id = b.id
                                ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
                            order by b.hostname desc`
        let serviceQueryAll = Prisma.sql`select count(a.id) as num
                                     from ng_tunnel_service a
                                              inner join ng_client b on a.client_id = b.id
                                         ${whereAll.length ? Prisma.sql`where ${Prisma.join(whereAll, " AND ")}` : Prisma.empty}
                                     order by b.hostname desc`
        let queryRes = await prisma.$transaction([
            prisma.$queryRaw(webQuery),
            prisma.$queryRaw(serviceQuery),
            prisma.$queryRaw(webQueryAll),
            prisma.$queryRaw(serviceQueryAll),
        ])
        return {
            web: queryRes[0][0]['num'],
            service: queryRes[1][0]['num'],
            allWeb: queryRes[2][0]['num'],
            allService: queryRes[3][0]['num'],
        }
    }
}
