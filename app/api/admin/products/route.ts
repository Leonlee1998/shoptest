import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(req: NextRequest) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get("page") ?? "1"));
    const pageSize = Math.min(100, Math.max(1, Number(sp.get("pageSize") ?? "20")));
    const search = sp.get("search") ?? "";
    const isActiveStr = sp.get("isActive");
    const category = sp.get("category") ?? undefined;
    const isFeaturedStr = sp.get("isFeatured");
    const sortField = (() => {
        const field = sp.get("sortField") ?? "createdAt";
        return ["createdAt", "updatedAt", "basePriceCents"].includes(field) ? field : "createdAt";
    })();
    const sortOrder = (() => {
        const order = (sp.get("sortOrder") ?? "desc").toLowerCase();
        return order === "asc" ? "asc" : "desc";
    })();

    try {
        const where: Record<string, unknown> = {};
        if (isActiveStr !== null && isActiveStr !== "") where.isActive = isActiveStr === "true";
        if (isFeaturedStr !== null && isFeaturedStr !== "") where.isFeatured = isFeaturedStr === "true";

        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
            ];
        }
        if (category) {
            where.OR = [
                ...(Array.isArray(where.OR) ? where.OR : []),
                { category: { slug: category } },
                { categoryId: category },
            ];
        }

        const [total, products] = await Promise.all([
            prisma.product.count({ where }),
            prisma.product.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { [sortField]: sortOrder },
                include: {
                    category: { select: { id: true, name: true, slug: true } },
                    variants: {
                        select: {
                            id: true, sku: true, name: true, options: true,
                            priceCents: true, stock: true, imageUrl: true,
                            isActive: true, sortOrder: true,
                            backorderMode: true, lowStockThreshold: true, safetyStock: true,
                            barcodeType: true, barcodeValue: true,
                        },
                    },
                    bulkDiscounts: {
                        orderBy: { sortOrder: "asc" },
                    },
                },
            }),
        ]);

        return NextResponse.json({ data: products, total, page, pageSize });
    } catch (err) {
        console.error("[GET /admin/products]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const body = await req.json();
        const {
            name, slug, description, shortDesc, brand,
            basePriceCents, originalPriceCents, currency = "TWD",
            sku, categoryId, imageUrls = [], tags = [], stock = 0,
            isActive = true, isFeatured = false,
            barcodeType, barcodeValue,
            backorderMode = "DENY", lowStockThreshold = 5, safetyStock = 0,
            maxQtyPerOrder, isPreorder = false, preorderNote,
            metaTitle, metaDescription,
            bulkDiscounts = [],
        } = body;

        if (!name) {
            return NextResponse.json({ error: "name is required" }, { status: 400 });
        }

        const autoSlug = slug || name
            .toLowerCase()
            .replace(/[\u4e00-\u9fa5]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "") || `product-${Date.now()}`;

        const product = await prisma.product.create({
            data: {
                name, slug: autoSlug, description, shortDesc, brand,
                basePriceCents: basePriceCents ?? 0,
                originalPriceCents: originalPriceCents ?? null,
                currency,
                sku: sku || null,
                categoryId: categoryId || null,
                imageUrls,
                tags,
                stock: stock ?? 0,
                isActive,
                isFeatured,
                barcodeType: barcodeType ?? null,
                barcodeValue: barcodeValue ?? null,
                backorderMode,
                lowStockThreshold,
                safetyStock,
                maxQtyPerOrder: maxQtyPerOrder ?? null,
                isPreorder,
                preorderNote: preorderNote ?? null,
                metaTitle: metaTitle ?? null,
                metaDescription: metaDescription ?? null,
                bulkDiscounts: bulkDiscounts.length > 0
                    ? {
                        create: bulkDiscounts.map((b: any, idx: number) => ({
                            minQty: b.minQty,
                            discountType: b.discountType,
                            discountValue: b.discountValue,
                            label: b.label ?? null,
                            isActive: b.isActive ?? true,
                            sortOrder: idx,
                        })),
                    }
                    : undefined,
            },
            include: {
                category: true,
                variants: true,
                bulkDiscounts: true,
            },
        });

        return NextResponse.json({ data: product }, { status: 201 });
    } catch (err: any) {
        if (err?.code === "P2002") {
            return NextResponse.json({ error: "Slug or SKU already exists" }, { status: 409 });
        }
        console.error("[POST /admin/products]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
