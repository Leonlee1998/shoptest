import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request, { params }: { params: { id: string } }) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1", 10);
        const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);

        const [ledger, total] = await Promise.all([
            prisma.pointLedger.findMany({
                where: { userId: params.id },
                orderBy: { createdAt: "desc" },
                skip: (page - 1) * pageSize,
                take: pageSize,
            }),
            prisma.pointLedger.count({ where: { userId: params.id } }),
        ]);

        return NextResponse.json({ success: true, data: { ledger, total } });
    } catch (error) {
        console.error("Error fetching point ledger:", error);
        return NextResponse.json({ success: false, error: "無法取得點數紀錄" }, { status: 500 });
    }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
    try {
        const adminId = "SYSTEM";
        const body = await request.json();
        const dataDelta = typeof body.delta === "number" ? body.delta : parseInt(body.delta, 10);
        const note = body.note || "";

        if (isNaN(dataDelta) || dataDelta === 0) {
            return NextResponse.json({ success: false, error: "無效的點數變更數量" }, { status: 400 });
        }

        const result = await prisma.$transaction(async (tx) => {
            const user = await tx.user.findUnique({
                where: { id: params.id },
            });

            if (!user) throw new Error("User not found");

            const newBalance = user.pointBalance + dataDelta;
            if (newBalance < 0) {
                throw new Error("InsufficientPoints");
            }

            const updatedUser = await tx.user.update({
                where: { id: params.id },
                data: {
                    pointBalance: newBalance,
                    pointLifetime: dataDelta > 0 ? { increment: dataDelta } : undefined,
                },
            });

            const ledger = await tx.pointLedger.create({
                data: {
                    userId: params.id,
                    type: dataDelta > 0 ? "EARN_MANUAL" : "DEDUCT_MANUAL",
                    delta: dataDelta,
                    balanceAfter: newBalance,
                    note: note,
                    operatorId: adminId,
                },
            });

            return { user: updatedUser, ledger };
        });

        return NextResponse.json({ success: true, data: result.ledger });
    } catch (error: any) {
        console.error("Error adjusting points:", error);
        if (error.message === "InsufficientPoints") {
            return NextResponse.json({ success: false, error: "會員點數不足" }, { status: 400 });
        }
        return NextResponse.json({ success: false, error: "點數調整失敗" }, { status: 500 });
    }
}
