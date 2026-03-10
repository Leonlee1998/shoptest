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
        const variant = await prisma.productVariant.update({
            where: { id },
            data: {
                ...(body.stock !== undefined && { stock: Number(body.stock) }),
            },
        });
        return NextResponse.json({ data: variant });
    } catch (err) {
        console.error("[admin/inventory/[id] PUT]", err);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
