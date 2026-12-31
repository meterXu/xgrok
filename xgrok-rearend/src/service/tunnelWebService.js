import ResultModel from "../model/sys/resultModel.js";
import {checkUrl, randomUUID} from "../utils/index.js";
import {isDelete, status, tunnelType} from "../utils/enum.js";
import {Prisma} from "@prisma/client";
import prisma from "../utils/prisma.js"
import {isNonEmptyString} from "../utils/security.js"

export default class TunnelWebService {
    constructor() {
    }

    async queryTunnelWeb(pagination,orderBy,tunnelWebQuery) {
        return await prisma.$transaction([
            prisma.TunnelWeb.count({
                where: tunnelWebQuery
            }),
            prisma.TunnelWeb.findMany({
                where: tunnelWebQuery,
                orderBy: orderBy,
                skip: (pagination.pageNumber - 1) * pagination.pageSize,
                take: pagination.pageSize
            }),
        ])
    }

    async detailTunnelWeb(tunnelWebQuery, creator) {
        // 无 id 时不能用 findFirst，否则会退化成取表内第一条
        if(!tunnelWebQuery?.id) return null
        return await prisma.TunnelWeb.findFirst({
            where: {
               id: tunnelWebQuery.id,
               ...(creator ? {creator} : {})
            }
        })
    }

    async addTunnelWeb(tunnelWebModel) {
        let res = await prisma.TunnelWeb.create({
            data: {
              id:tunnelWebModel.id||randomUUID(),
              server_id:tunnelWebModel.server_id,
              client_id:tunnelWebModel.client_id,
              name:tunnelWebModel.name,
              host:tunnelWebModel.host,
              type:tunnelWebModel.type,
              port:tunnelWebModel.port,
              sort:tunnelWebModel.sort,
              creator:tunnelWebModel.creator,
              editor:tunnelWebModel.editor,
              created_time:tunnelWebModel.created_time||new Date().valueOf(),
              modified_time:tunnelWebModel.modified_time,
              status:tunnelWebModel.status,
              is_delete:tunnelWebModel.is_delete,
              is_remote:tunnelWebModel.is_remote,
              is_online:tunnelWebModel.is_online,
              is_real:tunnelWebModel.is_real,
              remark:tunnelWebModel.remark,
            }
        })
        return new ResultModel(res.id,null,true)
    }

    async editTunnelWeb(tunnelWebModel, creator) {
        // 无 id 时 Prisma updateMany 会忽略 undefined 条件导致全表更新，管理员路径也必须守卫
        if(!isNonEmptyString(tunnelWebModel?.id)){
            return new ResultModel(null,'请求参数不正确！',false,400)
        }
        tunnelWebModel.modified_time = tunnelWebModel.modified_time||Date.now().valueOf()
        // 先确认归属，避免非管理员改他人记录
        if(creator && !await this.detailTunnelWeb({id: tunnelWebModel.id}, creator)){
            return new ResultModel(null,'无权操作该数据！',false,403)
        }
        // 归属由服务端决定，避免前端通过 creator 转移记录
        if(creator) delete tunnelWebModel.creator
        // Prisma 4 的 update where 只接受唯一条件，带归属的写用 updateMany
        let res = await prisma.TunnelWeb.updateMany({
            where: {
                id: tunnelWebModel.id,
                ...(creator ? {creator} : {})
            },
            data: tunnelWebModel
            });
        return new ResultModel(tunnelWebModel.id,null,res.count===1)
    }

    async delTunnelWeb(id, creator) {
        if(!isNonEmptyString(id)){
            return new ResultModel(null,'请求参数不正确！',false,400)
        }
        if(creator && !await this.detailTunnelWeb({id}, creator)){
            return new ResultModel(null,'无权操作该数据！',false,403)
        }
        const res = await prisma.TunnelWeb.updateMany({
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

    async delTunnelWebBatch(ids, creator) {
        const res = await prisma.TunnelWeb.updateMany({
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
     * 检查名称占用情况，true未占用，false占用
     */
    async checkWeb(name,type,domain,port,server_id,user_id,client_id,tunnel_id){
        return new Promise(async (resolve, reject) => {
            const existSql = Prisma.sql`select sum(num) as num from (
            select count(*) num from ng_tunnel_web where name =${name}
                                                     and server_id=${server_id}
                                                     ${tunnel_id?Prisma.sql` and id!=${tunnel_id} `:Prisma.empty}
                                                     ${type===tunnelType.service?Prisma.sql` and creator=${user_id}`:Prisma.empty}
                                                     and is_delete=${isDelete.false}
                                                     and status=${status.enable}
            union
            select count(*) num from ng_tunnel_service where name = ${name}
                                                           and server_id=${server_id}
                                                           ${tunnel_id?Prisma.sql` and id!=${tunnel_id} `:Prisma.empty}
                                                           and is_delete=${isDelete.false}
                                                           and status=${status.enable}
            ) a`
            let existRes = await prisma.$queryRaw(existSql)
            if(existRes.length>0&&parseInt(existRes[0]['num'])>0){
                resolve(false)
            }else {
                let tunnelWeb = await this.detailTunnelWeb({id:tunnel_id})
                if(tunnelWeb?.name !== name){
                    let res = await checkUrl(name,domain,port,3000)
                    resolve(!res)
                }else{
                    resolve(true)
                }
            }
        })
    }
    checkUrl(name,domain,port){
        return checkUrl(name,domain,port,3000)
    }

}
