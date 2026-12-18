import OAuthClientsModel from "../model/oauthClientsModel.js";
import config from "../config.js";
import {isDelete, status} from "../utils/enum.js";
import {isNonEmptyString, safeEqual} from "../utils/security.js";
import prisma from "../utils/prisma.js"

export default class OAuthClientsService {
    constructor() {
    }

    async queryOAuthClients(query) {
        const oAuthClientsModel = new OAuthClientsModel(query)
        // 缺 client_id 时 findFirst 会退化为取表内第一行，必须拒绝
        if(!isNonEmptyString(oAuthClientsModel.client_id)){
            return null
        }
        let res = await prisma.OAuthClients.findFirst({
            where: {
                client_id: oAuthClientsModel.client_id,
                status: status.enable,
                is_delete: isDelete.false
            },
            select:{
                id:true,
                client_id:true,
                client_secret:true
            }
        })
        if(!res){
            return null
        }
        // 注册链路只按 client_id 查客户端；鉴权链路必须比对 secret
        if(isNonEmptyString(oAuthClientsModel.client_secret)
            && !safeEqual(res.client_secret, oAuthClientsModel.client_secret)){
            return null
        }
        res.grants = config.grants
        return res
    }
}
