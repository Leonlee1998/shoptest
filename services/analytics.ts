import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ── Overview metrics ──────────────────────────────────────────────────────────

export async function getOverviewMetrics() {
  const now = new Date();
  const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const [
    totalOrders,
    thisMonthOrders,
    lastMonthOrders,
    ordersByStatus,
    totalRevenue,
    thisMonthRevenue,
    lastMonthRevenue,
    totalCustomers,
    thisMonthCustomers,
    topProducts
  ] = await Promise.all([
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: thisMonthStart } } }),
    prisma.order.count({
      where: { createdAt: { gte: lastMonthStart, lte: lastMonthEnd } }
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { status: true }
    }),
    prisma.order.aggregate({
      _sum: { totalCents: true },
      where: { paymentStatus: "PAID" }
    }),
    prisma.order.aggregate({
      _sum: { totalCents: true },
      where: { paymentStatus: "PAID", createdAt: { gte: thisMonthStart } }
    }),
    prisma.order.aggregate({
      _sum: { totalCents: true },
      where: {
        paymentStatus: "PAID",
        createdAt: { gte: lastMonthStart, lte: lastMonthEnd }
      }
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: thisMonthStart } } }),
    prisma.orderItem.groupBy({
      by: ["productId", "productName"],
      _sum: { quantity: true, unitCents: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5
    })
  ]);

  const totalRevenueCents = totalRevenue._sum.totalCents ?? 0;
  const thisMonthRevenueCents = thisMonthRevenue._sum.totalCents ?? 0;
  const lastMonthRevenueCents = lastMonthRevenue._sum.totalCents ?? 0;

  const revenueChange =
    lastMonthRevenueCents > 0
      ? Math.round(
          ((thisMonthRevenueCents - lastMonthRevenueCents) / lastMonthRevenueCents) * 100
        )
      : null;

  const ordersChange =
    lastMonthOrders > 0
      ? Math.round(((thisMonthOrders - lastMonthOrders) / lastMonthOrders) * 100)
      : null;

  return {
    orders: {
      total: totalOrders,
      thisMonth: thisMonthOrders,
      lastMonth: lastMonthOrders,
      changePercent: ordersChange,
      byStatus: Object.fromEntries(ordersByStatus.map((r) => [r.status, r._count.status]))
    },
    revenue: {
      totalCents: totalRevenueCents,
      thisMonthCents: thisMonthRevenueCents,
      lastMonthCents: lastMonthRevenueCents,
      changePercent: revenueChange
    },
    customers: {
      total: totalCustomers,
      thisMonth: thisMonthCustomers
    },
    averageOrderValueCents:
      totalOrders > 0 ? Math.round(totalRevenueCents / totalOrders) : 0,
    topProducts: topProducts.map((p) => ({
      productId: p.productId,
      productName: p.productName,
      totalQuantity: p._sum.quantity ?? 0
    }))
  };
}

// ── Revenue chart (daily) ─────────────────────────────────────────────────────

interface RevenueDay {
  day: Date;
  revenue: bigint;
  orders: bigint;
}

export async function getRevenueChart(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const rows = await prisma.$queryRaw<RevenueDay[]>`
    SELECT
      DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC') AS day,
      COALESCE(SUM("totalCents"), 0)                    AS revenue,
      COUNT(*)                                           AS orders
    FROM orders
    WHERE "createdAt" >= ${since}
      AND "paymentStatus" = 'PAID'
    GROUP BY DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC')
    ORDER BY day ASC
  `;

  return rows.map((r) => ({
    day: r.day.toISOString().split("T")[0],
    revenueCents: Number(r.revenue),
    orders: Number(r.orders)
  }));
}

// ── Order analytics ───────────────────────────────────────────────────────────

export async function getOrderAnalytics(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [recent, byStatus, avgValue] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: since } } }),
    prisma.order.groupBy({
      by: ["status"],
      where: { createdAt: { gte: since } },
      _count: { status: true }
    }),
    prisma.order.aggregate({
      _avg: { totalCents: true },
      where: { paymentStatus: "PAID", createdAt: { gte: since } }
    })
  ]);

  return {
    total: recent,
    byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r._count.status])),
    averageValueCents: Math.round(avgValue._avg.totalCents ?? 0)
  };
}

// ── Product analytics ─────────────────────────────────────────────────────────

export async function getProductAnalytics() {
  const [topByRevenue, topByQuantity, lowStock] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["productId", "productName"],
      _sum: { unitCents: true, quantity: true },
      orderBy: { _sum: { unitCents: "desc" } },
      take: 10
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "productName"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 10
    }),
    prisma.productVariant.findMany({
      where: { stock: { lte: 5 }, isActive: true },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { stock: "asc" },
      take: 20
    })
  ]);

  return {
    topByRevenue: topByRevenue.map((p) => ({
      productId: p.productId,
      productName: p.productName,
      revenueCents: (p._sum.unitCents ?? 0) * (p._sum.quantity ?? 0),
      quantity: p._sum.quantity ?? 0
    })),
    topByQuantity: topByQuantity.map((p) => ({
      productId: p.productId,
      productName: p.productName,
      quantity: p._sum.quantity ?? 0
    })),
    lowStock: lowStock.map((v) => ({
      variantId: v.id,
      productId: v.productId,
      productName: v.product.name,
      variantName: v.name,
      stock: v.stock
    }))
  };
}

// ── Customer analytics ────────────────────────────────────────────────────────

interface CustomerDay {
  day: Date;
  new_customers: bigint;
}

export async function getCustomerAnalytics(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [dailyNew, repeatCustomers, topSpenders] = await Promise.all([
    prisma.$queryRaw<CustomerDay[]>`
      SELECT
        DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC') AS day,
        COUNT(*) AS new_customers
      FROM users
      WHERE "createdAt" >= ${since} AND role = 'CUSTOMER'
      GROUP BY DATE_TRUNC('day', "createdAt" AT TIME ZONE 'UTC')
      ORDER BY day ASC
    `,
    prisma.order.groupBy({
      by: ["userId"],
      having: { userId: { _count: { gt: 1 } } },
      _count: { userId: true }
    }),
    prisma.order.groupBy({
      by: ["userId"],
      where: { paymentStatus: "PAID" },
      _sum: { totalCents: true },
      orderBy: { _sum: { totalCents: "desc" } },
      take: 10
    })
  ]);

  return {
    newCustomersChart: dailyNew.map((r) => ({
      day: r.day.toISOString().split("T")[0],
      count: Number(r.new_customers)
    })),
    repeatCustomerCount: repeatCustomers.length,
    topSpenders: topSpenders.map((r) => ({
      userId: r.userId,
      totalSpentCents: r._sum.totalCents ?? 0
    }))
  };
}

// ── Inventory summary ─────────────────────────────────────────────────────────

export async function getInventorySummary() {
  const [outOfStock, lowStock, totalVariants] = await Promise.all([
    prisma.productVariant.count({ where: { stock: 0, isActive: true } }),
    prisma.productVariant.count({ where: { stock: { gt: 0, lte: 5 }, isActive: true } }),
    prisma.productVariant.count({ where: { isActive: true } })
  ]);

  return { outOfStock, lowStock, totalVariants, healthy: totalVariants - outOfStock - lowStock };
}

// Re-export aggregated overview for the dashboard widget
export type OverviewMetrics = Awaited<ReturnType<typeof getOverviewMetrics>>;
// Unused import guard
void Prisma;
