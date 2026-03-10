import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;
        const body = await request.json();

        const tier = await prisma.memberTier.update({
            where: { id },
            data: {
                code: body.code,
                name: body.name,
                color: body.color,
                sortOrder: body.sortOrder,
                isActive: body.isActive,
                description: body.description ?? null,
                spendThresholdCents: body.spendThresholdCents ?? null,
                orderCountThreshold: body.orderCountThreshold ?? null,
                requireBoth: body.requireBoth,
                resetPeriodValue: body.resetPeriodValue ?? null,
                resetPeriodUnit: body.resetPeriodUnit ?? null,
                benefitType: body.benefitType,
                discountPct: body.discountPct ?? null,
                cashbackCents: body.cashbackCents ?? null,
                cashbackPeriodValue: body.cashbackPeriodValue ?? null,
                cashbackPeriodUnit: body.cashbackPeriodUnit ?? null,
                benefitNote: body.benefitNote ?? null,
                adminRule: body.adminRule ?? null,
            },
        });
        return NextResponse.json({ success: true, data: tier });
    } catch (error: any) {
        console.error("Error updating tier:", error);
        if (error.code === "P2002") {
            return NextResponse.json({ success: false, error: "等級代碼已存在" }, { status: 400 });
        }
        return NextResponse.json({ success: false, error: "無法更新會員等級" }, { status: 500 });
    }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
    try {
        const { id } = params;

        // Check if any users are assigned to this tier before deletion
        const usersCount = await prisma.user.count({
            where: { tierId: id }
        });

        if (usersCount > 0) {
            return NextResponse.json(
                { success: false, error: `無法刪除！仍有 ${usersCount} 名會員屬於此等級` },
                { status: 400 }
            );
        }

        await prisma.memberTier.delete({
            where: { id },
        });
        return NextResponse.json({ success: true, message: "等級已刪除" });
    } catch (error) {
        console.error("Error deleting tier:", error);
        return NextResponse.json({ success: false, error: "無法刪除會員等級" }, { status: 500 });
    }
}
