import { NextRequest, NextResponse } from "next/server";
import { verifyAppJwt } from "@/lib/jwt";

export interface AuthContext {
  userId: string;
  email?: string;
  role: string;
  permissions: string[];
}

type GuardResult =
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse };

/**
 * Verify the Bearer JWT in the Authorization header.
 * Returns an AuthContext on success, or a ready-to-return NextResponse on failure.
 *
 * Usage:
 *   const guard = requireAdmin(request, ["MANAGE_PRODUCTS"]);
 *   if (!guard.ok) return guard.response;
 *   const { ctx } = guard;
 */
export function requireAdmin(request: NextRequest, requiredPermissions?: string[]): GuardResult {
  const authHeader = request.headers.get("authorization");

  if (!authHeader?.startsWith("Bearer ")) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      )
    };
  }

  const token = authHeader.slice(7);

  try {
    const payload = verifyAppJwt(token);

    if (payload.role !== "ADMIN") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Admin access required" },
          { status: 403 }
        )
      };
    }

    const userPermissions: string[] = Array.isArray(payload.permissions) ? payload.permissions : [];

    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = requiredPermissions.every(p => userPermissions.includes(p));
      if (!hasPermission) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "Insufficient permissions" },
            { status: 403 }
          )
        };
      }
    }

    return {
      ok: true,
      ctx: { userId: payload.sub, email: payload.email, role: payload.role, permissions: userPermissions }
    };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid or expired token" },
        { status: 401 }
      )
    };
  }
}
