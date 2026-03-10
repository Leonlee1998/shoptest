import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-guard";
import bcrypt from "bcryptjs";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req, ["MANAGE_STAFF"]);
    if (!guard.ok) return guard.response;

    try {
        const body = await req.json();
        const { name, email, permissions, isActive, password } = body;

        const updateData: any = {};
        if (name !== undefined) updateData.name = name;
        if (email !== undefined) updateData.email = email;
        if (permissions !== undefined) updateData.permissions = permissions;
        if (isActive !== undefined) updateData.isActive = isActive;

        if (password) {
            updateData.passwordHash = await bcrypt.hash(password, 12);
        }

        const staff = await prisma.user.update({
            where: { id: params.id, role: "ADMIN" },
            data: updateData,
            select: { id: true, name: true, email: true, role: true, permissions: true, isActive: true }
        });

        return NextResponse.json({ data: staff });
    } catch (err: any) {
        if (err?.code === "P2025") {
            return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
        }
        console.error("[PUT /admin/staff/[id]]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
    const guard = requireAdmin(req, ["MANAGE_STAFF"]);
    if (!guard.ok) return guard.response;

    try {
        // Prevent deleting oneself
        if (guard.ctx.userId === params.id) {
            return NextResponse.json({ error: "Cannot delete your own account" }, { status: 400 });
        }

        await prisma.user.delete({
            where: { id: params.id, role: "ADMIN" }
        });

        return NextResponse.json({ success: true });
    } catch (err: any) {
        if (err?.code === "P2025") {
            return NextResponse.json({ error: "Staff member not found" }, { status: 404 });
        }
        console.error("[DELETE /admin/staff/[id]]", err);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
