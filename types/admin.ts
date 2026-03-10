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
export type BackorderMode = "DENY" | "NOTIFY" | "ALLOW";
export type BarcodeType = "GTIN" | "UPC" | "ISBN" | "EAN" | "OTHER";
export type BulkDiscountType = "PERCENTAGE" | "FIXED_AMOUNT";

export interface BulkDiscount {
  id?: string;
  minQty: number;
  discountType: BulkDiscountType;
  discountValue: number;
  label?: string;
  isActive: boolean;
}

export interface Category {
  id: string;
  slug: string;
  name: string;
  parentId?: string;
  sortOrder?: number;
  children?: Category[];
  isActive: boolean;
}

export interface ProductVariant {
  id: string;
  sku: string;
  attributes: Record<string, string>; // e.g. { color: "黑色", size: "M" }
  price: number;
  stock: number;
  weight?: number;
  // Inventory overrides
  backorderMode?: BackorderMode;
  lowStockThreshold?: number;
  safetyStock?: number;
  // Barcode
  barcodeType?: BarcodeType;
  barcodeValue?: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  category: string;
  categoryId?: string;
  brand?: string;
  status: ProductStatus;
  price: number;           // basePriceCents
  originalPrice?: number;
  currency: string;        // "TWD"
  sku?: string;            // simple SKU (no variants)
  stock: number;
  isFeatured: boolean;
  tags: string[];
  // Barcode
  barcodeType?: BarcodeType;
  barcodeValue?: string;
  // Inventory settings
  backorderMode: BackorderMode;
  lowStockThreshold: number;
  safetyStock: number;
  // Purchase limits
  maxQtyPerOrder?: number;
  // Preorder
  isPreorder: boolean;
  preorderNote?: string;
  // Bulk discounts
  bulkDiscounts: BulkDiscount[];
  // SEO
  metaTitle?: string;
  metaDescription?: string;
  images: string[];        // URLs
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

// ─── Shops / Multi-store ─────────────────────────────────────────────────────
export type ShopType = "kol" | "b2b" | "flash" | "private";
export type ShopStatus = "active" | "scheduled" | "inactive";

export interface ShopProduct {
  productId: string;
  productName: string;
  imageUrl?: string;
  variantLabel?: string;
  originalPrice: number;
  shopPrice: number;
  enabled: boolean;
}

export interface Shop {
  id: string;
  name: string;
  slug: string;
  description?: string;
  type: ShopType;
  status: ShopStatus;
  password?: string;
  reportPassword?: string;
  kolName?: string;
  startAt?: string;
  endAt?: string;
  products: ShopProduct[];
  orderCount: number;
  gmv: number;
  createdAt: string;
  updatedAt: string;
}

export interface ShopReportOrder {
  orderNo: string;
  memberName: string;
  items: string;
  total: number;
  status: "preparing" | "shipped" | "completed";
  createdAt: string;
}

export interface ShopDailySale {
  date: string;
  orders: number;
  revenue: number;
}

export interface ShopTopProduct {
  productName: string;
  quantity: number;
  revenue: number;
}

export interface ShopReportSummary {
  orderCount: number;
  gmv: number;
  avgOrderValue: number;
  dailySales: ShopDailySale[];
  topProducts: ShopTopProduct[];
  orders: ShopReportOrder[];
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

// ─── Member Tier ──────────────────────────────────────────────────────────────
export type TierBenefitType = "PERMANENT_DISCOUNT" | "PERIODIC_CASHBACK" | "NONE";
export type TierResetPeriodUnit = "MONTH" | "YEAR";
export type TierPeriodUnit = "MONTH" | "YEAR";

export interface MemberTier {
  id: string;
  code: string;
  name: string;
  color: string;
  sortOrder: number;
  isActive: boolean;
  description?: string;
  // Upgrade thresholds
  spendThresholdCents?: number;
  orderCountThreshold?: number;
  requireBoth: boolean;
  // Reset period
  resetPeriodValue?: number;
  resetPeriodUnit?: TierResetPeriodUnit;
  // Benefit
  benefitType: TierBenefitType;
  discountPct?: number;
  cashbackCents?: number;
  cashbackPeriodValue?: number;
  cashbackPeriodUnit?: TierPeriodUnit;
  benefitNote?: string;
  adminRule?: string;
  createdAt: string;
  updatedAt: string;
  userCount?: number;
}

// ─── Member (admin view of User) ─────────────────────────────────────────────
export type TierAssignMode = "AUTO" | "MANUAL";

export interface PointLedgerEntry {
  id: string;
  type: "EARN_ORDER" | "EARN_MANUAL" | "EARN_EVENT" | "REDEEM" | "DEDUCT_MANUAL" | "DEDUCT_EXPIRE" | "ADJUST";
  delta: number;
  balanceAfter: number;
  orderId?: string;
  note?: string;
  operatorId?: string;
  createdAt: string;
}

export interface MemberOrderSummary {
  id: string;
  orderNumber: string;
  totalCents: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

export interface Member {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  // Tier
  tierId?: string;
  tierName?: string;
  tierColor?: string;
  tierAssignMode: TierAssignMode;
  tierAssignedAt?: string;
  // Points
  pointBalance: number;
  pointLifetime: number;
  // Spending
  totalSpentCents: number;
  periodSpentCents: number;
  orderCount: number;
  lastOrderAt?: string;
  // Note
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

// ─── Admin Staff ──────────────────────────────────────────────────────────────
export interface AdminStaff {
  id: string;
  email: string;
  name?: string;
  role: string;
  permissions: string[];
  isActive: boolean;
  createdAt?: string;
}
