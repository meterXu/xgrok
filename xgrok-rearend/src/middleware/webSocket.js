import OAuthTokensService from "../service/oauthTokensService";
import {getQueryVariable} from "../utils";
import md5 from 'js-md5'
import {notifyType} from "../utils/enum";
import {isNonEmptyString} from "../utils/security.js";

const WebSocket = require('ws')

const WS_PROTOCOL = 'isaacxu'

export default class WS {
    constructor() {
        this.ws = null
        this.clients = new Map()
        if (!this.OAuthTokensService) {
            this.OAuthTokensService = new OAuthTokensService()
        }
    }

    init(server) {
        // 创建实例
        this.ws = new WebSocket.Server({server, path: '/websockets'});
        this.ws.on('connection', async (_ws, request) => {
            try {
                if (!(request.url.includes('/websockets'))) {
                    return _ws.close();
                }
                if (!request.headers['sec-websocket-protocol']) {
                    return _ws.close()
                }
                // 浏览器用 ", " 分隔子协议，部分客户端用 ","，统一按逗号切分再 trim
                const protocols = request.headers['sec-websocket-protocol'].split(',').map(c => c.trim())
                let rawToken = getQueryVariable(request.url, 'token')
                let clientId = getQueryVariable(request.url, 'clientId')//客户端设备id
                if (!isNonEmptyString(rawToken) || protocols[0] !== WS_PROTOCOL) {
                    return _ws.close(4001, 'Unauthorized');
                }
                // 复用带空值守卫且连表校验用户/客户端启用状态的查询
                let tokenInfo = await this.OAuthTokensService.queryOAuthToken({access_token: rawToken})
                if (!tokenInfo) {
                    return _ws.close(4001, 'Unauthorized');
                }
                if (Number(tokenInfo.accessTokenExpiresAt) <= Date.now()) {
                    return _ws.close(4001, 'Token expired');
                }
                const uuid = md5(tokenInfo.user.id + clientId + protocols[1]) // 同一个账号多个设备不同使用方式视为不同的连接
                if (this.clients.has(uuid)) {
                    const existingClient = await this.clients.get(uuid)
                    existingClient.close();
                }
                _ws.uuid = uuid
                // 同一个账号在不同设备上相同方式登录，user_id和client_id是一样的
                _ws.userId = tokenInfo.user.id
                _ws.client_id = tokenInfo.client.id // auth验证中的client_id
                this.clients.set(_ws.uuid, _ws);
                _ws.on('close', () => {
                    this.clients.delete(uuid)// 移除关闭的连接
                    console.log(`Connection closed for user[${tokenInfo.user.id}],device[${clientId}]`);
                })
                _ws.send(JSON.stringify({
                    'type': 'connection',
                    "message": `连接成功，当前在线${this.clients.size}个连接`,
                    "retCode": 200
                }))
            } catch (error) {
                console.log('websocket connection error', error)
                return _ws.close();
            }
        });
    }

    /**
     * 改密/禁号/删号后主动断开该用户全部长连接
     */
    closeUserClient(userId) {
        if (!isNonEmptyString(userId)) return
        this.clients.forEach((client) => {
            if (client.userId === userId) {
                client.close();
                this.clients.delete(client.uuid)
            }
        })
    }

    sendToClient(data, type = notifyType.user) {
        switch (type) {
            case notifyType.user: {
                this.clients.forEach((client) => {
                    if (client.readyState === WebSocket.OPEN && client.userId === data.userId) {
                        client.send(JSON.stringify(data))
                    }
                })
            }
                break;
            case notifyType.userApp: {
                this.clients.forEach((client) => {
                    if (client.readyState === WebSocket.OPEN && client.userId === data.userId && client.client_id === data.client_id) {
                        client.send(JSON.stringify(data))
                    }
                })
            }
                break;
            case notifyType.device: {
                const client = this.clients.get(data.uuid)
                if (client && client.readyState === WebSocket.OPEN) {
                    client.send(JSON.stringify(data))
                }
            }
                break;
            case notifyType.all: {
                this.clients.forEach((client) => {
                    if (client && client.readyState === WebSocket.OPEN) {
                        client.send(JSON.stringify(data))
                    }
                })
            }
        }
    }

    checkWsIsOnline(data, type = notifyType.user) {
        let res = false
        switch (type) {
            case notifyType.user: {
                this.clients.forEach((client) => {
                    if (client.readyState === WebSocket.OPEN && client.userId === data.userId) {
                        res = true
                    }
                })
            }
                break
            case notifyType.userApp: {
                this.clients.forEach((client) => {
                    if (client.readyState === WebSocket.OPEN && client.userId === data.userId && client.client_id === data.client_id) {
                        res = true
                    }
                })
            }
                break
            case notifyType.device: {
                const client = this.clients.get(data.uuid)
                if (client && client.readyState === WebSocket.OPEN) {
                    res = true
                }
            }
                break
            case notifyType.all: {
                this.clients.forEach((client) => {
                    if (client.readyState === WebSocket.OPEN) {
                        res = true
                    }
                })
            }
                break
        }
        return res
    }
}
