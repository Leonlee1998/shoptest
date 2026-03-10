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
        const promotion = await prisma.promotion.findUnique({ where: { id } });
        if (!promotion) return NextResponse.json({ error: "Promotion not found" }, { status: 404 });
        return NextResponse.json({ promotion: { ...promotion, usedCount: 0, revenue: 0 } });
    } catch (err) {
        console.error("[admin/marketing/promotions/[id] GET]", err);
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
        const promotion = await prisma.promotion.update({
            where: { id },
            data: {
                ...(body.title !== undefined && { title: body.title }),
                ...(body.description !== undefined && { description: body.description }),
                ...(body.discountType !== undefined && { discountType: body.discountType }),
                ...(body.discountValue !== undefined && { discountValue: body.discountValue }),
                ...(body.minOrderCents !== undefined && { minOrderCents: body.minOrderCents }),
                ...(body.isActive !== undefined && { isActive: body.isActive }),
                ...(body.stackable !== undefined && { stackable: body.stackable }),
                ...(body.startsAt !== undefined && { startsAt: body.startsAt ? new Date(body.startsAt) : null }),
                ...(body.expiresAt !== undefined && { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }),
            },
        });
        return NextResponse.json({ promotion });
    } catch (err) {
        console.error("[admin/marketing/promotions/[id] PUT]", err);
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
        await prisma.promotion.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[admin/marketing/promotions/[id] DELETE]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
