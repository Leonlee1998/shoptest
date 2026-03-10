import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request, { params }: { params: { id: string } }) {
    try {
        const member = await prisma.user.findUnique({
            where: { id: params.id },
            include: {
                tier: true,
            },
        });

        if (!member) {
            return NextResponse.json({ success: false, error: "找不到會員" }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: member });
    } catch (error) {
        console.error("Error fetching member:", error);
        return NextResponse.json({ success: false, error: "無法取得會員資料" }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
    try {
        const body = await request.json();
        const currentMember = await prisma.user.findUnique({
            where: { id: params.id },
            select: { tierId: true }
        });

        const updateData: any = {
            name: body.name,
            phone: body.phone,
            isActive: body.isActive,
            tierId: body.tierId,
            tierAssignMode: body.tierAssignMode,
            adminNote: body.adminNote,
        };

        if (body.tierId !== undefined && body.tierId !== currentMember?.tierId) {
            updateData.tierAssignedAt = new Date();
        }

        const member = await prisma.user.update({
            where: { id: params.id },
            data: updateData,
            include: { tier: true }
        });

        return NextResponse.json({ success: true, data: member });
    } catch (error) {
        console.error("Error updating member:", error);
        return NextResponse.json({ success: false, error: "無法更新會員資料" }, { status: 500 });
    }
}
