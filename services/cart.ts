import type { Coupon } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ── Custom error ──────────────────────────────────────────────────────────────

export class CouponError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CouponError";
  }
}

// ── Coupon helpers ────────────────────────────────────────────────────────────

/** Validate a coupon against the current subtotal and return the discount amount. */
export async function applyCouponToCart(
  code: string,
  subtotalCents: number
): Promise<{ coupon: Coupon; discountCents: number }> {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });

  if (!coupon || !coupon.isActive) {
    throw new CouponError("Coupon not found or inactive.");
  }

  const now = new Date();

  if (coupon.startsAt && now < coupon.startsAt) {
    throw new CouponError("This coupon is not yet active.");
  }

  if (coupon.expiresAt && now > coupon.expiresAt) {
    throw new CouponError("This coupon has expired.");
  }

  if (coupon.maxUsesTotal !== null && coupon.usedCount >= coupon.maxUsesTotal) {
    throw new CouponError("This coupon has reached its usage limit.");
  }

  if (coupon.minOrderCents !== null && subtotalCents < coupon.minOrderCents) {
    const minFormatted = (coupon.minOrderCents / 100).toFixed(2);
    throw new CouponError(`Minimum order amount of $${minFormatted} required for this coupon.`);
  }

  const discountCents = computeDiscount(coupon, subtotalCents);

  return { coupon, discountCents };
}

/** Compute the discount in cents given a validated coupon and subtotal. */
function computeDiscount(coupon: Coupon, subtotalCents: number): number {
  const value = Number(coupon.discountValue);

  switch (coupon.discountType) {
    case "PERCENTAGE":
      return Math.floor((subtotalCents * value) / 100);

    case "FIXED_AMOUNT":
      // discountValue is stored as a currency amount (e.g. 10.00 = $10)
      return Math.min(subtotalCents, Math.round(value * 100));

    case "FREE_SHIPPING":
      // Cart-level discount is 0; shipping discount applied at order creation
      return 0;

    default:
      return 0;
  }
}

// ── Cart data ─────────────────────────────────────────────────────────────────

export type CartData = Awaited<ReturnType<typeof getCartData>>;

/**
 * Load the current user's cart:
 *  - Enriches each item with unitCents and lineTotalCents
 *  - Filters out items whose product/variant is now inactive
 *  - Applies the saved coupon (from cart_sessions) and computes totals
 */
export async function getCartData(userId: string) {
  const [rawItems, cartSession] = await prisma.$transaction([
    prisma.cartItem.findMany({
      where: { userId },
      orderBy: { addedAt: "asc" },
      include: {
        product: {
          select: {
            id: true,
            slug: true,
            name: true,
            imageUrls: true,
            basePriceCents: true,
            currency: true,
            isActive: true
          }
        },
        variant: {
          select: {
            id: true,
            name: true,
            options: true,
            priceCents: true,
            stock: true,
            imageUrl: true,
            isActive: true
          }
        }
      }
    }),
    prisma.cartSession.findUnique({ where: { userId } })
  ]);

  // Enrich and filter items
  const items = rawItems
    .filter((item) => item.product.isActive && (item.variant === null || item.variant.isActive))
    .map((item) => {
      const unitCents = item.variant?.priceCents ?? item.product.basePriceCents;
      return {
        ...item,
        unitCents,
        lineTotalCents: unitCents * item.quantity
      };
    });

  const subtotalCents = items.reduce((s, i) => s + i.lineTotalCents, 0);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  // Apply coupon if one is saved
  let appliedCoupon: Coupon | null = null;
  let discountCents = 0;
  let couponError: string | null = null;

  if (cartSession?.couponCode) {
    try {
      const result = await applyCouponToCart(cartSession.couponCode, subtotalCents);
      appliedCoupon = result.coupon;
      discountCents = result.discountCents;
    } catch (err) {
      couponError = (err as Error).message;
    }
  }

  return {
    items,
    coupon: appliedCoupon
      ? {
          code: appliedCoupon.code,
          description: appliedCoupon.description,
          discountType: appliedCoupon.discountType,
          discountValue: Number(appliedCoupon.discountValue)
        }
      : null,
    couponError,
    itemCount,
    subtotalCents,
    discountCents,
    totalCents: Math.max(0, subtotalCents - discountCents)
  };
}
