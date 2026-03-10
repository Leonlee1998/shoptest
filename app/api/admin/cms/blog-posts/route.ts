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
                { excerpt: { contains: search, mode: "insensitive" } },
            ];
        }

        const [total, posts] = await Promise.all([
            prisma.blogPost.count({ where }),
            prisma.blogPost.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
            }),
        ]);

        return NextResponse.json({ posts, total, page, pageSize });
    } catch (err) {
        console.error("[admin/cms/blog-posts GET]", err);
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

        const post = await prisma.blogPost.create({
            data: {
                slug,
                title: body.title,
                content: body.content ?? "",
                excerpt: body.excerpt ?? null,
                coverImageUrl: body.coverImageUrl ?? null,
                authorName: body.authorName ?? null,
                category: body.category ?? null,
                tags: body.tags ?? [],
                status: body.status ?? "DRAFT",
                publishedAt: body.status === "PUBLISHED" ? new Date() : null,
                metaTitle: body.metaTitle ?? null,
                metaDescription: body.metaDescription ?? null,
            },
        });
        return NextResponse.json({ post }, { status: 201 });
    } catch (err) {
        console.error("[admin/cms/blog-posts POST]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
