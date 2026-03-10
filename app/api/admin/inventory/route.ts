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
                { product: { name: { contains: search, mode: "insensitive" } } },
                { sku: { contains: search, mode: "insensitive" } },
            ];
        }

        const [total, variants] = await Promise.all([
            prisma.productVariant.count({ where: { isActive: true, ...where } }),
            prisma.productVariant.findMany({
                where: { isActive: true, ...where },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { updatedAt: "desc" },
                include: {
                    product: { select: { name: true, category: { select: { name: true } } } },
                },
            }),
        ]);

        const data = variants.map((v) => ({
            id: v.id,
            variantId: v.id,
            productName: v.product.name,
            variantName: v.name,
            sku: v.sku,
            stock: v.stock,
            safetyStock: 5,
            stockLevel:
                v.stock <= 0 ? "critical" : v.stock <= 5 ? "low" : v.stock >= 15 ? "abundant" : "normal",
            category: v.product.category?.name ?? "",
            warehouse: "主倉",
            updatedAt: v.updatedAt,
        }));

        return NextResponse.json({ data, total, page, pageSize });
    } catch (err) {
        console.error("[admin/inventory GET]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
