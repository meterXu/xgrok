import {request, summary, tags} from "koa-swagger-decorator";
import ResultModel from "../model/sys/resultModel.js";
import GatewayService from "../service/gatewayService.js";
import AlipayNotifyModel from "../model/alipayNotifyModel.js";
import EmailService from "../service/emailService";
import {isSysPaySuccess} from "../utils/index.js";

const tag = tags(['gateway'])
export default class GatewayController {
    constructor() {
        if(!this.gatewayService){
            this.gatewayService = new GatewayService()
        }
        if(!this.emailService){
            this.emailService = new EmailService()
        }
    }
    @request('get', '/gateway')
    @summary('支付网关')
    @tag
    async acceptMessage(ctx) {
        await this.gatewayService.acceptMessage()
        const res = new ResultModel('hello gateway', null, true)
        ctx.result(res)
    }

    @request('post', '/gateway/notify')
    @summary('通知回调地址')
    @tag
    async notify(ctx) {
        console.log('alipay notify post formData',ctx.request.body)
        const alipayNotifyModel = new AlipayNotifyModel(ctx.request.body)
        const result = await this.gatewayService.dealWithNotify(alipayNotifyModel)
        // 仅在订单真正付款成功（TRADE_SUCCESS/TRADE_FINISHED）时才通知前端，
        // 避免扫码未支付（WAIT_BUYER_PAY）或交易关闭（TRADE_CLOSED）误推支付成功
        if(result && isSysPaySuccess(result.pay_status)){
            // 向前端发送付款状态
            global.webSocket.sendToClient({
                type:'order',
                userId:result.creator,
                isPaySuccess:true,
                orderId:result.id
            })
        }
        const res = new ResultModel(null, null, !!result)
        ctx.result(res)
    }

}