import { NextRequest, NextResponse } from "next/server";
import { verifyAppJwt } from "@/lib/jwt";

export interface AuthContext {
  userId: string;
  email?: string;
  role: string;
}

type GuardResult =
  | { ok: true; ctx: AuthContext }
  | { ok: false; response: NextResponse };

/**
 * Verify the Bearer JWT in the Authorization header.
 * Accepts any valid, non-expired token (CUSTOMER or ADMIN).
 *
 * Usage:
 *   const guard = requireAuth(request);
 *   if (!guard.ok) return guard.response;
 *   const { ctx } = guard;
 */
export function requireAuth(request: NextRequest): GuardResult {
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

    // Reject short-lived reset tokens – they are not for API access
    if (payload.role === "reset") {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "Invalid token type" },
          { status: 401 }
        )
      };
    }

    return {
      ok: true,
      ctx: {
        userId: payload.sub,
        email: payload.email,
        role: payload.role ?? "CUSTOMER"
      }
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
