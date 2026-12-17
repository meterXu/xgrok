import moment from "moment";
import {isDelete, payStatus, serviceType, status} from "./enum.js";
import {AlipaySdk} from "alipay-sdk";
import {Prisma} from "@prisma/client";
import config from "../config.js";
import fs from "fs";
import path from "path";
import net from "net";
import http from "http";

const os = require('os');
const crypto = require('crypto');

export function randomNumber() {
    if (arguments.length === 1) {
        let [length] = arguments
        let nums = [...Array(length).keys()].map((i) => (i > 0 ? crypto.randomInt(0, 10) : crypto.randomInt(1, 10)))
        return parseInt(nums.join(''))
    } else if (arguments.length >= 2) {
        let [min, max] = arguments
        return crypto.randomInt(min, max + 1)
    } else {
        return Number.NaN
    }
}

export function randomString(length = 1, chats = '0123456789qwertyuioplkjhgfdsazxcvbnm') {
    let str = ''
    for (let i = 0; i < length; i++) {
        let num = crypto.randomInt(0, chats.length)
        str += chats[num]
    }
    return str
}

export function randomUUID(isFull = false) {
    // 使用加密安全随机源替代 Math.random()，防止 token/id 可预测
    if (isFull) {
        // token 值：256 bit 熵（hex 64 字符）
        return crypto.randomBytes(32).toString('hex')
    }
    // id：128 bit 熵（hex 32 字符，匹配数据库 varchar(32)）
    return crypto.randomBytes(16).toString('hex')
}

export function isNullOrUndefined(value) {
    return value === undefined || value === null
}

export function isEmpty(value) {
    return isNullOrUndefined(value)||value === ''
}

export function aliPayPaymentToSys(trade_status) {
    switch (trade_status) {
        case 'WAIT_BUYER_PAY': {
            return payStatus.unPayment
        }
        case 'TRADE_CLOSED': {
            return payStatus.paymentClose
        }
        case 'TRADE_SUCCESS': {
            return payStatus.paymentSuccess
        }
        case 'TRADE_FINISHED': {
            return payStatus.paymentFinished
        }
        default: {
            return payStatus.unPayment
        }
    }
}

export function sysPayToText(_payStatus) {
    switch (_payStatus) {
        case payStatus.unPayment: {
            return '未付款'
        }
        case payStatus.paymentClose: {
            return '付款关闭'
        }
        case payStatus.paymentSuccess: {
            return '付款成功'
        }
        case payStatus.paymentFinished: {
            return '付款完成'
        }
        default: {
            return '未付款'
        }
    }
}

export function isSysPaySuccess(pay_status) {
    return pay_status === payStatus.paymentSuccess || pay_status === payStatus.paymentFinished
}

export function getAlipaySdk() {
    return new AlipaySdk({
        // 设置应用 ID
        appId: config.alipay_appId,
        // 设置应用私钥
        privateKey: fs.readFileSync(path.join(__dirname, `../keys/${process.env.NODE_ENV}/alipayApp/private-key.pem`), 'ascii'),
        // 设置支付宝公钥
        alipayPublicKey: fs.readFileSync(path.join(__dirname, `../keys/${process.env.NODE_ENV}/alipayPublicKey/alipayPublicKey_RSA2.crt`), 'ascii'),
        // 设置网关
        gateway: config.alipay_gateway,
    });
}

export function isEmail(email) {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email)
}

/**
 * 检查服务器端口监听情况
 * @param domain 域名
 * @param port 地址
 * @param type 类型
 * @returns Promise true被占用，false未占用
 */
export function checkServerOnline(domain, port, type) {
    return new Promise((resolve, reject) => {
        if (type === serviceType.tcp) {
            const socket = new net.Socket();
            socket.setTimeout(3000); // 设置超时时间，根据需要调整
            socket.once('connect', () => {
                console.log(`端口 ${port} 在 ${domain} 连接成功。`);
                // 设置一个延迟来检查连接状态
                setTimeout(() => {
                    socket.write('PING', (err) => {
                        if (err) {
                            console.log(`端口 ${port} 在 ${domain} 上被连接，但被远程关闭。`);
                            resolve(false); // 远程关闭，视为未被占用
                        } else {
                            console.log(`端口 ${port} 在 ${domain} 上正常开启。`);
                            resolve(true); // 正常连接且可响应
                        }
                        socket.destroy();
                    });
                }, 1000);
            });
            socket.once('timeout', () => {
                console.log(`连接到 ${domain}:${port} 超时。`);
                resolve(false)
                socket.destroy();
            });
            socket.once('error', (err) => {
                if (err.code === 'ECONNREFUSED') {
                    resolve(false)
                } else {
                    resolve(true)
                    console.log(`在检查端口时发生错误: ${err.message}`);
                }
            });
            socket.connect(port, domain);
        } else {
            resolve(false);//todo 视为未被占用
        }
    })
}

export function checkUrl(name, domain, port, timeout = 3000) {
    const url = `http://${name}.${domain}:${port}/`
    return new Promise((resolve) => {
        http.get(url, (res) => {
            if (res.statusCode === 200) {
                resolve(true); // 可访问
            } else {
                resolve(false); // 不可访问
            }
        }).on('error', () => {
            resolve(false); // 请求错误
        });
        setTimeout(() => {
            resolve(false)
        }, timeout);
    });
}

export function getPaySuccessEmail(alipayNotifyModel) {
    return {
        subject: "感谢捐赠 xgrok - 捐赠信息",
        html: `
<p>亲爱的用户，你好</p>
<p>你的捐赠方式：支付宝</p>
<br/>
<p>捐赠编号： ${alipayNotifyModel.out_trade_no}</p>
<p>捐赠金额： ￥${alipayNotifyModel.total_amount}CNY</p>
<p>捐赠时间： ${new moment(alipayNotifyModel.gmt_create).format('yyyy-MM-DD')}</p>
<p>捐赠状态： ${sysPayToText(aliPayPaymentToSys(alipayNotifyModel.trade_status))}</p>
<br/>
<p>捐赠内容</p>
<p>${alipayNotifyModel.subject}，￥${alipayNotifyModel.total_amount}CNY</p>
<p>------------------------------------------------------</p>
<p>小计: ￥${alipayNotifyModel.total_amount}CNY</p>
<p>总计: ￥${alipayNotifyModel.total_amount}CNY</p>
<p>------------------------------------------------------</p>`
    }
}

export function getPayRefundEmail(refundModel) {
    return {
        subject: "欢迎再次捐赠 xgrok - 捐赠退回",
        html: `
<p>亲爱的用户，你好</p>
<p>已成功为你进行了捐赠退回</p>
<br/>
<p>------------------------------------------------------</p>
<p>捐赠编号： ${refundModel.out_trade_no}</p>
<p>捐赠名称： ${refundModel.subject}</p>
<p>实际捐赠金额： ￥${refundModel.total_amount}CNY</p>
<br/>
<p>退回金额： ￥${refundModel.refund_amount}CNY</p>
<p>退回时间： ${new moment(refundModel.refund_time).format('yyyy-MM-DD')}</p>
<p>退回原因： ￥${refundModel.refund_reason}</p>
<p>------------------------------------------------------</p>`
    }
}

export function getSubjectName(name, pay_num) {
    return pay_num > 1 ? `xgrok-${name}×${pay_num}` :
        `xgrok-${name}`
}

export function initLog() {
    let _log = console.log
    let _error = console.error
    let _warn = console.warn
    console.log = function () {
        _log(`${new Date()} ${[...arguments].join(' ')}\r`)
    }
    console.warn=function (){
        _warn(`${new Date()} ${[...arguments].join(' ')}\r`)
    }
    console.error=function (){
        _error(`${new Date()} ${[...arguments].join(' ')}\r`)
    }
}

/**
 * model转sql的where，支持全匹配和模糊查询
 * @param model
 * @param prefix
 */
export function modelToWhere(model, prefix="") {
    const modelPros = Object.entries(model);
    const where = modelPros.filter(c=> !isEmpty(c[1])).map(([key, value]) => {
        const col = Prisma.raw(`${prefix}${key}`)
        if (typeof value === 'string') {
            return Prisma.sql`${col} = ${value}`
        } else if (typeof value === 'number') {
            return Prisma.sql`${col} = ${value}`
        } else if (typeof value === 'boolean') {
            return Prisma.sql`${col} = ${value?1:0}`
        } else if (typeof value === 'object' && value.contains) {
            return Prisma.sql`${col} like ${`%${value.contains}%`}`
        } else {
            return null
        }
    }).filter(c=>c)
    return where.length ? Prisma.join(where, " AND ") : null
}

export function getQueryVariable(url,name) {
    const urlSection = url.split('?');
    const query = urlSection.length >= 2 ? urlSection[1] : null;
    if (query) {
        let vars = query.split('&');
        for (let i = 0; i < vars.length; i++) {
            let pair = vars[i].split('=');
            if (pair[0] === name) {
                return decodeURIComponent(pair[1]);
            }
        }
    }
    return null;
}

export function sleep(time = 100) {
    return new Promise(resolve => {
        setTimeout(() => {
            resolve(time);
        }, time);
    });
}

export function speedValueFmt(countByte) {
    const countbyte = countByte*8;
    if(countbyte>1024*1024*1024){
        return (countbyte/(1024*1024*1024)).toFixed(2)+'Mbps'
    }else if(countbyte>1024*1024){
        return (countbyte/(1024*1024)).toFixed(2)+'Mbps'
    }else if (countbyte>1024){
        return (countbyte/1024).toFixed(2)+'Kbps'
    }else{
        return countbyte+'bps'
    }
}

export function storageValueFmt(countByte) {
    if(countByte>1024*1024*1024){
        return (countByte/(1024*1024*1024)).toFixed(2)+'GB'
    }else if(countByte>1024*1024){
        return (countByte/(1024*1024)).toFixed(2)+'MB'
    }else if (countByte>1024){
        return (countByte/1024).toFixed(2)+'KB'
    }else{
        return countByte+'B'
    }
}
