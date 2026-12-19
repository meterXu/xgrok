import {
    aliPayPaymentToSys,
    getPayRefundEmail,
    getPaySuccessEmail, getSubjectName,
    isEmail, isNullOrUndefined,
    isSysPaySuccess,
    randomUUID
} from "../utils/index.js";
import {isDelete, isNotify, payStatus, planType, status, VIPType} from "../utils/enum.js";
import {Prisma} from "@prisma/client";
import ProductService from "./productService.js";
import moment from "moment";
import config from "../config.js";
import EmailService from "./emailService.js";
import OAuthUsersService from "./oauthUsersService.js";
import CouponService from './couponService'
import CouponOrderModel from '../model/couponOrderModel'

import prisma from "../utils/prisma.js"
export default class OrderService {
    constructor() {
        if(!this.productService){
            this.productService  = new ProductService()
        }
        if(!this.oauthUsersService){
            this.oauthUsersService = new OAuthUsersService()
        }
        if(!this.emailService){
            this.emailService = new EmailService()
        }
        if(!this.couponService){
          this.couponService = new CouponService()
        }
    }

    async queryOrder(pagination, orderBy, orderModel) {
        const where = [
            orderModel.pay_time_start && Prisma.sql`a.payed_time >= ${orderModel.pay_time_start}`,
            orderModel.pay_time_end && Prisma.sql`a.payed_time <= ${orderModel.pay_time_end}`,
            orderModel.created_time_start && Prisma.sql`a.created_time >= ${orderModel.created_time_start}`,
            orderModel.created_time_end && Prisma.sql`a.created_time <= ${orderModel.created_time_end}`,
            orderModel.trade_no && Prisma.sql`a.trade_no like ${`%${orderModel.trade_no}%`}`,
            orderModel.pay_status && Prisma.sql`a.pay_status = ${orderModel.pay_status}`,
            orderModel.creator && Prisma.sql`a.creator = ${orderModel.creator}`,
            orderModel.username && Prisma.sql`c.username like ${`%${orderModel.username}%`}`,
            orderModel.is_manage===1?!isNullOrUndefined(orderModel.status)&&Prisma.sql`a.status = ${orderModel.status}`:Prisma.sql`a.status = ${status.enable}`,
            orderModel.is_manage===1?!isNullOrUndefined(orderModel.is_delete)&&Prisma.sql`a.is_delete = ${orderModel.is_delete}`:Prisma.sql`a.is_delete = ${isDelete.false}`,
        ].filter(Boolean)
        const totalSql = Prisma.sql`
        select count(*) _all from ng_order a
        inner join ng_product b on a.product_id = b.id and b.status=${status.enable} and b.is_delete=${isDelete.false}
        left join oauth_users c on a.creator = c.id
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`

        const querySql = Prisma.sql`
        select a.id,a.trade_no,a.product_id,b.name,b.type,a.expired_time,a.pay_price,a.pay_num,a.pay_total_amount,a.pay_status,
               a.will_expire_notify_time,a.expired_notify_time,a.status,a.is_delete,
               a.created_time,a.payed_time,a.refund_time,a.remark,c.username,a.creator from ng_order a
        inner join ng_product b on a.product_id = b.id and b.status=${status.enable} and b.is_delete=${isDelete.false}
        left join oauth_users c on a.creator = c.id
        ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}
        order by a.sort asc,a.created_time desc
        limit ${(pagination.pageNumber - 1) * pagination.pageSize}, ${pagination.pageSize}
        `
        let totalRes = await prisma.$queryRaw(totalSql)
        let recordRes = await prisma.$queryRaw(querySql)
        return [totalRes[0]._all,recordRes]
    }

    async queryOrderList(orderQuery){
        const where = [
            orderQuery.pay_status!==undefined && Prisma.sql`pay_status = ${orderQuery.pay_status}`,
            Prisma.sql`status = ${status.enable}`,
            Prisma.sql`is_delete = ${isDelete.false}`,
        ].filter(Boolean)
        return await prisma.$queryRaw(Prisma.sql`select * from ng_order ${where.length ? Prisma.sql`where ${Prisma.join(where, " AND ")}` : Prisma.empty}`)
    }

    async detailOrder(orderModel, creator) {
        // 无 id 时不能用 findFirst，否则会退化成取表内第一条
        if(!orderModel?.id) return null
        return await prisma.ng_order.findFirst({
            where: {
                id: orderModel.id,
                ...(creator ? {creator} : {})
            }
        })
    }

    async detailOrderByOrderId(orderModel) {
        return await prisma.ng_order.findFirst({where: {trade_no: orderModel.trade_no}})
    }

    async addOrder(orderModel,userId,isManual = false) {
        const productModel = await this.productService.detailProduct({id:orderModel.product_id})
        const couponModel = orderModel.coupon_code?await this.couponService.detailCouponByCode(orderModel.coupon_code):null
        const out_trade_no = new moment().format('yyyyMMDDHHmmssms').toString()
        const pay_total_amount = this.computePayPrice(orderModel,productModel,couponModel).toString()
        const subject = getSubjectName(productModel.name,orderModel.pay_num)
        const nowPlan = await this.queryPayPlan(userId)
        let alipayRes = {}
        let addData = {
            /** generate by CodeGirl */
            id: orderModel.id || randomUUID(),
            trade_no: out_trade_no,
            product_id: orderModel.product_id,
            remark: orderModel.remark,
            pay_total_amount: pay_total_amount,
            pay_price: productModel.price,
            pay_num: orderModel.pay_num,
            payed_time: orderModel.payed_time,
            pay_status: orderModel.pay_status,
            refund_time:orderModel.refund_time,
            alipay_qrCode:null,
            alipay_traceId:null,
            sort: orderModel.sort,
            creator: userId,
            editor: orderModel.editor,
            created_time: orderModel.created_time||new Date().valueOf(),
            modified_time: orderModel.modified_time,
            expired_time:this.getPlanExpiredTime(nowPlan,productModel.type,orderModel.pay_num),
            status: orderModel.status,
            is_delete: orderModel.is_delete,
        }
        if(!isManual){
            alipayRes =  await this.createAliPayOrder(out_trade_no,pay_total_amount,subject)
            if(alipayRes.hasOwnProperty('qrCode')){
                addData.alipay_qrCode = alipayRes.qrCode
                addData.alipay_traceId = alipayRes.traceId
                addData.pay_status = payStatus.unPayment
            }else{
                console.error(`调用alipay.trade.pay失败,${JSON.stringify(alipayRes)}`)
                return null
            }
        }
        let res = await prisma.$transaction(couponModel?[
          prisma.ng_order.create({
            data:addData
          }),
          prisma.ng_coupon_order.create({
            data:new CouponOrderModel({
              id:randomUUID(),
              coupon_id:couponModel.id,
              order_id:addData.id,
              creator:addData.creator,
              editor:addData.editor,
              created_time:addData.created_time,
              modified_time:addData.modified_time,
              status:status.enable,
              is_delete:isDelete.false
            })
          })
        ]:[prisma.ng_order.create({
          data:addData
        })])
        if(res){
            return Object.assign(alipayRes,{id:res[0].id})
        }else{
            return null
        }
    }

    editOrder(orderModel) {
        orderModel.modified_time = orderModel.modified_time || new Date().valueOf()
        if(!orderModel.pay_total_amount){
            if(orderModel.pay_price&&orderModel.pay_num){
                orderModel.pay_total_amount = this.computePayPrice(orderModel,{price:orderModel.pay_price},null).toString()
            }
        }
        return prisma.ng_order.update({where: {id: orderModel.id}, data: orderModel});
    }

    delOrder(ids) {
        return prisma.ng_order.updateMany({data: {is_delete: isDelete.true,}, where: {id:{in:ids}}})
    }

    async queryPayPlan(userId){
        const querySql = Prisma.sql`select b.name,b.type,a.expired_time,a.pay_status from ng_order a
                            inner join ng_product b on a.product_id = b.id and b.status=${status.enable} and b.is_delete=${isDelete.false}
                            where a.creator=${userId}
                            and a.status=${status.enable} and a.is_delete=${isDelete.false} and a.pay_status in (${payStatus.paymentSuccess},${payStatus.paymentFinished})
                            and a.expired_time > unix_timestamp()*1000
                            order by a.created_time desc limit 0,1`
        let recordRes = await prisma.$queryRaw(querySql)
        return recordRes.length>0?{
            ...VIPType.vip,
            plan:{
                name:recordRes[0].name,
                type:recordRes[0].type,
                expired_time:recordRes[0].expired_time
            }
        }:{
            ...VIPType.no,
            plan: {
                name:'免费计划',
                type:0,
                expired_time:new Date("2999-12-31T23:59:59+08:00").valueOf()
            }
        }
    }

    getPlanExpiredTime(nowPlan,productType,payNum){
        let expiredTime,amount,unit = null
        switch (productType){
            case planType.year:{
                amount = 1*payNum
                unit='year'
            }break
            case planType.quarter:{
                amount = 3*payNum
                unit='month'
            }break
            default:{
                amount = 1*payNum
                unit = 'month'
            }break
        }
        expiredTime = new moment(nowPlan.value===planType.free?new Date().valueOf():Number(nowPlan.plan.expired_time)).add(amount,unit).toDate()
        return expiredTime.valueOf()
    }

    async createAliPayOrder(out_trade_no,total_amount,subject){
        return global.alipaySdk.exec("alipay.trade.precreate", {
            notify_url:config.notify_url,
            bizContent: {
                out_trade_no: out_trade_no,
                total_amount: total_amount,
                subject: subject,
            },
        });
    }

    /**
     * 原子单向推进订单支付状态，避免乱序/重放回调把已付款状态倒退回未付款，
     * 同时保证并发场景下仅首次进入付款成功态的调用方获得 firstPaidSuccess=true。
     */
    async transitionPayStatus(orderId, targetStatus, extraData = {}) {
        const now = Date.now()
        const updateData = {
            pay_status: targetStatus,
            modified_time: now,
            ...Object.fromEntries(Object.entries(extraData).filter(([, value]) => value !== undefined)),
        }

        // 付款成功态（TRADE_SUCCESS / TRADE_FINISHED）：仅允许从非成功态原子跃迁一次
        if (isSysPaySuccess(targetStatus)) {
            const firstPaidRes = await prisma.ng_order.updateMany({
                where: {
                    id: orderId,
                    pay_status: { in: [payStatus.unPayment, payStatus.paymentClose] },
                },
                data: updateData,
            })
            if (firstPaidRes.count === 1) {
                const order = await this.detailOrder({ id: orderId })
                return { updated: true, firstPaidSuccess: true, order }
            }
            // 允许从 TRADE_SUCCESS(1) 单向同步到 TRADE_FINISHED(4)，不再触发成功邮件
            if (targetStatus === payStatus.paymentFinished) {
                const finishRes = await prisma.ng_order.updateMany({
                    where: {
                        id: orderId,
                        pay_status: payStatus.paymentSuccess,
                    },
                    data: updateData,
                })
                const order = await this.detailOrder({ id: orderId })
                return { updated: finishRes.count === 1, firstPaidSuccess: false, order }
            }
            const order = await this.detailOrder({ id: orderId })
            return { updated: false, firstPaidSuccess: false, order }
        }

        // 关闭态（TRADE_CLOSED）：仅允许从未付款态跃迁，禁止覆盖已付款或已退款订单
        if (targetStatus === payStatus.paymentClose) {
            const closeRes = await prisma.ng_order.updateMany({
                where: {
                    id: orderId,
                    pay_status: payStatus.unPayment,
                },
                data: updateData,
            })
            const order = await this.detailOrder({ id: orderId })
            return { updated: closeRes.count === 1, firstPaidSuccess: false, order }
        }

        // 未付款态（WAIT_BUYER_PAY 等）：禁止覆盖任何已有状态，直接幂等返回当前订单
        const order = await this.detailOrder({ id: orderId })
        return { updated: false, firstPaidSuccess: false, order }
    }

    async checkOrder(orderId, creator){
        const orderModel = await this.detailOrder({id:orderId}, creator)
        if(orderModel){
            if(orderModel.pay_status===payStatus.unPayment){
                console.log(`go to alipay to check the status of your order`)
                const alipayOrderRes = await this.queryAliPayOrder(orderModel.trade_no)
                const _aliPayStatusSys = aliPayPaymentToSys(alipayOrderRes.tradeStatus)
                console.log(`alipay return order status is ${JSON.stringify(alipayOrderRes)}`)
                if(orderModel.pay_status!==_aliPayStatusSys){
                    const payedTime = alipayOrderRes.sendPayDate?new Date(alipayOrderRes.sendPayDate).valueOf():undefined
                    const transitionRes = await this.transitionPayStatus(orderModel.id, _aliPayStatusSys, {
                        payed_time: payedTime,
                    })
                    if(transitionRes.firstPaidSuccess){
                        let user = await this.oauthUsersService.detail(orderModel.creator)
                        let product = await this.productService.detailProduct({id:orderModel.product_id})
                        if(user&&product&&isEmail(user.username)){
                            // 仅首次原子进入付款成功态时发送付款成功邮件
                            console.log(`Send an email about the user[${user.username}]'s order, order's payment status is [${alipayOrderRes.tradeStatus}]`)
                            const emailContent = getPaySuccessEmail({
                                out_trade_no:alipayOrderRes.outTradeNo,
                                total_amount:alipayOrderRes.totalAmount,
                                gmt_create:alipayOrderRes.sendPayDate,
                                trade_status:alipayOrderRes.tradeStatus,
                                subject:getSubjectName(product.name,orderModel.pay_num)
                            })
                            try {
                                await this.emailService.sendEmail(user.username,emailContent.subject,emailContent.html)
                            } catch (err) {
                                console.error(`Send payment success email failed for order[${orderModel.id}]:`, err)
                            }
                        }
                    }
                    return transitionRes.order?transitionRes.order.pay_status:_aliPayStatusSys
                }else{
                    return orderModel.pay_status
                }
            }else{
                return orderModel.pay_status
            }
        }else{
            return payStatus.unPayment
        }
    }

    async closeOrder(orderId, creator){
        const order = await this.detailOrder({id:orderId}, creator)
        if(!order) return false
        if(order.pay_status===payStatus.unPayment){// 真的没有付款
            const transitionRes = await this.transitionPayStatus(order.id, payStatus.paymentClose)
            if(!transitionRes.updated){
                return transitionRes.order?.pay_status===payStatus.paymentClose
            }
            // 关闭订单
            await this.closeAliPayOrder(order.trade_no)
            return true
        }else {
            return order.pay_status===payStatus.paymentClose
        }
    }

    async queryExpireTaskOrder(){
        const expiresAfterOneDay=Prisma.sql`SELECT a.id,a.creator,a.expired_time,c.username FROM ng_order a JOIN (
SELECT creator, MAX(expired_time) AS max_expired_time FROM ng_order
WHERE status = 1 AND is_delete = 0 AND pay_status = 1 AND is_will_expire_notify = ${isNotify.no}  AND expired_time BETWEEN UNIX_TIMESTAMP()*1000 AND (UNIX_TIMESTAMP()+86400)*1000
GROUP BY creator
) b ON a.creator = b.creator AND a.expired_time = b.max_expired_time
left join oauth_users c on a.creator = c.id`

        const itHasExpired = Prisma.sql`select a.id,a.creator,a.expired_time,c.username from ng_order a JOIN (
select a.creator,max(a.expired_time) max_expired_time from ng_order a
where a.status=1 and a.is_delete=0  and a.pay_status=1 and is_expired_notify = ${isNotify.no} and a.expired_time<=UNIX_TIMESTAMP()*1000
group by a.creator
) b ON a.creator = b.creator AND a.expired_time = b.max_expired_time
left join oauth_users c on a.creator = c.id`
        return prisma.$transaction([
            prisma.$queryRaw(expiresAfterOneDay),
            prisma.$queryRaw(itHasExpired)
        ])
    }

    async refund(out_trade_no,refund_amount,refund_reason,out_request_no=out_trade_no){
        const alipayRefundRes =  await global.alipaySdk.exec("alipay.trade.refund",{
            bizContent:{
                out_trade_no: out_trade_no,
                refund_amount: refund_amount,
                refund_reason: refund_reason,
                out_request_no: out_request_no,
            }
        })
        if(alipayRefundRes.code==='10000'){
            let orderModel = await this.detailOrderByOrderId({trade_no:out_trade_no})
            orderModel.pay_status = payStatus.paymentRefund
            orderModel.refund_time = new Date().valueOf()
            orderModel.refund_amount = refund_amount
            orderModel.refund_reason = refund_reason
            orderModel.out_request_no = out_request_no
            await this.editOrder(orderModel)
            let user = await this.oauthUsersService.detail(orderModel.creator)
            let product = await this.productService.detailProduct({id:orderModel.product_id})
            if(isEmail(user.username)&&product&&orderModel){

                // 发送退款成功邮件
                console.log(`Send a refund success email to user [${user.username}]`)
                const emailContent = getPayRefundEmail({
                    out_trade_no:out_trade_no,
                    subject:getSubjectName(product.name,orderModel.pay_num),
                    total_amount:orderModel.pay_total_amount,
                    refund_amount:refund_amount,
                    refund_reason:refund_reason,
                    refund_time:new Date().valueOf()
                })
                await this.emailService.sendEmail(user.username,emailContent.subject,emailContent.html)
                // 向前端发送付款状态
                global.webSocket.sendToClient({
                    type:'order',
                    userId:orderModel.creator,
                    isRefundSuccess:true,
                    orderId:orderModel.id
                })
            }
            return true
        }else{
            return false
        }

    }

    queryAliPayOrder(out_trade_no){
    return global.alipaySdk.exec("alipay.trade.query", {
      bizContent: {
        out_trade_no: out_trade_no,
      }
    })
  }

    closeAliPayOrder(out_trade_no){
      return global.alipaySdk.exec("alipay.trade.close", {
        bizContent: {
          out_trade_no: out_trade_no,
        }
      })
    }

    computePayPrice(orderModel,productModel,couponModel){
      if(orderModel?.pay_total_amount){
        return orderModel.pay_total_amount
      }else if(couponModel?.discount){
        return parseFloat(productModel.price)*orderModel.pay_num*couponModel.discount
      }else{
        return parseFloat(productModel.price)*orderModel.pay_num
      }
    }
}
