// ─────────────────────────────────────────────
// Enums (mirror Prisma enums for client-side use)
// ─────────────────────────────────────────────

export type UserRole = "CUSTOMER" | "ADMIN";
export type AddressType = "SHIPPING" | "BILLING";
export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";
export type PaymentStatus =
  | "UNPAID"
  | "PAID"
  | "PARTIALLY_REFUNDED"
  | "FULLY_REFUNDED";
export type DiscountType = "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
export type PromotionType = "BANNER" | "FLASH_SALE" | "BUNDLE" | "SEASONAL";
export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";
export type BlogStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

// ─────────────────────────────────────────────
// Core entities
// ─────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  emailVerified: Date | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserAddress {
  id: string;
  userId: string;
  type: AddressType;
  firstName: string;
  lastName: string;
  company: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  parentId: string | null;
  slug: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  children?: Category[];
}

export interface Product {
  id: string;
  categoryId: string | null;
  slug: string;
  name: string;
  description: string | null;
  shortDesc: string | null;
  basePriceCents: number;
  currency: string;
  imageUrls: string[];
  sku: string | null;
  weight: number | null;
  metaTitle: string | null;
  metaDescription: string | null;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  options: Record<string, string>;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CartItem {
  id: string;
  userId: string;
  productId: string;
  variantId: string | null;
  quantity: number;
  addedAt: Date;
  updatedAt: Date;
  product?: Product;
  variant?: ProductVariant | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  addressId: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  couponId: string | null;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  currency: string;
  notes: string | null;
  shippedAt: Date | null;
  deliveredAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items?: OrderItem[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  variantId: string | null;
  productName: string;
  variantName: string | null;
  sku: string | null;
  quantity: number;
  unitCents: number;
  totalCents: number;
  imageUrl: string | null;
  createdAt: Date;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discountType: DiscountType;
  discountValue: number;
  minOrderCents: number | null;
  maxUsesTotal: number | null;
  maxUsesPerUser: number;
  usedCount: number;
  isActive: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Promotion {
  id: string;
  type: PromotionType;
  title: string;
  description: string | null;
  bannerUrl: string | null;
  linkUrl: string | null;
  discountType: DiscountType | null;
  discountValue: number | null;
  isActive: boolean;
  startsAt: Date | null;
  expiresAt: Date | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Review {
  id: string;
  userId: string;
  productId: string;
  orderId: string | null;
  rating: number;
  title: string | null;
  body: string | null;
  imageUrls: string[];
  isVerified: boolean;
  status: ReviewStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string;
  coverImageUrl: string | null;
  authorName: string | null;
  tags: string[];
  status: BlogStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// ─────────────────────────────────────────────
// API response helpers
// ─────────────────────────────────────────────

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export interface ApiResponse<T = unknown> {
  data?: T;
  error?: string;
  message?: string;
}
