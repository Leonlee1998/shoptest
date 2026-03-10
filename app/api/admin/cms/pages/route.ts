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
    const status = sp.get("status") ?? "";

    try {
        const where: Record<string, unknown> = {};
        if (status) where.status = status;
        if (search) {
            where.OR = [
                { title: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
            ];
        }

        const [total, pages] = await Promise.all([
            prisma.page.count({ where }),
            prisma.page.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
        ]);

        return NextResponse.json({ pages, total, page, pageSize });
    } catch (err) {
        console.error("[admin/cms/pages GET]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    try {
        const body = await request.json();
        const slug = body.slug || (body.title as string)
            .toLowerCase()
            .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
            .replace(/^-|-$/g, "");

        const staticPage = await prisma.page.create({
            data: {
                slug,
                title: body.title,
                content: body.content ?? "",
                status: body.status ?? "DRAFT",
                metaTitle: body.metaTitle ?? null,
                metaDescription: body.metaDescription ?? null,
                publishedAt: body.status === "PUBLISHED" ? new Date() : null,
            },
        });
        return NextResponse.json({ page: staticPage }, { status: 201 });
    } catch (err) {
        console.error("[admin/cms/pages POST]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
