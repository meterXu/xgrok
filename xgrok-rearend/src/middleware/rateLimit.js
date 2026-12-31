// 进程内滑动窗口限流：预留 Store 接口，未来扩容多实例时可无痛替换为 Redis 实现
const MAX_KEYS = 100000

class MemoryStore {
    constructor() {
        this.hits = new Map()
        this.timer = setInterval(() => this.clearExpired(), 60 * 1000)
        this.timer.unref()
    }

    clearExpired() {
        let _now = Date.now()
        for(let [key, records] of this.hits) {
            let _alive = records.filter(c => c > _now)
            _alive.length ? this.hits.set(key, _alive) : this.hits.delete(key)
        }
    }

    count(key) {
        let _now = Date.now()
        let _records = this.hits.get(key)
        if(!_records) return 0
        let _alive = _records.filter(c => c > _now)
        _alive.length ? this.hits.set(key, _alive) : this.hits.delete(key)
        return _alive.length
    }

    add(key, windowMs) {
        if(!this.hits.has(key) && this.hits.size >= MAX_KEYS) {
            this.clearExpired()
            if(this.hits.size >= MAX_KEYS) {
                let _oldest = this.hits.keys().next().value
                if(_oldest !== undefined) this.hits.delete(_oldest)
            }
        }
        let _records = this.hits.get(key) || []
        _records.push(Date.now() + windowMs)
        this.hits.set(key, _records)
        return _records.length
    }

    reset(key) {
        this.hits.delete(key)
    }
}

export const store = new MemoryStore()

export class BizError extends Error {
    constructor(message, code = 400) {
        super(message)
        this.name = "BizError"
        this.code = code
    }
}

export function clientIp(ctx) {
    return ctx.ip || ctx.socket?.remoteAddress || "unknown"
}

/**
 * 计一次访问，超出阈值返回 false
 */
export function take(key, limit, windowMs) {
    if(store.count(key) >= limit) return false
    store.add(key, windowMs)
    return true
}

export function count(key) {
    return store.count(key)
}

export function reset(key) {
    store.reset(key)
}
