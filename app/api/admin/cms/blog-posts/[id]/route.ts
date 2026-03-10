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
        const post = await prisma.blogPost.findUnique({ where: { id } });
        if (!post) return NextResponse.json({ error: "Blog post not found" }, { status: 404 });
        return NextResponse.json({ post });
    } catch (err) {
        console.error("[admin/cms/blog-posts/[id] GET]", err);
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
        const post = await prisma.blogPost.update({
            where: { id },
            data: {
                ...(body.title !== undefined && { title: body.title }),
                ...(body.slug !== undefined && { slug: body.slug }),
                ...(body.content !== undefined && { content: body.content }),
                ...(body.excerpt !== undefined && { excerpt: body.excerpt }),
                ...(body.coverImageUrl !== undefined && { coverImageUrl: body.coverImageUrl }),
                ...(body.authorName !== undefined && { authorName: body.authorName }),
                ...(body.category !== undefined && { category: body.category }),
                ...(body.tags !== undefined && { tags: body.tags }),
                ...(body.metaTitle !== undefined && { metaTitle: body.metaTitle }),
                ...(body.metaDescription !== undefined && { metaDescription: body.metaDescription }),
                ...(body.status !== undefined && {
                    status: body.status,
                    publishedAt:
                        body.status === "PUBLISHED" && !body.publishedAt ? new Date() : body.publishedAt ? new Date(body.publishedAt) : undefined,
                }),
            },
        });
        return NextResponse.json({ post });
    } catch (err) {
        console.error("[admin/cms/blog-posts/[id] PUT]", err);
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
        await prisma.blogPost.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[admin/cms/blog-posts/[id] DELETE]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
