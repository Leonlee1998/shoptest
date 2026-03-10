import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    const sp = request.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get("page") ?? "1"));
    const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? "20")));

    try {
        const [total, promotions] = await Promise.all([
            prisma.promotion.count(),
            prisma.promotion.findMany({
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
        ]);

        // Enrich with usage stats (usedCount and revenue are not in schema, use defaults)
        const enriched = promotions.map((p) => ({ ...p, usedCount: 0, revenue: 0, targetCount: null }));

        return NextResponse.json({ promotions: enriched, total, page, pageSize });
    } catch (err) {
        console.error("[admin/marketing/promotions GET]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    try {
        const body = await request.json();
        const promotion = await prisma.promotion.create({
            data: {
                title: body.title ?? body.name ?? "",
                description: body.description ?? null,
                type: "SEASONAL",
                discountType: body.discountType ?? "PERCENTAGE",
                discountValue: body.discountValue ?? 0,
                minOrderCents: body.minOrderCents ?? null,
                isActive: body.isActive ?? true,
                stackable: body.stackable ?? false,
                startsAt: body.startsAt ? new Date(body.startsAt) : null,
                expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
            },
        });
        return NextResponse.json({ promotion }, { status: 201 });
    } catch (err) {
        console.error("[admin/marketing/promotions POST]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
