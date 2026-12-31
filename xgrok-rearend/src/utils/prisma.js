import {PrismaClient} from "@prisma/client"

// 全局单一 PrismaClient 实例，避免每个 Service 各自创建连接池
const prisma = new PrismaClient()

export default prisma
