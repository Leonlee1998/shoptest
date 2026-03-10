const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    try {
        const res = await prisma.user.findMany({
            take: 1,
            include: {
                tier: true,
                orders: {
                    take: 1,
                    orderBy: { createdAt: "desc" },
                    select: { createdAt: true }
                }
            },
        });
        console.log("Success user:", res);
    } catch (e) {
        console.error("User Error:", e);
    }

    try {
        const res2 = await prisma.memberTier.findMany({
            include: {
                _count: {
                    select: { users: true },
                },
            },
        });
        console.log("Success tier:", res2);
    } catch (e) {
        console.error("Tier Error:", e);
    }
}

main().finally(() => prisma.$disconnect());
