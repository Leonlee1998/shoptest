import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
    try {
        const tiers = await prisma.memberTier.findMany({
            orderBy: { sortOrder: "asc" },
            include: {
                _count: {
                    select: { users: true },
                },
            },
        });
        return NextResponse.json({ data: tiers });
    } catch (error) {
        console.error("Error fetching tiers:", error);
        return NextResponse.json({ success: false, error: "無法取得會員等級" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const tier = await prisma.memberTier.create({
            data: {
                code: body.code,
                name: body.name,
                color: body.color ?? "#8A93B2",
                sortOrder: body.sortOrder ?? 0,
                isActive: body.isActive ?? true,
                description: body.description ?? null,
                spendThresholdCents: body.spendThresholdCents ?? null,
                orderCountThreshold: body.orderCountThreshold ?? null,
                requireBoth: body.requireBoth ?? false,
                resetPeriodValue: body.resetPeriodValue ?? null,
                resetPeriodUnit: body.resetPeriodUnit ?? null,
                benefitType: body.benefitType ?? "NONE",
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
        console.error("Error creating tier:", error);
        if (error.code === "P2002") {
            return NextResponse.json({ success: false, error: "等級代碼已存在" }, { status: 400 });
        }
        return NextResponse.json({ success: false, error: "無法建立會員等級" }, { status: 500 });
    }
}
