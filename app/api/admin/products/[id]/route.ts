import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import type { Prisma } from "@prisma/client";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const product = await prisma.product.findUnique({
            where: { id: params.id },
            include: {
                category: { select: { id: true, name: true, slug: true } },
                variants: { orderBy: { sortOrder: "asc" } },
                bulkDiscounts: { orderBy: { sortOrder: "asc" } },
            },
        });

        if (!product) {
            return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }

        return NextResponse.json({ data: product });
    } catch (err) {
        console.error("[GET /admin/products/[id]]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const body = await req.json();
        const {
            name, slug, description, shortDesc, brand,
            basePriceCents, originalPriceCents, currency,
            sku, categoryId, imageUrls, tags, stock,
            isActive, isFeatured,
            barcodeType, barcodeValue,
            backorderMode, lowStockThreshold, safetyStock,
            maxQtyPerOrder, isPreorder, preorderNote,
            metaTitle, metaDescription,
            bulkDiscounts,
        } = body;

        const data: Prisma.ProductUpdateInput = {};
        if (name !== undefined) data.name = name;
        if (slug !== undefined) data.slug = slug;
        if (description !== undefined) data.description = description;
        if (shortDesc !== undefined) data.shortDesc = shortDesc;
        if (brand !== undefined) data.brand = brand;
        if (basePriceCents !== undefined) data.basePriceCents = basePriceCents;
        if (originalPriceCents !== undefined) data.originalPriceCents = originalPriceCents;
        if (currency !== undefined) data.currency = currency;
        if (sku !== undefined) data.sku = sku || null;
        if (categoryId !== undefined) data.category = categoryId ? { connect: { id: categoryId } } : { disconnect: true };
        if (imageUrls !== undefined) data.imageUrls = imageUrls;
        if (tags !== undefined) data.tags = tags;
        if (stock !== undefined) data.stock = stock;
        if (isActive !== undefined) data.isActive = isActive;
        if (isFeatured !== undefined) data.isFeatured = isFeatured;
        if (barcodeType !== undefined) data.barcodeType = barcodeType;
        if (barcodeValue !== undefined) data.barcodeValue = barcodeValue;
        if (backorderMode !== undefined) data.backorderMode = backorderMode;
        if (lowStockThreshold !== undefined) data.lowStockThreshold = lowStockThreshold;
        if (safetyStock !== undefined) data.safetyStock = safetyStock;
        if (maxQtyPerOrder !== undefined) data.maxQtyPerOrder = maxQtyPerOrder;
        if (isPreorder !== undefined) data.isPreorder = isPreorder;
        if (preorderNote !== undefined) data.preorderNote = preorderNote;
        if (metaTitle !== undefined) data.metaTitle = metaTitle;
        if (metaDescription !== undefined) data.metaDescription = metaDescription;

        const product = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
            if (bulkDiscounts !== undefined) {
                await tx.bulkDiscount.deleteMany({ where: { productId: params.id } });
                if (bulkDiscounts.length > 0) {
                    await tx.bulkDiscount.createMany({
                        data: bulkDiscounts.map((b: any, idx: number) => ({
                            productId: params.id,
                            minQty: b.minQty,
                            discountType: b.discountType,
                            discountValue: b.discountValue,
                            label: b.label ?? null,
                            isActive: b.isActive ?? true,
                            sortOrder: idx,
                        })),
                    });
                }
            }

            return tx.product.update({
                where: { id: params.id },
                data,
                include: {
                    category: { select: { id: true, name: true, slug: true } },
                    variants: { orderBy: { sortOrder: "asc" } },
                    bulkDiscounts: { orderBy: { sortOrder: "asc" } },
                },
            });
        });

        return NextResponse.json({ data: product });
    } catch (err: any) {
        if (err?.code === "P2025") {
            return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }
        if (err?.code === "P2002") {
            return NextResponse.json({ error: "Slug or SKU already exists" }, { status: 409 });
        }
        console.error("[PUT /admin/products/[id]]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        await prisma.product.delete({
            where: { id: params.id },
        });
        return NextResponse.json({ success: true });
    } catch (err: any) {
        if (err?.code === "P2025") {
            return NextResponse.json({ error: "Product not found" }, { status: 404 });
        }
        console.error("[DELETE /admin/products/[id]]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
