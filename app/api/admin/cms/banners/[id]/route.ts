import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function PUT(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;
    const { id } = await params;

    try {
        const body = await request.json();
        const banner = await prisma.banner.update({
            where: { id },
            data: {
                ...(body.title !== undefined && { title: body.title }),
                ...(body.subtitle !== undefined && { subtitle: body.subtitle }),
                ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
                ...(body.linkUrl !== undefined && { linkUrl: body.linkUrl }),
                ...(body.isActive !== undefined && { isActive: body.isActive }),
                ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
                ...(body.startsAt !== undefined && { startsAt: body.startsAt ? new Date(body.startsAt) : null }),
                ...(body.expiresAt !== undefined && { expiresAt: body.expiresAt ? new Date(body.expiresAt) : null }),
            },
        });
        return NextResponse.json({ banner });
    } catch (err) {
        console.error("[admin/cms/banners/[id] PUT]", err);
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
        await prisma.banner.delete({ where: { id } });
        return NextResponse.json({ success: true });
    } catch (err) {
        console.error("[admin/cms/banners/[id] DELETE]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
