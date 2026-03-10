import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1", 10);
        const pageSize = parseInt(searchParams.get("pageSize") || "20", 10);
        const search = searchParams.get("search") || "";
        const tierId = searchParams.get("tierId");
        const isActive = searchParams.get("isActive");

        const where: any = {
            role: "CUSTOMER" // Exclude ADMIN users from the member list
        };

        if (search) {
            where.OR = [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search, mode: "insensitive" } },
            ];
        }

        if (tierId) {
            where.tierId = tierId;
        }

        if (isActive !== null && isActive !== undefined) {
            where.isActive = isActive === "true";
        }

        const [members, total] = await Promise.all([
            prisma.user.findMany({
                where,
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: "desc" },
                include: {
                    tier: true,
                    orders: {
                        take: 1,
                        orderBy: { createdAt: "desc" },
                        select: { createdAt: true }
                    }
                },
            }),
            prisma.user.count({ where }),
        ]);

        return NextResponse.json({
            data: members,
            total,
        });
    } catch (error) {
        console.error("Error fetching members:", error);
        return NextResponse.json({ success: false, error: "無法取得會員列表" }, { status: 500 });
    }
}
