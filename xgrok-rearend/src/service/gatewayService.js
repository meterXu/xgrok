import OrderService from "./orderService.js";
import {notifyStatus} from "../utils/enum.js";
import {aliPayPaymentToSys, getPaySuccessEmail, isEmail} from "../utils/index.js";
import EmailService from "./emailService.js";
import OAuthUsersService from "./oauthUsersService.js";
import config from "../config.js";

export default class GatewayService {
    constructor() {
        if(!this.orderService){
            this.orderService = new OrderService()
        }
        if(!this.oauthUsersService){
            this.oauthUsersService = new OAuthUsersService()
        }
        if(!this.emailService){
            this.emailService = new EmailService()
        }
    }

    async acceptMessage() {
    }

    async dealWithNotify(alipayNotifyModel){
        if(!alipayNotifyModel.isSignPass()){
            return {ok: false, firstPaidSuccess: false, order: null}
        }
        const order = await this.orderService.detailOrderByOrderId({trade_no:alipayNotifyModel.out_trade_no})
        if(!order || alipayNotifyModel.app_id!==config.alipay_appId){
            return {ok: false, firstPaidSuccess: false, order: null}
        }
        const _aliPayPaymentToSys = aliPayPaymentToSys(alipayNotifyModel.trade_status)
        const extraData = {
            is_notify: notifyStatus.yes,
            notify_time: alipayNotifyModel.gmt_create?new Date(alipayNotifyModel.gmt_create).valueOf():Date.now(),
            payed_time: alipayNotifyModel.gmt_payment?new Date(alipayNotifyModel.gmt_payment).valueOf():undefined,
        }
        const transitionRes = await this.orderService.transitionPayStatus(order.id, _aliPayPaymentToSys, extraData)
        if(transitionRes.firstPaidSuccess){
            let user = await this.oauthUsersService.detail(order.creator)
            if(user&&isEmail(user.username)){
                // 仅首次原子跃迁为付款成功态时发送邮件；发信失败不阻断向支付宝返回 success
                console.log(`Send an email about the user[${user.username}]'s order, order's payment status is [${alipayNotifyModel.trade_status}]`)
                const emailContent = getPaySuccessEmail(alipayNotifyModel)
                try {
                    await this.emailService.sendEmail(user.username,emailContent.subject,emailContent.html)
                } catch (err) {
                    console.error(`Send payment success email failed for order[${order.id}]:`, err)
                }
            }
        }
        return {
            ok: true,
            firstPaidSuccess: transitionRes.firstPaidSuccess,
            order: transitionRes.order || order,
        }
    }
}
