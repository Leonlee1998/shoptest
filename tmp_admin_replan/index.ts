// ─── Auth ────────────────────────────────────────────────────────────────────
export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: "ADMIN" | "EDITOR" | "VIEWER";
}

// ─── Pagination ───────────────────────────────────────────────────────────────
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  [key: string]: unknown;
}

// ─── Product ──────────────────────────────────────────────────────────────────
export type ProductStatus = "active" | "draft" | "inactive";

export interface ProductVariant {
  id: string;
  sku: string;
  attributes: Record<string, string>; // e.g. { color: "黑色", size: "M" }
  price: number;
  stock: number;
  weight?: number;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  category: string;
  brand?: string;
  status: ProductStatus;
  price: number;           // base / display price (cents or NT$)
  originalPrice?: number;
  currency: string;        // "TWD"
  sku?: string;            // simple SKU (no variants)
  stock?: number;
  isFeatured: boolean;
  metaTitle?: string;
  metaDescription?: string;
  images: string[];        // URLs
  tags: string[];
  variants: ProductVariant[];
  salesCount: number;
  createdAt: string;
  updatedAt: string;
}

// ─── Order ────────────────────────────────────────────────────────────────────
export type OrderStatus = "pending" | "preparing" | "shipped" | "completed" | "cancelled" | "refund_requested";
export type PaymentStatus = "pending" | "paid" | "refunded";
export type ShippingMethod = "home_delivery" | "seven_eleven" | "family_mart";

export interface OrderItem {
  productId: string;
  productName: string;
  variantLabel: string;  // e.g. "白色 M × 2"
  quantity: number;
  unitPrice: number;
  subtotal: number;
  imageUrl?: string;
}

export interface Order {
  id: string;
  orderNo: string;        // e.g. "ORD-20250308-0042"
  memberId: string;
  memberName: string;
  memberPhone: string;
  address: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  shippingMethod: ShippingMethod;
  trackingNo?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Inventory ────────────────────────────────────────────────────────────────
export type StockLevel = "critical" | "low" | "normal" | "abundant";

export interface InventoryItem {
  variantId: string;
  sku: string;
  productName: string;
  variantLabel: string;   // e.g. "黑色 XL"
  category: string;
  warehouse: string;
  stock: number;
  safetyStock: number;
  stockLevel: StockLevel;
  lastRestockedAt?: string;
}

// ─── Coupon ───────────────────────────────────────────────────────────────────
export type DiscountType = "percentage" | "fixed" | "free_shipping";
export type CouponStatus = "active" | "inactive" | "expired";

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;   // % or NT$
  minOrderAmount?: number;
  usageLimit?: number;     // null = unlimited
  usagePerUser?: number;
  usedCount: number;
  startAt?: string;
  endAt?: string;
  status: CouponStatus;
  applicableTo: "all" | "category" | "product";
  isNewMemberOnly: boolean;
  stackable: boolean;
  excludeSale: boolean;
  createdAt: string;
}

// ─── Promotion ────────────────────────────────────────────────────────────────
export type PromotionType = "site_wide" | "category" | "product" | "threshold" | "bundle" | "flash_sale";
export type PromotionStatus = "scheduled" | "active" | "paused" | "ended";

export interface Promotion {
  id: string;
  name: string;
  description?: string;
  type: PromotionType;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount?: number;
  status: PromotionStatus;
  startAt: string;
  endAt?: string;
  usedCount: number;
  targetCount?: number;    // goal for progress
  revenue: number;         // revenue driven
  showBanner: boolean;
  sendEmail: boolean;
  stackable: boolean;
  excludeSale: boolean;
  createdAt: string;
}

// ─── Blog ─────────────────────────────────────────────────────────────────────
export type PostStatus = "published" | "draft" | "scheduled";

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  coverImage?: string;
  category: string;
  tags: string[];
  author: string;
  status: PostStatus;
  publishedAt?: string;
  scheduledAt?: string;
  viewCount: number;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Banner ───────────────────────────────────────────────────────────────────
export type BannerPlacement = "home_carousel" | "category_women" | "category_men" | "category_accessories";
export type BannerStatus = "visible" | "hidden";

export interface Banner {
  id: string;
  name: string;
  imageUrl: string;
  linkUrl?: string;
  ctaText?: string;
  placement: BannerPlacement;
  sortOrder: number;
  status: BannerStatus;
  showFrom?: string;
  showUntil?: string;
  createdAt: string;
}

// ─── Static Page ──────────────────────────────────────────────────────────────
export interface StaticPage {
  id: string;
  title: string;
  slug: string;           // e.g. "returns"  → /pages/returns
  content: string;
  status: "published" | "draft";
  viewCount: number;
  metaTitle?: string;
  metaDescription?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
export interface DashboardStats {
  todayRevenue: number;
  todayRevenueChange: number;   // %
  todayOrders: number;
  todayOrdersChange: number;
  monthlyGMV: number;
  monthlyGMVChange: number;
  pendingShipments: number;
}

export interface SalesDataPoint {
  date: string;   // "03/02"
  revenue: number;
}

export interface OrderSourceDataPoint {
  label: string;
  value: number;  // %
}

export interface DashboardData {
  stats: DashboardStats;
  salesTrend: SalesDataPoint[];
  orderSources: OrderSourceDataPoint[];
  recentOrders: Order[];
  lowStockItems: InventoryItem[];
}
