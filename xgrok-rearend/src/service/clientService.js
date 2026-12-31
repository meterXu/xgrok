import {randomUUID} from "../utils/index.js";
import {isDelete, status} from "../utils/enum.js";

import prisma from "../utils/prisma.js"
import {isNonEmptyString} from "../utils/security.js"
export default class ClientService {
    constructor() {
    }

    async queryClient(pagination, orderBy, clientModel) {
        const _where = {
            OR: [
                {hostname:clientModel.hostname},
                {device_id:clientModel.device_id}
            ],
            status:status.enable,
            is_delete:isDelete.false,
            creator: clientModel.creator
        }
        return await prisma.$transaction([prisma.ng_client.count({where: _where}), prisma.ng_client.findMany({
            where: _where,
            orderBy: orderBy,
            skip: (pagination.pageNumber - 1) * pagination.pageSize,
            take: pagination.pageSize
        })])
    }

    async queryClientList(pagination, orderBy, clientModel) {
        return await prisma.$transaction([prisma.ng_client.count({where: clientModel}), prisma.ng_client.findMany({
            where: clientModel,
            orderBy: orderBy,
            skip: (pagination.pageNumber - 1) * pagination.pageSize,
            take: pagination.pageSize
        })])
    }

    async queryClientByHostNameOrDeviceId(hostname,device_id,creator) {
        const _where = {
            OR:[
                {hostname:hostname},
                {device_id:device_id}
            ],
            creator:creator,
            status:status.enable,
            is_delete:isDelete.false
        }
        return await prisma.ng_client.findFirst({
            where: _where
        })
    }

    async detailClient(clientModel, creator) {
        // 无 id 时不能用 findFirst，否则会退化成取表内第一条
        if(!clientModel?.id) return null
        return await prisma.ng_client.findFirst({
            where: {
                id: clientModel.id,
                ...(creator ? {creator} : {})
            }
        })
    }

    addClient(clientModel) {
        return prisma.ng_client.create({
            data: {
                id: clientModel.id || randomUUID(),
                hostname: clientModel.hostname,
                osVersion: clientModel.osVersion,
                deviceId: clientModel.deviceId,
                sort: clientModel.sort,
                is_vip: clientModel.is_vip,
                creator: clientModel.creator,
                editor: clientModel.editor,
                created_time: clientModel.created_time||new Date().valueOf(),
                modified_time: clientModel.modified_time,
                status: clientModel.status,
                is_delete: clientModel.is_delete,
            }
        })
    }

    async editClient(clientModel, creator) {
        // 无 id 时 Prisma updateMany 会忽略 undefined 条件导致全表更新，管理员路径也必须守卫
        if(!isNonEmptyString(clientModel?.id)){
            return null
        }
        clientModel.modified_time = clientModel.modified_time||new Date().valueOf()
        if(creator){
            if(!await this.detailClient({id: clientModel.id}, creator)){
                return null
            }
            // 归属由服务端决定，避免前端篡改 creator 转移记录
            delete clientModel.creator
        }
        // Prisma 4 的 update where 只接受唯一条件，带归属的写用 updateMany
        let res = await prisma.ng_client.updateMany({
            where: {
                id: clientModel.id,
                ...(creator ? {creator} : {})
            },
            data: clientModel
        });
        return res.count===1?{id: clientModel.id}:null
    }

    async delClient(id, creator) {
        if(!isNonEmptyString(id)){
            return null
        }
        if(creator && !await this.detailClient({id}, creator)){
            return null
        }
        let res = await prisma.ng_client.updateMany({
            data: {is_delete: isDelete.true,},
            where: {
                id: id,
                ...(creator ? {creator} : {})
            }
        })
        return res.count===1?{id}:null
    }
}
