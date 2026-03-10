import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request, { params }: { params: { id: string } }) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1", 10);
        const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);

        const [orders, total] = await Promise.all([
            prisma.order.findMany({
                where: { userId: params.id },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.order.count({ where: { userId: params.id } })
        ]);

        const formattedOrders = orders.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            totalCents: o.totalCents,
            status: o.status,
            paymentStatus: o.paymentStatus,
            createdAt: o.createdAt
        }));

        return NextResponse.json({ success: true, data: { orders: formattedOrders, total } });
    } catch (error) {
        console.error("Error fetching orders:", error);
        return NextResponse.json({ success: false, error: "無法取得訂單記錄" }, { status: 500 });
    }
}
