import ResultModel from "../model/sys/resultModel.js";
import {checkServerOnline, randomUUID} from "../utils/index.js";
import {isDelete, status,serviceType} from "../utils/enum.js";
import {Prisma} from "@prisma/client";
import OrderService from "./orderService";
import prisma from "../utils/prisma.js"
import {isNonEmptyString} from "../utils/security.js"

export default class TunnelServiceService {
    constructor() {
        if(!this.orderService)
            this.orderService = new OrderService()
    }

    async queryTunnelService(pagination,orderBy,tunnelServiceQuery) {
        return await prisma.$transaction([
            prisma.TunnelService.count({
                where: tunnelServiceQuery
            }),
            prisma.TunnelService.findMany({
                where: tunnelServiceQuery,
                orderBy: orderBy,
                skip: (pagination.pageNumber - 1) * pagination.pageSize,
                take: pagination.pageSize
            }),
        ])
    }

    async detailTunnelService(tunnelServiceQuery, creator) {
        // 无 id 时不能用 findFirst，否则会退化成取表内第一条
        if(!tunnelServiceQuery?.id) return null
        let res = await prisma.TunnelService.findFirst({
            where: {
               id: tunnelServiceQuery.id,
               ...(creator ? {creator} : {})
            }
        })
        return res
    }

    async addTunnelService(tunnelServiceModel) {
        let res = await prisma.TunnelService.create({
            data: {
              id:tunnelServiceModel.id||randomUUID(),
              server_id:tunnelServiceModel.server_id,
              client_id:tunnelServiceModel.client_id,
              name:tunnelServiceModel.name,
              host:tunnelServiceModel.host,
              type:tunnelServiceModel.type,
              server_name:tunnelServiceModel.server_name,
              secret_key:tunnelServiceModel.secret_key,
              port:tunnelServiceModel.port,
              remote_port:tunnelServiceModel.remote_port,
              sort:tunnelServiceModel.sort,
              creator:tunnelServiceModel.creator,
              editor:tunnelServiceModel.editor,
              created_time:tunnelServiceModel.created_time||new Date().valueOf(),
              modified_time:tunnelServiceModel.modified_time,
              status:tunnelServiceModel.status,
              is_delete:tunnelServiceModel.is_delete,
              is_remote:tunnelServiceModel.is_remote,
              is_online:tunnelServiceModel.is_online,
              remark:tunnelServiceModel.remark,
            }
        })
        return res
    }

    async editTunnelService(tunnelServiceModel, creator) {
        // 无 id 时 Prisma updateMany 会忽略 undefined 条件导致全表更新，管理员路径也必须守卫
        if(!isNonEmptyString(tunnelServiceModel?.id)){
            return new ResultModel(null,'请求参数不正确！',false,400)
        }
        tunnelServiceModel.modified_time = tunnelServiceModel.modified_time||new Date().valueOf()
        if(creator && !await this.detailTunnelService({id: tunnelServiceModel.id}, creator)){
            return new ResultModel(null,'无权操作该数据！',false,403)
        }
        // 归属由服务端决定，避免前端通过 creator 转移记录
        if(creator) delete tunnelServiceModel.creator
        // Prisma 4 的 update where 只接受唯一条件，带归属的写用 updateMany
        let res = await prisma.TunnelService.updateMany({
            where: {
                id: tunnelServiceModel.id,
                ...(creator ? {creator} : {})
            },
            data: tunnelServiceModel
            });
        return new ResultModel(tunnelServiceModel.id,null,res.count===1)
    }

    async delTunnelService(id, creator) {
        if(!isNonEmptyString(id)){
            return new ResultModel(null,'请求参数不正确！',false,400)
        }
        if(creator && !await this.detailTunnelService({id}, creator)){
            return new ResultModel(null,'无权操作该数据！',false,403)
        }
        const res = await prisma.TunnelService.updateMany({
              data:{
                  is_delete: isDelete.true,
              },
              where: {
                  id: id,
                  ...(creator ? {creator} : {})
              }
        })
        return new ResultModel(id,null,res.count===1)
    }

    async delTunnelServiceBatch(ids, creator) {
        const res = await prisma.TunnelService.updateMany({
            data:{
                is_delete: isDelete.true,
            },
            where: {
                id: {
                    in:ids
                },
                ...(creator ? {creator} : {})
            }
        })
        // 非管理员一条都没删到，说明这些记录不属于他
        if(creator && res.count===0){
            return new ResultModel(null,'无权操作该数据！',false,403)
        }
        return new ResultModel(res.count,null,true)
    }

    /**
     * 检查服务端口占用情况，true未占用，false占用
     * @param domain 域名
     * @param port 端口号
     * @param server_id 服务端id
     * @param user_id 用户id
     * @param id id
     * @param type 服务类型
     * @return boolean
     */
    async checkPort(domain,port,server_id,user_id,id,type=serviceType.tcp){
        return new Promise(async (resolve, reject) => {
            let existSql = Prisma.sql`select sum(num) num from (
            select !count(*) num from ng_port_range where server_id=${server_id} and (min_port <= ${port} and max_port >= ${port})
            and is_delete=${isDelete.false} and status=${status.enable} and type=${type}
            union all
            select count(*) num from ng_tunnel_service where remote_port=${port} and server_id=${server_id}
            ${id?Prisma.sql` and id!=${id} `:Prisma.empty}
            and is_delete=${isDelete.false} and status=${status.enable} and type=${type}
            ) a`
            let existRes = await prisma.$queryRaw(existSql)
            if(existRes.length>0&&parseInt(existRes[0]['num'])>0) {
                resolve(false)
            }else{
                let service = await this.detailTunnelService({id:id})
                if(service?.remote_port!==port){
                    let res = await checkServerOnline(domain,port,type)
                    resolve(!res)
                }else{
                    resolve(true)
                }
            }
        })
    }
}
