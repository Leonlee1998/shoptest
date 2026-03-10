import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest) {
    const guard = requireAdmin(req);
    if (!guard.ok) return guard.response;

    try {
        const staff = await prisma.user.findMany({
            where: { role: "ADMIN" },
            orderBy: { createdAt: "desc" },
            select: { id: true, name: true, email: true, role: true, permissions: true, isActive: true, createdAt: true }
        });

        return NextResponse.json({ data: staff });
    } catch (err) {
        console.error("[GET /admin/staff]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function POST(req: NextRequest) {
    // Only super admins (conceptually, or any admin with MANAGE_STAFF permission) can create staff
    const guard = requireAdmin(req, ["MANAGE_STAFF"]);
    if (!guard.ok) return guard.response;

    try {
        const body = await req.json();
        const { name, email, password, permissions = [], isActive = true } = body;

        if (!email || !password) {
            return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
        }

        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            return NextResponse.json({ error: "User with this email already exists" }, { status: 409 });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const staff = await prisma.user.create({
            data: {
                name,
                email,
                passwordHash,
                role: "ADMIN",
                permissions,
                isActive
            },
            select: { id: true, name: true, email: true, role: true, permissions: true, isActive: true }
        });

        return NextResponse.json({ data: staff }, { status: 201 });
    } catch (err) {
        console.error("[POST /admin/staff]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
