import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(req: NextRequest) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    const sp = req.nextUrl.searchParams;
    const search = sp.get("search") ?? "";
    const pageSize = Math.min(500, Math.max(1, Number(sp.get("pageSize") ?? "200")));

    try {
        const where: Record<string, unknown> = {};
        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
            ];
        }

        const categories = await prisma.category.findMany({
            where,
            take: pageSize,
            orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
            select: {
                id: true,
                slug: true,
                name: true,
                parentId: true,
                isActive: true,
                _count: { select: { products: true } },
            },
        });

        return NextResponse.json({ data: categories, total: categories.length });
    } catch (err) {
        console.error("[GET /admin/categories]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const body = await req.json();
        const { name, slug, parentId, isActive = true } = body;

        if (!name || !slug) {
            return NextResponse.json({ error: "name and slug are required" }, { status: 400 });
        }

        const category = await prisma.category.create({
            data: {
                name,
                slug,
                parentId: parentId ?? null,
                isActive,
            },
        });

        return NextResponse.json({ data: category }, { status: 201 });
    } catch (err: any) {
        if (err?.code === "P2002") {
            return NextResponse.json({ error: "Slug already exists" }, { status: 409 });
        }
        console.error("[POST /admin/categories]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
