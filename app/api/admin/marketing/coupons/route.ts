import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    const sp = request.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get("page") ?? "1"));
    const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? "20")));
    const search = sp.get("search") ?? "";

    try {
        const where: Record<string, unknown> = {};
        if (search) {
            where.OR = [
                { code: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ];
        }

        const [total, coupons] = await Promise.all([
            prisma.coupon.count({ where }),
            prisma.coupon.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
        ]);

        return NextResponse.json({ coupons, total, page, pageSize });
    } catch (err) {
        console.error("[admin/marketing/coupons GET]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    try {
        const body = await request.json();
        const coupon = await prisma.coupon.create({
            data: {
                code: body.code,
                description: body.description ?? null,
                discountType: body.discountType ?? "PERCENTAGE",
                discountValue: body.discountValue ?? 0,
                minOrderCents: body.minOrderCents ?? null,
                maxUsesTotal: body.maxUsesTotal ?? null,
                maxUsesPerUser: body.maxUsesPerUser ?? 1,
                isActive: body.isActive ?? true,
                startsAt: body.startsAt ? new Date(body.startsAt) : null,
                expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
            },
        });
        return NextResponse.json({ coupon }, { status: 201 });
    } catch (err) {
        console.error("[admin/marketing/coupons POST]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
