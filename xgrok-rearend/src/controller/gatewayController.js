import {request, summary, tags} from "koa-swagger-decorator";
import ResultModel from "../model/sys/resultModel.js";
import GatewayService from "../service/gatewayService.js";
import AlipayNotifyModel from "../model/alipayNotifyModel.js";
import EmailService from "../service/emailService";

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
        // 仅在订单首次原子进入付款成功态（TRADE_SUCCESS/TRADE_FINISHED）时推送前端，避免重复通知误推
        if(result?.firstPaidSuccess && result.order){
            global.webSocket.sendToClient({
                type:'order',
                userId:result.order.creator,
                isPaySuccess:true,
                orderId:result.order.id
            })
        }
        // 支付宝异步通知协议要求响应体严格返回纯文本 "success"，否则支付宝会在 25 小时内持续重推
        ctx.type = 'text/plain'
        ctx.body = result?.ok ? 'success' : 'failure'
    }

}