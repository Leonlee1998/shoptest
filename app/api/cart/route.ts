import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth-guard";
import { getCartData } from "@/services/cart";

// ── GET /api/cart ─────────────────────────────────────────────────────────────
//
//  Headers: Authorization: Bearer <jwt>
//  Returns the current user's cart with totals and applied coupon.
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const guard = requireAuth(request);
  if (!guard.ok) return guard.response;

  try {
    const data = await getCartData(guard.ctx.userId);
    return NextResponse.json({ data });
  } catch (err) {
    console.error("[cart/GET]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
