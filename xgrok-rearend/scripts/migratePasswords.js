/**
 * 一次性离线密码迁移脚本（P1-1）
 * 将 oauth_users 中仍为旧 MD5 格式的 password 升级为 $s1$ 加盐 scrypt 慢哈希（70 字符 <= VARCHAR(100)）
 *
 * 用法（先备份 oauth_users 表，且在双栈校验代码上线稳定后再执行）：
 *   NODE_ENV=production node scripts/migratePasswords.js --dry-run
 *   NODE_ENV=production node scripts/migratePasswords.js --execute
 */
const crypto = require("crypto")
const path = require("path")
const dotenv = require("dotenv")
const {PrismaClient} = require("@prisma/client")

const HASH_PREFIX = "$s1$"
const SALT_LENGTH = 16
const KEY_LENGTH = 32
const SCRYPT_N = 16384
const SCRYPT_R = 8
const SCRYPT_P = 1

const RAW_ENV = (process.env.NODE_ENV || "").trim()
const RESOLVED_ENV = RAW_ENV || "production"
dotenv.config({
    path: path.resolve(__dirname, `../.env.${RESOLVED_ENV}`)
})

const isExecute = process.argv.includes("--execute")
const prisma = new PrismaClient()

function hashPassword(password) {
    return new Promise((resolve, reject) => {
        let _salt = crypto.randomBytes(SALT_LENGTH)
        crypto.scrypt(password, _salt, KEY_LENGTH, {N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P}, (err, key) => {
            if(err) return reject(err)
            resolve(`${HASH_PREFIX}${_salt.toString("base64url")}$${key.toString("base64url")}`)
        })
    })
}

async function main() {
    console.log(`[migratePasswords] env=${RESOLVED_ENV}, mode=${isExecute ? "EXECUTE" : "DRY-RUN"}`)
    let users = await prisma.OAuthUsers.findMany({
        select: {id: true, password: true}
    })
    let pending = users.filter(c => typeof c.password === "string" && c.password.trim().length > 0 && !c.password.startsWith(HASH_PREFIX))
    let skipped = users.length - pending.length
    console.log(`[migratePasswords] total=${users.length}, pending=${pending.length}, skipped=${skipped}`)
    if(!isExecute) {
        console.log("[migratePasswords] dry-run 完成，未写入数据库；确认备份后加 --execute 执行迁移。")
        return
    }
    let migrated = 0
    for(let user of pending) {
        let _hash = await hashPassword(user.password)
        await prisma.OAuthUsers.update({
            where: {id: user.id},
            data: {
                password: _hash,
                modified_time: Date.now()
            }
        })
        migrated++
    }
    console.log(`[migratePasswords] 迁移完成：migrated=${migrated}, skipped=${skipped}`)
}

main()
    .catch(err => {
        console.error("[migratePasswords] 执行失败：", err.message)
        process.exitCode = 1
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
