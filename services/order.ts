import { prisma } from "@/lib/prisma";
import { getCartData } from "@/services/cart";
import { generateOrderNumber } from "@/utils/order-number";

// ── Custom error ──────────────────────────────────────────────────────────────

export class OrderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OrderError";
  }
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface CreateOrderOptions {
  addressId?: string;
  notes?: string;
  shippingCents?: number;  // default 0
  taxRatePercent?: number; // default 0  (e.g. 5 = 5%)
}

// ─────────────────────────────────────────────────────────────────────────────
// createOrderFromCart
//
//  Validates the cart, locks in prices, deducts stock, increments coupon
//  usage, clears the cart – all inside a single DB transaction.
// ─────────────────────────────────────────────────────────────────────────────

export async function createOrderFromCart(userId: string, options: CreateOrderOptions = {}) {
  const { addressId, notes, shippingCents = 0, taxRatePercent = 0 } = options;

  // ── 1. Validate coupon + get discount (uses cart session) ─────────────────
  const cart = await getCartData(userId);

  if (cart.items.length === 0) {
    throw new OrderError("Your cart is empty.");
  }

  // ── 2. Validate shipping address ──────────────────────────────────────────
  if (addressId) {
    const address = await prisma.userAddress.findFirst({
      where: { id: addressId, userId },
      select: { id: true }
    });
    if (!address) throw new OrderError("Address not found or does not belong to you.");
  }

  // ── 3. Re-fetch cart items with full details (price, stock, sku) ──────────
  const rawItems = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { addedAt: "asc" },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          imageUrls: true,
          basePriceCents: true,
          currency: true,
          sku: true,
          isActive: true
        }
      },
      variant: {
        select: {
          id: true,
          sku: true,
          name: true,
          priceCents: true,
          stock: true,
          imageUrl: true,
          isActive: true
        }
      }
    }
  });

  // ── 4. Stock + availability validation ───────────────────────────────────
  for (const item of rawItems) {
    if (!item.product.isActive) {
      throw new OrderError(`"${item.product.name}" is no longer available.`);
    }
    if (item.variant) {
      if (!item.variant.isActive) {
        throw new OrderError(`A selected variant of "${item.product.name}" is unavailable.`);
      }
      if (item.variant.stock < item.quantity) {
        throw new OrderError(
          `"${item.product.name}" only has ${item.variant.stock} unit(s) in stock.`
        );
      }
    }
  }

  // ── 5. Calculate totals ──────────────────────────────────────────────────
  const subtotalCents = rawItems.reduce((sum, item) => {
    const unitCents = item.variant?.priceCents ?? item.product.basePriceCents;
    return sum + unitCents * item.quantity;
  }, 0);

  const discountCents = cart.discountCents;
  const taxableCents = Math.max(0, subtotalCents - discountCents);
  const taxCents = Math.floor((taxableCents * taxRatePercent) / 100);
  const totalCents = taxableCents + shippingCents + taxCents;
  const currency = rawItems[0]?.product.currency ?? "USD";

  // ── 6. Transaction: create order, deduct stock, clear cart ───────────────
  const order = await prisma.$transaction(async (tx) => {
    // Resolve coupon ID
    let couponId: string | null = null;
    if (cart.coupon) {
      const coupon = await tx.coupon.findUnique({
        where: { code: cart.coupon.code },
        select: { id: true }
      });
      couponId = coupon?.id ?? null;
    }

    // Create order + order_items
    const newOrder = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        addressId: addressId ?? null,
        couponId,
        status: "PENDING",
        paymentStatus: "UNPAID",
        subtotalCents,
        discountCents,
        shippingCents,
        taxCents,
        totalCents,
        currency,
        notes: notes ?? null,
        items: {
          create: rawItems.map((item) => {
            const unitCents = item.variant?.priceCents ?? item.product.basePriceCents;
            return {
              productId: item.productId,
              variantId: item.variantId ?? null,
              productName: item.product.name,
              variantName: item.variant?.name ?? null,
              sku: item.variant?.sku ?? item.product.sku ?? null,
              quantity: item.quantity,
              unitCents,
              totalCents: unitCents * item.quantity,
              imageUrl: item.variant?.imageUrl ?? (item.product.imageUrls[0] ?? null)
            };
          })
        }
      },
      include: {
        items: true,
        address: {
          select: {
            firstName: true,
            lastName: true,
            addressLine1: true,
            addressLine2: true,
            city: true,
            state: true,
            postalCode: true,
            country: true,
            phone: true
          }
        },
        coupon: {
          select: { code: true, discountType: true, discountValue: true, description: true }
        }
      }
    });

    // Atomic stock deduction (guard against overselling)
    for (const item of rawItems) {
      if (item.variantId) {
        try {
          await tx.productVariant.update({
            where: { id: item.variantId, stock: { gte: item.quantity } },
            data: { stock: { decrement: item.quantity } }
          });
        } catch {
          throw new OrderError(
            `Stock for "${item.product.name}" changed during checkout. Please try again.`
          );
        }
      }
    }

    // Increment coupon usage
    if (couponId) {
      await tx.coupon.update({
        where: { id: couponId },
        data: { usedCount: { increment: 1 } }
      });
    }

    // Clear cart
    await tx.cartItem.deleteMany({ where: { userId } });
    await tx.cartSession.updateMany({
      where: { userId },
      data: { couponCode: null }
    });

    return newOrder;
  });

  return order;
}

// ─────────────────────────────────────────────────────────────────────────────
// cancelOrReturnOrder
//
//  PENDING / CONFIRMED / PROCESSING → CANCELLED  (restores stock)
//  DELIVERED                        → REFUNDED   (return flow)
// ─────────────────────────────────────────────────────────────────────────────

export async function cancelOrReturnOrder(orderId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: { select: { id: true, variantId: true, quantity: true, productName: true } }
    }
  });

  if (!order) throw new OrderError("Order not found.");

  const CANCELLABLE: string[] = ["PENDING", "CONFIRMED", "PROCESSING"];
  const RETURNABLE: string[] = ["DELIVERED"];

  if (order.status === "CANCELLED") throw new OrderError("This order is already cancelled.");
  if (order.status === "REFUNDED") throw new OrderError("This order is already refunded.");

  if (!CANCELLABLE.includes(order.status) && !RETURNABLE.includes(order.status)) {
    throw new OrderError(
      `Cannot cancel or return an order with status "${order.status}". Please contact support.`
    );
  }

  const newStatus = RETURNABLE.includes(order.status) ? "REFUNDED" : "CANCELLED";
  const action = newStatus === "CANCELLED" ? "cancelled" : "return_requested";

  await prisma.$transaction(async (tx) => {
    // Update order status
    await tx.order.update({
      where: { id: orderId },
      data: { status: newStatus }
    });

    // Restore stock for each variant
    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } }
        });
      }
    }

    // Decrement coupon usage if coupon was applied
    if (order.couponId) {
      await tx.coupon.update({
        where: { id: order.couponId },
        data: { usedCount: { decrement: 1 } }
      });
    }
  });

  const updated = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      address: {
        select: {
          firstName: true,
          lastName: true,
          addressLine1: true,
          city: true,
          country: true,
          postalCode: true
        }
      }
    }
  });

  return { order: updated, action };
}
