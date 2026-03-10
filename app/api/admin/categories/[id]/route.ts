import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import type { Prisma } from "@prisma/client";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const category = await prisma.category.findUnique({
            where: { id: params.id },
            include: {
                _count: { select: { products: true } }
            }
        });

        if (!category) {
            return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }

        return NextResponse.json({ data: category });
    } catch (err) {
        console.error(`[GET /admin/categories/${params.id}]`, err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const body = await req.json();
        const { name, slug, parentId, isActive, sortOrder } = body;

        const data: Prisma.CategoryUpdateInput = {};
        if (name !== undefined) data.name = name;
        if (slug !== undefined) data.slug = slug;
        if (parentId !== undefined) data.parent = parentId ? { connect: { id: parentId } } : { disconnect: true };
        if (isActive !== undefined) data.isActive = isActive;
        if (sortOrder !== undefined) data.sortOrder = sortOrder;

        const category = await prisma.category.update({
            where: { id: params.id },
            data,
        });

        return NextResponse.json({ data: category });
    } catch (err: any) {
        if (err?.code === "P2025") {
            return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }
        if (err?.code === "P2002") {
            return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
        }
        console.error(`[PUT /admin/categories/${params.id}]`, err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        // 檢查是否有關聯商品
        const count = await prisma.product.count({
            where: { categoryId: params.id }
        });

        if (count > 0) {
            return NextResponse.json({ error: `無法刪除：還有 ${count} 個商品屬於此分類` }, { status: 400 });
        }

        await prisma.category.delete({
            where: { id: params.id },
        });
        return NextResponse.json({ success: true });
    } catch (err: any) {
        if (err?.code === "P2025") {
            return NextResponse.json({ error: "Category not found" }, { status: 404 });
        }
        console.error(`[DELETE /admin/categories/${params.id}]`, err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
