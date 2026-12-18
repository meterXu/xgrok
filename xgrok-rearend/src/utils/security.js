import crypto from "crypto"

const HASH_PREFIX = "$s1$"
const SALT_LENGTH = 16
const KEY_LENGTH = 32
const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1
const REDACTED = "[REDACTED]"
const MAX_DEPTH = 6
const SECRET_KEYS = new Set([
    "authorization",
    "x-access-token",
    "cookie",
    "set-cookie",
    "password",
    "client_secret",
    "accesstoken",
    "access_token",
    "refreshtoken",
    "refresh_token",
    "token",
    "code",
    "signature"
])
const SECRET_QUERY_REG = /([?&](?:token|access_token|refresh_token)=)[^&#\s]*/gi
const TIMESTAMP_REG = /^\d{10,15}$/

export function isNonEmptyString(value) {
    return typeof value === "string" && value.trim().length > 0
}

export function isTimestamp(value) {
    if(typeof value === "number") return Number.isInteger(value) && value > 0
    if(typeof value !== "string") return false
    return TIMESTAMP_REG.test(value)
}

export function safeEqual(a, b) {
    if(!isNonEmptyString(a) || !isNonEmptyString(b)) return false
    let _a = Buffer.from(a)
    let _b = Buffer.from(b)
    if(_a.length !== _b.length) return false
    return crypto.timingSafeEqual(_a, _b)
}

export function parseBearerToken(authorization) {
    if(!isNonEmptyString(authorization)) return ""
    let _parts = authorization.trim().split(/\s+/)
    if(_parts.length !== 2 || _parts[0].toLowerCase() !== "bearer") return ""
    return _parts[1]
}

export function randomToken() {
    return crypto.randomBytes(24).toString("hex")
}

export function randomNumericCode() {
    return crypto.randomInt(100000, 1000000).toString()
}

function _scrypt(password, salt) {
    return new Promise((resolve, reject) => {
        crypto.scrypt(password, salt, KEY_LENGTH, {N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P}, (err, key) => {
            err ? reject(err) : resolve(key)
        })
    })
}

export async function hashPassword(password) {
    if(!isNonEmptyString(password)) throw new Error("password is empty")
    let _salt = crypto.randomBytes(SALT_LENGTH)
    let _key = await _scrypt(password, _salt)
    return `${HASH_PREFIX}${_salt.toString("base64url")}$${_key.toString("base64url")}`
}

/**
 * 兼容库中旧的 32 位 md5，命中后由调用方懒迁移为加盐慢哈希
 * @returns {{match:boolean, needsRehash:boolean}}
 */
export async function verifyPassword(password, storedPassword) {
    if(!isNonEmptyString(password) || !isNonEmptyString(storedPassword)) {
        return {match: false, needsRehash: false}
    }
    if(!storedPassword.startsWith(HASH_PREFIX)) {
        // 旧库中的值本身就是前端提交的 md5(明文)，与入参同一层级直接比对
        return {match: safeEqual(password, storedPassword), needsRehash: true}
    }
    let _parts = storedPassword.split("$")
    if(_parts.length !== 4 || !isNonEmptyString(_parts[2]) || !isNonEmptyString(_parts[3])) {
        return {match: false, needsRehash: false}
    }
    let _salt = Buffer.from(_parts[2], "base64url")
    let _key = await _scrypt(password, _salt)
    return {match: safeEqual(_key.toString("base64url"), _parts[3]), needsRehash: false}
}

function _isSecretKey(key, value) {
    if(typeof key !== "string") return false
    // 响应体的 code 是 HTTP 状态码（数字），验证码 code 才是需要脱敏的字符串
    if(key.toLowerCase() === "code" && typeof value === "number") return false
    return SECRET_KEYS.has(key.toLowerCase())
}

function _sanitizeUrl(value) {
    return value.replace(SECRET_QUERY_REG, `$1${REDACTED}`)
}

/**
 * 递归脱敏，日志里不允许出现凭据原文
 */
export function sanitizeForLog(value, depth = 0) {
    if(typeof value === "string") return _sanitizeUrl(value)
    if(value === null || typeof value !== "object") return value
    if(depth > MAX_DEPTH) return "[DEPTH]"
    if(value instanceof Date || value instanceof Buffer || typeof value === "bigint") return value
    if(Array.isArray(value)) return value.map(item => sanitizeForLog(item, depth + 1))
    let res = {}
    for(let [key, item] of Object.entries(value)) {
        res[key] = _isSecretKey(key, item) ? REDACTED : sanitizeForLog(item, depth + 1)
    }
    return res
}
