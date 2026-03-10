import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    const type = request.nextUrl.searchParams.get("type") ?? "overview";
    const period = Number(request.nextUrl.searchParams.get("period") ?? "7");

    try {
        if (type === "overview") {
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

            const [thisMonthOrders, lastMonthOrders, ordersByStatus, productCount, userCount] =
                await Promise.all([
                    prisma.order.aggregate({
                        where: { createdAt: { gte: startOfMonth } },
                        _sum: { totalCents: true },
                        _count: true,
                    }),
                    prisma.order.aggregate({
                        where: { createdAt: { gte: startOfLastMonth, lte: endOfLastMonth } },
                        _sum: { totalCents: true },
                        _count: true,
                    }),
                    prisma.order.groupBy({ by: ["status"], _count: { id: true } }),
                    prisma.product.count({ where: { isActive: true } }),
                    prisma.user.count({ where: { role: "CUSTOMER" } }),
                ]);

            const thisMonth = thisMonthOrders._sum.totalCents ?? 0;
            const lastMonth = lastMonthOrders._sum.totalCents ?? 0;
            const changePercent = lastMonth > 0
                ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100)
                : 0;
            const ordersByStatusMap: Record<string, number> = {};
            for (const row of ordersByStatus) {
                ordersByStatusMap[row.status] = row._count.id;
            }

            return NextResponse.json({
                overview: {
                    revenue: {
                        thisMonthCents: thisMonth,
                        totalCents: thisMonth,
                        changePercent,
                    },
                    orders: {
                        thisMonth: thisMonthOrders._count,
                        changePercent,
                        byStatus: ordersByStatusMap,
                    },
                    products: productCount,
                    customers: userCount,
                },
            });
        }

        if (type === "revenue") {
            const days = Math.min(Math.max(period, 1), 90);
            const since = new Date();
            since.setDate(since.getDate() - days);

            const orders = await prisma.order.findMany({
                where: {
                    createdAt: { gte: since },
                    paymentStatus: { in: ["PAID", "PARTIALLY_REFUNDED"] },
                },
                select: { createdAt: true, totalCents: true },
                orderBy: { createdAt: "asc" },
            });

            // Aggregate by day
            const dayMap = new Map<string, number>();
            for (const o of orders) {
                const day = o.createdAt.toISOString().slice(0, 10);
                dayMap.set(day, (dayMap.get(day) ?? 0) + o.totalCents);
            }

            const chart = Array.from(dayMap.entries()).map(([day, revenueCents]) => ({
                day,
                revenueCents,
            }));

            return NextResponse.json({ chart });
        }

        return NextResponse.json({ error: "Unknown analytics type" }, { status: 400 });
    } catch (err) {
        console.error("[admin/analytics]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
