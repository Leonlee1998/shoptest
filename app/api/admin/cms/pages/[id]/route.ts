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
        const staticPage = await prisma.page.findUnique({ where: { id } });
        if (!staticPage) return NextResponse.json({ error: "Page not found" }, { status: 404 });
        return NextResponse.json({ page: staticPage });
    } catch (err) {
        console.error("[admin/cms/pages/[id] GET]", err);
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
        const staticPage = await prisma.page.update({
            where: { id },
            data: {
                ...(body.title !== undefined && { title: body.title }),
                ...(body.slug !== undefined && { slug: body.slug }),
                ...(body.content !== undefined && { content: body.content }),
                ...(body.metaTitle !== undefined && { metaTitle: body.metaTitle }),
                ...(body.metaDescription !== undefined && { metaDescription: body.metaDescription }),
                ...(body.status !== undefined && {
                    status: body.status,
                    publishedAt:
                        body.status === "PUBLISHED" ? new Date() : undefined,
                }),
            },
        });
        return NextResponse.json({ page: staticPage });
    } catch (err) {
        console.error("[admin/cms/pages/[id] PUT]", err);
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
        await prisma.page.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[admin/cms/pages/[id] DELETE]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
