// prismaClient
import { PrismaClient } from '@prisma/client';
const globalForPrisma = globalThis;
// Prevent multiple instances of Prisma Client in development
export const prisma = globalForPrisma.prisma ??
    new PrismaClient({
        log: ['query', 'info', 'warn', 'error'],
    });
if (process.env.NODE_ENV !== 'production')
    globalForPrisma.prisma = prisma;
//# sourceMappingURL=db.js.map