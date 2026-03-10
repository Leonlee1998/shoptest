import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;
    const { id } = await params;

    try {
        const order = await prisma.order.findUnique({
            where: { id },
            include: {
                user: { select: { id: true, name: true, email: true, phone: true } },
                address: true,
                items: true,
                shipment: true,
                coupon: true,
            },
        });
        if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
        return NextResponse.json({ data: order });
    } catch (err) {
        console.error("[admin/orders/[id] GET]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;
    const { id } = await params;

    try {
        const body = await request.json();
        const order = await prisma.order.update({
            where: { id },
            data: {
                ...(body.status && { status: body.status }),
                ...(body.notes !== undefined && { notes: body.notes }),
                ...(body.shippedAt && { shippedAt: new Date(body.shippedAt) }),
                ...(body.deliveredAt && { deliveredAt: new Date(body.deliveredAt) }),
            },
        });
        return NextResponse.json({ data: order });
    } catch (err) {
        console.error("[admin/orders/[id] PUT]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
