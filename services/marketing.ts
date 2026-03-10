import { DiscountType, PromotionRuleType, type Coupon, type Promotion } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ── Custom errors ─────────────────────────────────────────────────────────────

export class MarketingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MarketingError";
  }
}

// ── Shared types ──────────────────────────────────────────────────────────────

export interface CartLineItem {
  productId: string;
  quantity: number;
  unitCents: number;
  lineTotalCents: number;
}

export interface CartContext {
  userId: string;
  subtotalCents: number;
  items: CartLineItem[];
}

export interface DiscountResult {
  couponDiscountCents: number;
  promotionDiscountCents: number;
  totalDiscountCents: number;
  appliedCoupon: Pick<
    Coupon,
    "id" | "code" | "description" | "discountType" | "discountValue"
  > | null;
  appliedPromotions: Array<{
    id: string;
    title: string;
    discountCents: number;
  }>;
  errors: string[];
}

// ═══════════════════════════════════════════════════════════════════════════════
// COUPON – internal helpers
// ═══════════════════════════════════════════════════════════════════════════════

function computeCouponDiscount(coupon: Coupon, subtotalCents: number): number {
  const value = Number(coupon.discountValue);

  switch (coupon.discountType) {
    case DiscountType.PERCENTAGE: {
      const raw = Math.floor((subtotalCents * value) / 100);
      return coupon.maxDiscountCents !== null
        ? Math.min(raw, coupon.maxDiscountCents)
        : raw;
    }
    case DiscountType.FIXED_AMOUNT:
      return Math.min(subtotalCents, Math.round(value * 100));
    case DiscountType.FREE_SHIPPING:
      return 0; // shipping discount applied at order level
    default:
      return 0;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// COUPON – CRUD
// ═══════════════════════════════════════════════════════════════════════════════

export interface ListCouponsParams {
  page?: number;
  pageSize?: number;
  isActive?: boolean;
  search?: string;
}

export async function listCoupons(params: ListCouponsParams = {}) {
  const { page = 1, pageSize = 20, isActive, search } = params;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(isActive !== undefined ? { isActive } : {}),
    ...(search
      ? {
          OR: [
            { code: { contains: search, mode: "insensitive" as const } },
            { description: { contains: search, mode: "insensitive" as const } }
          ]
        }
      : {})
  };

  const [coupons, total] = await Promise.all([
    prisma.coupon.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
      include: {
        _count: { select: { usages: true } }
      }
    }),
    prisma.coupon.count({ where })
  ]);

  return { coupons, total, page, pageSize };
}

export async function getCouponById(id: string) {
  const coupon = await prisma.coupon.findUnique({
    where: { id },
    include: {
      usages: {
        orderBy: { usedAt: "desc" },
        take: 50,
        include: {
          user: { select: { id: true, email: true, name: true } }
        }
      },
      _count: { select: { usages: true } }
    }
  });
  if (!coupon) throw new MarketingError("優惠券不存在。");
  return coupon;
}

export interface CreateCouponData {
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  maxDiscountCents?: number;
  minOrderCents?: number;
  applicableProductIds?: string[];
  maxUsesTotal?: number;
  maxUsesPerUser?: number;
  isActive?: boolean;
  startsAt?: Date;
  expiresAt?: Date;
}

export async function createCoupon(data: CreateCouponData) {
  const code = data.code.trim().toUpperCase();

  const existing = await prisma.coupon.findUnique({ where: { code } });
  if (existing) throw new MarketingError(`優惠碼 ${code} 已存在。`);

  return prisma.coupon.create({
    data: {
      code,
      description: data.description,
      discountType: data.discountType,
      discountValue: data.discountValue,
      maxDiscountCents: data.maxDiscountCents ?? null,
      minOrderCents: data.minOrderCents ?? null,
      applicableProductIds: data.applicableProductIds ?? [],
      maxUsesTotal: data.maxUsesTotal ?? null,
      maxUsesPerUser: data.maxUsesPerUser ?? 1,
      isActive: data.isActive ?? true,
      startsAt: data.startsAt ?? null,
      expiresAt: data.expiresAt ?? null
    }
  });
}

export type UpdateCouponData = Partial<CreateCouponData>;

export async function updateCoupon(id: string, data: UpdateCouponData) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) throw new MarketingError("優惠券不存在。");

  const code = data.code ? data.code.trim().toUpperCase() : undefined;

  if (code && code !== existing.code) {
    const conflict = await prisma.coupon.findUnique({ where: { code } });
    if (conflict) throw new MarketingError(`優惠碼 ${code} 已存在。`);
  }

  return prisma.coupon.update({
    where: { id },
    data: {
      ...(code !== undefined ? { code } : {}),
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.discountType !== undefined ? { discountType: data.discountType } : {}),
      ...(data.discountValue !== undefined ? { discountValue: data.discountValue } : {}),
      ...(data.maxDiscountCents !== undefined ? { maxDiscountCents: data.maxDiscountCents } : {}),
      ...(data.minOrderCents !== undefined ? { minOrderCents: data.minOrderCents } : {}),
      ...(data.applicableProductIds !== undefined
        ? { applicableProductIds: data.applicableProductIds }
        : {}),
      ...(data.maxUsesTotal !== undefined ? { maxUsesTotal: data.maxUsesTotal } : {}),
      ...(data.maxUsesPerUser !== undefined ? { maxUsesPerUser: data.maxUsesPerUser } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.startsAt !== undefined ? { startsAt: data.startsAt } : {}),
      ...(data.expiresAt !== undefined ? { expiresAt: data.expiresAt } : {})
    }
  });
}

/** Permanently delete a coupon (only if never used). Otherwise, deactivate it. */
export async function deleteCoupon(id: string) {
  const coupon = await prisma.coupon.findUnique({
    where: { id },
    include: { _count: { select: { usages: true } } }
  });
  if (!coupon) throw new MarketingError("優惠券不存在。");

  if (coupon._count.usages > 0) {
    // Has usage history – deactivate only
    return prisma.coupon.update({ where: { id }, data: { isActive: false } });
  }
  return prisma.coupon.delete({ where: { id } });
}

// ── Validation & recording ────────────────────────────────────────────────────

/**
 * Validate a coupon code for a specific user + cart.
 * Checks: active, date range, total usage limit, per-user limit,
 *         minimum order amount, applicable products.
 *
 * Returns the coupon + discountCents on success; throws MarketingError otherwise.
 */
export async function validateCouponForUser(
  code: string,
  userId: string,
  cart: CartContext
): Promise<{ coupon: Coupon; discountCents: number }> {
  const coupon = await prisma.coupon.findUnique({
    where: { code: code.trim().toUpperCase() }
  });

  if (!coupon || !coupon.isActive) {
    throw new MarketingError("優惠碼不存在或已停用。");
  }

  const now = new Date();
  if (coupon.startsAt && now < coupon.startsAt) {
    throw new MarketingError("此優惠碼尚未開始。");
  }
  if (coupon.expiresAt && now > coupon.expiresAt) {
    throw new MarketingError("此優惠碼已過期。");
  }
  if (coupon.maxUsesTotal !== null && coupon.usedCount >= coupon.maxUsesTotal) {
    throw new MarketingError("此優惠碼已達使用上限。");
  }

  // Per-user usage check
  const userUsageCount = await prisma.couponUsage.count({
    where: { couponId: coupon.id, userId }
  });
  if (userUsageCount >= coupon.maxUsesPerUser) {
    throw new MarketingError("您已達此優惠碼的個人使用上限。");
  }

  // Applicable products restriction
  let eligibleSubtotal = cart.subtotalCents;
  if (coupon.applicableProductIds.length > 0) {
    const eligibleItems = cart.items.filter((item) =>
      coupon.applicableProductIds.includes(item.productId)
    );
    if (eligibleItems.length === 0) {
      throw new MarketingError("購物車中無此優惠碼適用的商品。");
    }
    eligibleSubtotal = eligibleItems.reduce((s, i) => s + i.lineTotalCents, 0);
  }

  if (coupon.minOrderCents !== null && eligibleSubtotal < coupon.minOrderCents) {
    const min = (coupon.minOrderCents / 100).toFixed(0);
    throw new MarketingError(`使用此優惠碼的最低消費金額為 $${min}。`);
  }

  const discountCents = computeCouponDiscount(coupon, eligibleSubtotal);
  return { coupon, discountCents };
}

/**
 * Record coupon usage after a successful order.
 * Increments the coupon's usedCount in the same transaction.
 */
export async function recordCouponUsage(
  couponId: string,
  userId: string,
  orderId: string
) {
  await prisma.$transaction([
    prisma.couponUsage.create({ data: { couponId, userId, orderId } }),
    prisma.coupon.update({
      where: { id: couponId },
      data: { usedCount: { increment: 1 } }
    })
  ]);
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROMOTION – CRUD
// ═══════════════════════════════════════════════════════════════════════════════

export interface PromotionRuleInput {
  type: PromotionRuleType;
  params: Record<string, unknown>;
}

export interface CreatePromotionData {
  type: string;
  title: string;
  description?: string;
  bannerUrl?: string;
  linkUrl?: string;
  discountType?: DiscountType;
  discountValue?: number;
  maxDiscountCents?: number;
  minOrderCents?: number;
  minQuantity?: number;
  stackable?: boolean;
  isActive?: boolean;
  startsAt?: Date;
  expiresAt?: Date;
  sortOrder?: number;
  productIds?: string[];
  rules?: PromotionRuleInput[];
}

export interface ListPromotionsParams {
  page?: number;
  pageSize?: number;
  isActive?: boolean;
  type?: string;
}

export async function listPromotions(params: ListPromotionsParams = {}) {
  const { page = 1, pageSize = 20, isActive, type } = params;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(isActive !== undefined ? { isActive } : {}),
    ...(type ? { type: type as Promotion["type"] } : {})
  };

  const [promotions, total] = await Promise.all([
    prisma.promotion.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip,
      take: pageSize,
      include: {
        rules: true,
        _count: { select: { products: true } }
      }
    }),
    prisma.promotion.count({ where })
  ]);

  return { promotions, total, page, pageSize };
}

export async function getPromotionById(id: string) {
  const promotion = await prisma.promotion.findUnique({
    where: { id },
    include: {
      rules: true,
      products: { include: { product: { select: { id: true, name: true, slug: true } } } }
    }
  });
  if (!promotion) throw new MarketingError("行銷活動不存在。");
  return promotion;
}

export async function createPromotion(data: CreatePromotionData) {
  const { productIds = [], rules = [], ...rest } = data;

  return prisma.promotion.create({
    data: {
      type: rest.type as Promotion["type"],
      title: rest.title,
      description: rest.description ?? null,
      bannerUrl: rest.bannerUrl ?? null,
      linkUrl: rest.linkUrl ?? null,
      discountType: rest.discountType ?? null,
      discountValue: rest.discountValue ?? null,
      maxDiscountCents: rest.maxDiscountCents ?? null,
      minOrderCents: rest.minOrderCents ?? null,
      minQuantity: rest.minQuantity ?? null,
      stackable: rest.stackable ?? false,
      isActive: rest.isActive ?? true,
      startsAt: rest.startsAt ?? null,
      expiresAt: rest.expiresAt ?? null,
      sortOrder: rest.sortOrder ?? 0,
      products: {
        create: productIds.map((pid) => ({ productId: pid }))
      },
      rules: {
        create: rules.map((r) => ({
          type: r.type,
          params: r.params as import("@prisma/client").Prisma.InputJsonValue
        }))
      }
    },
    include: { rules: true, _count: { select: { products: true } } }
  });
}

export type UpdatePromotionData = Partial<CreatePromotionData>;

export async function updatePromotion(id: string, data: UpdatePromotionData) {
  const existing = await prisma.promotion.findUnique({ where: { id } });
  if (!existing) throw new MarketingError("行銷活動不存在。");

  const { productIds, rules, ...rest } = data;

  return prisma.$transaction(async (tx) => {
    // Replace rules if provided
    if (rules !== undefined) {
      await tx.promotionRule.deleteMany({ where: { promotionId: id } });
    }
    // Replace products if provided
    if (productIds !== undefined) {
      await tx.promotionProduct.deleteMany({ where: { promotionId: id } });
    }

    return tx.promotion.update({
      where: { id },
      data: {
        ...(rest.type !== undefined ? { type: rest.type as Promotion["type"] } : {}),
        ...(rest.title !== undefined ? { title: rest.title } : {}),
        ...(rest.description !== undefined ? { description: rest.description } : {}),
        ...(rest.bannerUrl !== undefined ? { bannerUrl: rest.bannerUrl } : {}),
        ...(rest.linkUrl !== undefined ? { linkUrl: rest.linkUrl } : {}),
        ...(rest.discountType !== undefined ? { discountType: rest.discountType } : {}),
        ...(rest.discountValue !== undefined ? { discountValue: rest.discountValue } : {}),
        ...(rest.maxDiscountCents !== undefined
          ? { maxDiscountCents: rest.maxDiscountCents }
          : {}),
        ...(rest.minOrderCents !== undefined ? { minOrderCents: rest.minOrderCents } : {}),
        ...(rest.minQuantity !== undefined ? { minQuantity: rest.minQuantity } : {}),
        ...(rest.stackable !== undefined ? { stackable: rest.stackable } : {}),
        ...(rest.isActive !== undefined ? { isActive: rest.isActive } : {}),
        ...(rest.startsAt !== undefined ? { startsAt: rest.startsAt } : {}),
        ...(rest.expiresAt !== undefined ? { expiresAt: rest.expiresAt } : {}),
        ...(rest.sortOrder !== undefined ? { sortOrder: rest.sortOrder } : {}),
        ...(rules !== undefined
          ? {
              rules: {
                create: rules.map((r) => ({
                  type: r.type,
                  params: r.params as import("@prisma/client").Prisma.InputJsonValue
                }))
              }
            }
          : {}),
        ...(productIds !== undefined
          ? { products: { create: productIds.map((pid) => ({ productId: pid })) } }
          : {})
      },
      include: { rules: true, _count: { select: { products: true } } }
    });
  });
}

export async function deletePromotion(id: string) {
  const existing = await prisma.promotion.findUnique({ where: { id } });
  if (!existing) throw new MarketingError("行銷活動不存在。");
  // Soft delete – deactivate
  return prisma.promotion.update({ where: { id }, data: { isActive: false } });
}

// ═══════════════════════════════════════════════════════════════════════════════
// PROMOTION – rule evaluation
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Check whether a promotion's ALL rules pass for the given cart.
 */
async function evaluatePromotionRules(
  promotion: Awaited<ReturnType<typeof getPromotionById>>,
  cart: CartContext,
  userId: string
): Promise<boolean> {
  const totalQty = cart.items.reduce((s, i) => s + i.quantity, 0);

  // Fast-path: basic minOrderCents / minQuantity on the promotion itself
  if (promotion.minOrderCents !== null && cart.subtotalCents < promotion.minOrderCents) {
    return false;
  }
  if (promotion.minQuantity !== null && totalQty < promotion.minQuantity) {
    return false;
  }

  // Check date range
  const now = new Date();
  if (promotion.startsAt && now < promotion.startsAt) return false;
  if (promotion.expiresAt && now > promotion.expiresAt) return false;

  for (const rule of promotion.rules) {
    const p = rule.params as Record<string, unknown>;

    switch (rule.type) {
      case PromotionRuleType.MIN_ORDER_AMOUNT: {
        const minCents = Number(p.minCents ?? 0);
        if (cart.subtotalCents < minCents) return false;
        break;
      }

      case PromotionRuleType.MIN_QUANTITY: {
        const minQty = Number(p.minQty ?? 0);
        if (totalQty < minQty) return false;
        break;
      }

      case PromotionRuleType.SPECIFIC_PRODUCTS: {
        const productIds = (p.productIds as string[]) ?? [];
        const hasProduct = cart.items.some((i) => productIds.includes(i.productId));
        if (!hasProduct) return false;
        break;
      }

      case PromotionRuleType.BUY_X_GET_Y: {
        const buyQty = Number(p.buyQty ?? 1);
        const applicableIds = (p.productIds as string[] | undefined) ?? null;
        const relevantItems = applicableIds
          ? cart.items.filter((i) => applicableIds.includes(i.productId))
          : cart.items;
        const relevantQty = relevantItems.reduce((s, i) => s + i.quantity, 0);
        if (relevantQty < buyQty) return false;
        break;
      }

      case PromotionRuleType.FIRST_ORDER: {
        const orderCount = await prisma.order.count({ where: { userId } });
        if (orderCount > 0) return false;
        break;
      }
    }
  }

  return true;
}

/**
 * Calculate discount amount for a single promotion against the cart.
 */
function computePromotionDiscount(
  promotion: Awaited<ReturnType<typeof getPromotionById>>,
  cart: CartContext
): number {
  if (!promotion.discountType || promotion.discountValue === null) return 0;

  const value = Number(promotion.discountValue);
  const productIds = promotion.products.map((p) => p.productId);

  // Determine the subtotal the discount applies to
  let base = cart.subtotalCents;
  if (productIds.length > 0) {
    base = cart.items
      .filter((i) => productIds.includes(i.productId))
      .reduce((s, i) => s + i.lineTotalCents, 0);
  }

  // BUY_X_GET_Y – compute free item value separately
  const buyXGetYRule = promotion.rules.find((r) => r.type === PromotionRuleType.BUY_X_GET_Y);
  if (buyXGetYRule) {
    const p = buyXGetYRule.params as Record<string, unknown>;
    const buyQty = Number(p.buyQty ?? 1);
    const getQty = Number(p.getQty ?? 1);
    const discountPct = Number(p.discountPct ?? 100);
    const relevantIds = (p.productIds as string[] | undefined) ?? null;

    const relevantItems = (relevantIds
      ? cart.items.filter((i) => relevantIds.includes(i.productId))
      : cart.items
    ).sort((a, b) => a.unitCents - b.unitCents); // cheapest first → most generous for buyer

    const totalRelevantQty = relevantItems.reduce((s, i) => s + i.quantity, 0);
    const sets = Math.floor(totalRelevantQty / buyQty);
    if (sets === 0) return 0;

    const freeQty = sets * getQty;
    let remaining = freeQty;
    let freeValue = 0;

    for (const item of relevantItems) {
      const taken = Math.min(remaining, item.quantity);
      freeValue += taken * item.unitCents;
      remaining -= taken;
      if (remaining <= 0) break;
    }

    return Math.floor(freeValue * (discountPct / 100));
  }

  switch (promotion.discountType) {
    case DiscountType.PERCENTAGE: {
      const raw = Math.floor((base * value) / 100);
      return promotion.maxDiscountCents !== null ? Math.min(raw, promotion.maxDiscountCents) : raw;
    }
    case DiscountType.FIXED_AMOUNT:
      return Math.min(base, Math.round(value * 100));
    case DiscountType.FREE_SHIPPING:
      return 0;
    default:
      return 0;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// FULL CART DISCOUNT CALCULATION
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Calculate all applicable discounts for a cart.
 * Evaluates active promotions first, then applies the coupon.
 * Non-stackable promotions block coupon application.
 */
export async function calculateCartDiscounts(
  cart: CartContext,
  couponCode?: string
): Promise<DiscountResult> {
  const result: DiscountResult = {
    couponDiscountCents: 0,
    promotionDiscountCents: 0,
    totalDiscountCents: 0,
    appliedCoupon: null,
    appliedPromotions: [],
    errors: []
  };

  // ── Step 1: evaluate active promotions ───────────────────────────────────
  const activePromotions = await prisma.promotion.findMany({
    where: { isActive: true },
    include: {
      rules: true,
      products: { select: { productId: true } }
    }
  });

  let hasNonStackable = false;

  for (const promo of activePromotions) {
    const passes = await evaluatePromotionRules(
      promo as unknown as Awaited<ReturnType<typeof getPromotionById>>,
      cart,
      cart.userId
    );
    if (!passes) continue;

    const discountCents = computePromotionDiscount(
      promo as unknown as Awaited<ReturnType<typeof getPromotionById>>,
      cart
    );
    if (discountCents <= 0) continue;

    result.appliedPromotions.push({ id: promo.id, title: promo.title, discountCents });
    result.promotionDiscountCents += discountCents;

    if (!promo.stackable) hasNonStackable = true;
  }

  // ── Step 2: apply coupon (blocked if a non-stackable promotion applied) ──
  if (couponCode) {
    if (hasNonStackable) {
      result.errors.push("目前活動優惠不可與優惠碼同時使用。");
    } else {
      try {
        const { coupon, discountCents } = await validateCouponForUser(
          couponCode,
          cart.userId,
          cart
        );
        result.appliedCoupon = {
          id: coupon.id,
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue
        };
        result.couponDiscountCents = discountCents;
      } catch (err) {
        result.errors.push((err as Error).message);
      }
    }
  }

  result.totalDiscountCents = result.promotionDiscountCents + result.couponDiscountCents;
  return result;
}

// ── Public promotions for storefront ─────────────────────────────────────────

export async function getActivePromotions() {
  return prisma.promotion.findMany({
    where: {
      isActive: true,
      OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }],
      AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] }]
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      type: true,
      title: true,
      description: true,
      bannerUrl: true,
      linkUrl: true,
      discountType: true,
      discountValue: true,
      startsAt: true,
      expiresAt: true,
      sortOrder: true,
      products: {
        select: { product: { select: { id: true, name: true, slug: true } } }
      }
    }
  });
}
