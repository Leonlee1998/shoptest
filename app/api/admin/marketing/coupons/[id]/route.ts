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
        const coupon = await prisma.coupon.findUnique({ where: { id } });
        if (!coupon) return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
        return NextResponse.json({ coupon });
    } catch (err) {
        console.error("[admin/marketing/coupons/[id] GET]", err);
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
        const coupon = await prisma.coupon.update({
            where: { id },
            data: {
                ...(body.code !== undefined && { code: body.code }),
                ...(body.description !== undefined && { description: body.description }),
                ...(body.discountType !== undefined && { discountType: body.discountType }),
                ...(body.discountValue !== undefined && { discountValue: body.discountValue }),
                ...(body.minOrderCents !== undefined && { minOrderCents: body.minOrderCents }),
                ...(body.maxUsesTotal !== undefined && { maxUsesTotal: body.maxUsesTotal }),
                ...(body.maxUsesPerUser !== undefined && { maxUsesPerUser: body.maxUsesPerUser }),
                ...(body.isActive !== undefined && { isActive: body.isActive }),
                ...(body.startsAt !== undefined && { startsAt: body.startsAt ? new Date(body.startsAt) : null }),
                ...(body.expiresAt !== undefined && { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }),
            },
        });
        return NextResponse.json({ coupon });
    } catch (err) {
        console.error("[admin/marketing/coupons/[id] PUT]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;
    const { id } = await params;

    try {
        await prisma.coupon.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[admin/marketing/coupons/[id] DELETE]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
