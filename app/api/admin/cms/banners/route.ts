import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";

export async function GET(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    try {
        const banners = await prisma.banner.findMany({
            orderBy: { sortOrder: "asc" },
        });
        return NextResponse.json({ banners });
    } catch (err) {
        console.error("[admin/cms/banners GET]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    const guard = requireAdmin(request);
    if (!guard.ok) return guard.response;

    try {
        const body = await request.json();
        const banner = await prisma.banner.create({
            data: {
                title: body.title ?? "",
                subtitle: body.subtitle ?? null,
                imageUrl: body.imageUrl ?? "",
                linkUrl: body.linkUrl ?? null,
                isActive: body.isActive ?? true,
                sortOrder: body.sortOrder ?? 0,
                startsAt: body.startsAt ? new Date(body.startsAt) : null,
                expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
            },
        });
        return NextResponse.json({ banner }, { status: 201 });
    } catch (err) {
        console.error("[admin/cms/banners POST]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
