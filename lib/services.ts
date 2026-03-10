import { apiClient, buildQuery } from "./api";
import type {
  Banner,
  BlogPost,
  BulkDiscount,
  Category,
  Coupon,
  DashboardData,
  InventoryItem,
  ListParams,
  Member,
  MemberTier,
  MemberOrderSummary,
  PointLedgerEntry,
  Order,
  PaginatedResponse,
  Product,
  Promotion,
  Shop,
  ShopProduct,
  ShopReportSummary,
  StaticPage
} from "@/types/admin";

function listFrom<T>(data: any, keys: string[]): T[] {
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key] as T[];
  }
  return [];
}

function totalFrom(data: any, fallback = 0) {
  return typeof data?.total === "number" ? data.total : fallback;
}

function mapProduct(raw: any): Product {
  return {
    id: String(raw.id),
    name: raw.name ?? "",
    slug: raw.slug ?? "",
    description: raw.description ?? "",
    shortDescription: raw.shortDesc ?? "",
    category: raw.category?.name ?? raw.category ?? "",
    categoryId: raw.categoryId ?? raw.category?.id ?? undefined,
    brand: raw.brand ?? "",
    status: raw.isActive ? "active" : "inactive",
    price: raw.basePriceCents ?? 0,
    originalPrice: raw.originalPriceCents ?? undefined,
    currency: raw.currency ?? "TWD",
    sku: raw.sku ?? undefined,
    stock: raw.stock ?? (Array.isArray(raw.variants) ? raw.variants.reduce((s: number, v: any) => s + (v.stock ?? 0), 0) : 0),
    isFeatured: Boolean(raw.isFeatured),
    tags: raw.tags ?? [],
    // Barcode
    barcodeType: raw.barcodeType ?? undefined,
    barcodeValue: raw.barcodeValue ?? "",
    // Inventory
    backorderMode: raw.backorderMode ?? "DENY",
    lowStockThreshold: raw.lowStockThreshold ?? 5,
    safetyStock: raw.safetyStock ?? 0,
    // Purchase limits
    maxQtyPerOrder: raw.maxQtyPerOrder ?? undefined,
    // Preorder
    isPreorder: Boolean(raw.isPreorder),
    preorderNote: raw.preorderNote ?? "",
    // Bulk discounts
    bulkDiscounts: (raw.bulkDiscounts ?? []).map((b: any) => ({
      id: b.id,
      minQty: b.minQty ?? 2,
      discountType: b.discountType ?? "PERCENTAGE",
      discountValue: Number(b.discountValue ?? 0),
      label: b.label ?? "",
      isActive: Boolean(b.isActive ?? true),
    })),
    metaTitle: raw.metaTitle ?? "",
    metaDescription: raw.metaDescription ?? "",
    images: raw.imageUrls ?? [],
    variants: (raw.variants ?? []).map((v: any) => ({
      id: String(v.id),
      sku: v.sku ?? "",
      attributes: v.options ?? {},
      price: v.priceCents ?? 0,
      stock: v.stock ?? 0,
      weight: v.weight ?? undefined,
      backorderMode: v.backorderMode ?? undefined,
      lowStockThreshold: v.lowStockThreshold ?? undefined,
      safetyStock: v.safetyStock ?? undefined,
      barcodeType: v.barcodeType ?? undefined,
      barcodeValue: v.barcodeValue ?? undefined,
    })),
    salesCount: raw.salesCount ?? 0,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString()
  };
}

const ORDER_STATUS_MAP: Record<string, Order["status"]> = {
  PENDING: "pending",
  CONFIRMED: "preparing",
  PROCESSING: "preparing",
  SHIPPED: "shipped",
  DELIVERED: "completed",
  CANCELLED: "cancelled",
  REFUNDED: "refund_requested"
};

const ORDER_STATUS_TO_API: Record<Order["status"], string> = {
  pending: "PENDING",
  preparing: "PROCESSING",
  shipped: "SHIPPED",
  completed: "DELIVERED",
  cancelled: "CANCELLED",
  refund_requested: "REFUNDED"
};

function mapOrder(raw: any): Order {
  return {
    id: String(raw.id),
    orderNo: raw.orderNumber ?? raw.orderNo ?? "",
    memberId: raw.userId ?? "",
    memberName: raw.user?.name ?? raw.user?.email ?? "顧客",
    memberPhone: raw.user?.phone ?? "",
    address: raw.address
      ? [raw.address.addressLine1, raw.address.addressLine2, raw.address.city].filter(Boolean).join(" ")
      : "",
    items: (raw.items ?? []).map((it: any) => ({
      productId: it.productId ?? "",
      productName: it.productName ?? "",
      variantLabel: it.variantName ? `${it.variantName} × ${it.quantity ?? 1}` : `× ${it.quantity ?? 1}`,
      quantity: it.quantity ?? 1,
      unitPrice: it.unitCents ?? 0,
      subtotal: it.totalCents ?? 0,
      imageUrl: it.imageUrl ?? undefined
    })),
    subtotal: raw.subtotalCents ?? 0,
    shippingFee: raw.shippingCents ?? 0,
    discount: raw.discountCents ?? 0,
    total: raw.totalCents ?? 0,
    status: ORDER_STATUS_MAP[raw.status] ?? "pending",
    paymentStatus: raw.paymentStatus === "PAID" ? "paid" : raw.paymentStatus === "FULLY_REFUNDED" ? "refunded" : "pending",
    paymentMethod: raw.paymentMethod ?? "信用卡",
    shippingMethod: "home_delivery",
    trackingNo: raw.shipment?.trackingCode ?? undefined,
    note: raw.notes ?? "",
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString()
  };
}

function mapInventory(raw: any): InventoryItem {
  const stock = raw.stock ?? 0;
  const safetyStock = raw.safetyStock ?? 5;
  const stockLevel: InventoryItem["stockLevel"] =
    stock <= 0 ? "critical" : stock <= safetyStock ? "low" : stock >= safetyStock * 3 ? "abundant" : "normal";

  return {
    variantId: String(raw.id ?? raw.variantId),
    sku: raw.sku ?? "",
    productName: raw.productName ?? "",
    variantLabel: raw.variantName ?? "",
    category: raw.category ?? "",
    warehouse: raw.warehouse ?? "主倉",
    stock,
    safetyStock,
    stockLevel,
    lastRestockedAt: raw.updatedAt ?? undefined
  };
}

function mapCoupon(raw: any): Coupon {
  const expired = raw.expiresAt ? new Date(raw.expiresAt).getTime() < Date.now() : false;
  return {
    id: String(raw.id),
    code: raw.code ?? "",
    name: raw.description ?? raw.code ?? "",
    description: raw.description ?? "",
    discountType:
      raw.discountType === "PERCENTAGE"
        ? "percentage"
        : raw.discountType === "FIXED_AMOUNT"
          ? "fixed"
          : "free_shipping",
    discountValue: raw.discountValue ?? 0,
    minOrderAmount: raw.minOrderCents ?? 0,
    usageLimit: raw.maxUsesTotal ?? undefined,
    usagePerUser: raw.maxUsesPerUser ?? undefined,
    usedCount: raw.usedCount ?? 0,
    startAt: raw.startsAt ?? undefined,
    endAt: raw.expiresAt ?? undefined,
    status: expired ? "expired" : raw.isActive ? "active" : "inactive",
    applicableTo: "all",
    isNewMemberOnly: false,
    stackable: false,
    excludeSale: false,
    createdAt: raw.createdAt ?? new Date().toISOString()
  };
}

function mapPromotion(raw: any): Promotion {
  const now = Date.now();
  const start = raw.startsAt ? new Date(raw.startsAt).getTime() : 0;
  const end = raw.expiresAt ? new Date(raw.expiresAt).getTime() : Number.MAX_SAFE_INTEGER;
  const status: Promotion["status"] = !raw.isActive
    ? "paused"
    : now < start
      ? "scheduled"
      : now > end
        ? "ended"
        : "active";
  return {
    id: String(raw.id),
    name: raw.title ?? "",
    description: raw.description ?? "",
    type: "site_wide",
    discountType:
      raw.discountType === "PERCENTAGE"
        ? "percentage"
        : raw.discountType === "FIXED_AMOUNT"
          ? "fixed"
          : "free_shipping",
    discountValue: raw.discountValue ?? 0,
    minOrderAmount: raw.minOrderCents ?? undefined,
    status,
    startAt: raw.startsAt ?? new Date().toISOString(),
    endAt: raw.expiresAt ?? undefined,
    usedCount: raw.usedCount ?? 0,
    targetCount: raw.targetCount ?? undefined,
    revenue: raw.revenue ?? 0,
    showBanner: Boolean(raw.bannerUrl),
    sendEmail: false,
    stackable: Boolean(raw.stackable),
    excludeSale: false,
    createdAt: raw.createdAt ?? new Date().toISOString()
  };
}

function mapBlog(raw: any): BlogPost {
  return {
    id: String(raw.id),
    title: raw.title ?? "",
    slug: raw.slug ?? "",
    content: raw.content ?? "",
    excerpt: raw.excerpt ?? "",
    coverImage: raw.coverImageUrl ?? "",
    category: raw.category ?? "",
    tags: raw.tags ?? [],
    author: raw.authorName ?? "Admin",
    status: raw.status === "PUBLISHED" ? "published" : raw.status === "ARCHIVED" ? "scheduled" : "draft",
    publishedAt: raw.publishedAt ?? undefined,
    scheduledAt: undefined,
    viewCount: raw.viewCount ?? 0,
    metaTitle: raw.metaTitle ?? "",
    metaDescription: raw.metaDescription ?? "",
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString()
  };
}

function mapBanner(raw: any): Banner {
  return {
    id: String(raw.id),
    name: raw.title ?? "",
    imageUrl: raw.imageUrl ?? "",
    linkUrl: raw.linkUrl ?? "",
    ctaText: raw.subtitle ?? "",
    placement: "home_carousel",
    sortOrder: raw.sortOrder ?? 0,
    status: raw.isActive ? "visible" : "hidden",
    showFrom: raw.startsAt ?? undefined,
    showUntil: raw.expiresAt ?? undefined,
    createdAt: raw.createdAt ?? new Date().toISOString()
  };
}

function mapPage(raw: any): StaticPage {
  return {
    id: String(raw.id),
    title: raw.title ?? "",
    slug: raw.slug ?? "",
    content: raw.content ?? "",
    status: raw.status === "PUBLISHED" ? "published" : "draft",
    viewCount: raw.viewCount ?? 0,
    metaTitle: raw.metaTitle ?? "",
    metaDescription: raw.metaDescription ?? "",
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString()
  };
}

export const dashboardService = {
  async getData(): Promise<DashboardData> {
    const [overviewRes, revenueRes, orderRes, lowStockRes] = await Promise.all([
      apiClient.get<any>("/admin/analytics?type=overview"),
      apiClient.get<any>("/admin/analytics?type=revenue&period=7"),
      apiClient.get<any>("/admin/orders?page=1&pageSize=5"),
      apiClient.get<any>("/admin/inventory?lowStock=true&page=1&pageSize=5")
    ]);

    const overview = overviewRes?.overview ?? {};
    const byStatus = overview?.orders?.byStatus ?? {};
    const statusTotal = Object.values(byStatus).reduce((s: number, n: any) => s + Number(n ?? 0), 0) || 1;

    return {
      stats: {
        todayRevenue: overview?.revenue?.thisMonthCents ?? 0,
        todayRevenueChange: overview?.revenue?.changePercent ?? 0,
        todayOrders: overview?.orders?.thisMonth ?? 0,
        todayOrdersChange: overview?.orders?.changePercent ?? 0,
        monthlyGMV: overview?.revenue?.totalCents ?? 0,
        monthlyGMVChange: overview?.revenue?.changePercent ?? 0,
        pendingShipments: (byStatus.PENDING ?? 0) + (byStatus.PROCESSING ?? 0)
      },
      salesTrend: (revenueRes?.chart ?? []).map((r: any) => ({
        date: String(r.day ?? "").slice(5).replace("-", "/"),
        revenue: r.revenueCents ?? 0
      })),
      orderSources: Object.entries(byStatus).slice(0, 4).map(([label, value]) => ({
        label,
        value: Math.round((Number(value) / statusTotal) * 100)
      })),
      recentOrders: listFrom<any>(orderRes, ["data"]).map(mapOrder),
      lowStockItems: listFrom<any>(lowStockRes, ["data"]).map(mapInventory)
    };
  }
};

export const categoryService = {
  async list(): Promise<Category[]> {
    const res = await apiClient.get<any>("/admin/categories?pageSize=200");
    const rows = listFrom<any>(res, ["data", "categories"]);
    return rows.map((c: any) => ({
      id: String(c.id),
      slug: c.slug ?? "",
      name: c.name ?? "",
      parentId: c.parentId ?? undefined,
      sortOrder: c.sortOrder ?? 0,
      isActive: c.isActive ?? true,
    }));
  },
  create: (body: { name: string; slug: string; parentId?: string; isActive?: boolean }) =>
    apiClient.post<any>("/admin/categories", {
      name: body.name,
      slug: body.slug,
      parentId: body.parentId ?? null,
      isActive: body.isActive ?? true,
    }),
  update: (id: string, body: { name?: string; slug?: string; parentId?: string | null; isActive?: boolean }) =>
    apiClient.put<any>(`/admin/categories/${id}`, body),
  delete: (id: string) =>
    apiClient.delete<any>(`/admin/categories/${id}`),
};

export const productService = {
  async list(params: ListParams & { status?: string; category?: string; isFeatured?: string; sort?: string }): Promise<PaginatedResponse<Product>> {
    const query = {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      isActive: params.status === "active" ? "true" : params.status === "inactive" ? "false" : undefined,
      category: params.category || undefined,
    };
    const res = await apiClient.get<any>(`/admin/products${buildQuery(query)}`);
    const rows = listFrom<any>(res, ["data"]).map(mapProduct);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },
  async get(id: string) {
    const res = await apiClient.get<any>(`/admin/products/${id}`);
    return mapProduct(res?.data ?? res);
  },
  create: (body: Partial<Product>) =>
    apiClient.post<any>("/admin/products", {
      name: body.name,
      slug: body.slug,
      description: body.description,
      shortDesc: body.shortDescription,
      brand: body.brand,
      basePriceCents: body.price ?? 0,
      originalPriceCents: body.originalPrice ?? null,
      currency: body.currency ?? "TWD",
      sku: body.sku ?? null,
      categoryId: body.categoryId ?? null,
      imageUrls: body.images ?? [],
      tags: body.tags ?? [],
      isActive: body.status === "active",
      isFeatured: body.isFeatured ?? false,
      // Barcode
      barcodeType: body.barcodeType ?? null,
      barcodeValue: body.barcodeValue ?? null,
      // Inventory
      backorderMode: body.backorderMode ?? "DENY",
      lowStockThreshold: body.lowStockThreshold ?? 5,
      safetyStock: body.safetyStock ?? 0,
      // Purchase limits
      maxQtyPerOrder: body.maxQtyPerOrder ?? null,
      // Preorder
      isPreorder: body.isPreorder ?? false,
      preorderNote: body.preorderNote ?? null,
      // Bulk discounts
      bulkDiscounts: (body.bulkDiscounts ?? []).map((b) => ({
        minQty: b.minQty,
        discountType: b.discountType,
        discountValue: b.discountValue,
        label: b.label ?? null,
        isActive: b.isActive,
      })),
    }),
  update: (id: string, body: Partial<Product>) =>
    apiClient.put<any>(`/admin/products/${id}`, {
      name: body.name,
      slug: body.slug,
      description: body.description,
      shortDesc: body.shortDescription,
      brand: body.brand,
      basePriceCents: body.price,
      originalPriceCents: body.originalPrice ?? null,
      currency: body.currency,
      sku: body.sku,
      categoryId: body.categoryId ?? null,
      imageUrls: body.images,
      tags: body.tags,
      isActive: body.status === "active",
      isFeatured: body.isFeatured,
      barcodeType: body.barcodeType ?? null,
      barcodeValue: body.barcodeValue ?? null,
      backorderMode: body.backorderMode,
      lowStockThreshold: body.lowStockThreshold,
      safetyStock: body.safetyStock,
      maxQtyPerOrder: body.maxQtyPerOrder ?? null,
      isPreorder: body.isPreorder,
      preorderNote: body.preorderNote ?? null,
      bulkDiscounts: (body.bulkDiscounts ?? []).map((b) => ({
        id: b.id,
        minQty: b.minQty,
        discountType: b.discountType,
        discountValue: b.discountValue,
        label: b.label ?? null,
        isActive: b.isActive,
      })),
    }),
  remove: (id: string) => apiClient.delete<void>(`/admin/products/${id}`),
  setStatus: (id: string, status: Product["status"]) =>
    apiClient.put<any>(`/admin/products/${id}`, { isActive: status === "active" }),
};

export const orderService = {
  async list(params: ListParams & { status?: string }): Promise<PaginatedResponse<Order>> {
    const query = {
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      status: params.status ? ORDER_STATUS_TO_API[params.status as Order["status"]] : undefined
    };
    const res = await apiClient.get<any>(`/admin/orders${buildQuery(query)}`);
    const rows = listFrom<any>(res, ["data"]).map(mapOrder);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },
  async get(id: string) {
    const res = await apiClient.get<any>(`/admin/orders/${id}`);
    return mapOrder(res?.data ?? res);
  },
  ship: (id: string, trackingNo: string) =>
    apiClient.put<any>(`/admin/orders/${id}`, {
      status: "SHIPPED",
      shippedAt: new Date().toISOString(),
      notes: trackingNo ? `tracking:${trackingNo}` : undefined
    }),
  setStatus: (id: string, status: Order["status"]) =>
    apiClient.put<any>(`/admin/orders/${id}`, { status: ORDER_STATUS_TO_API[status] })
};

export const inventoryService = {
  async list(params: ListParams & { level?: string }): Promise<PaginatedResponse<InventoryItem>> {
    const res = await apiClient.get<any>(`/admin/inventory${buildQuery({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search
    })}`);
    let rows = listFrom<any>(res, ["data"]).map(mapInventory);
    if (params.level) rows = rows.filter((r) => r.stockLevel === params.level);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },
  restock: (variantId: string, quantity: number, note?: string) =>
    apiClient.put<any>(`/admin/inventory/${variantId}`, { stock: quantity, reason: note })
};

export const couponService = {
  async list(params: ListParams): Promise<PaginatedResponse<Coupon>> {
    const res = await apiClient.get<any>(`/admin/marketing/coupons${buildQuery({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search
    })}`);
    const rows = listFrom<any>(res, ["coupons", "data"]).map(mapCoupon);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },
  async get(id: string) {
    const res = await apiClient.get<any>(`/admin/marketing/coupons/${id}`);
    return mapCoupon(res?.coupon ?? res);
  },
  create: (body: Partial<Coupon>) =>
    apiClient.post<any>("/admin/marketing/coupons", {
      code: body.code,
      description: body.description,
      discountType: body.discountType === "percentage" ? "PERCENTAGE" : body.discountType === "fixed" ? "FIXED_AMOUNT" : "FREE_SHIPPING",
      discountValue: body.discountValue ?? 0,
      minOrderCents: body.minOrderAmount,
      maxUsesTotal: body.usageLimit,
      maxUsesPerUser: body.usagePerUser ?? 1,
      isActive: body.status !== "inactive",
      startsAt: body.startAt,
      expiresAt: body.endAt
    }),
  update: (id: string, body: Partial<Coupon>) =>
    apiClient.put<any>(`/admin/marketing/coupons/${id}`, {
      code: body.code,
      description: body.description,
      discountType: body.discountType ? (body.discountType === "percentage" ? "PERCENTAGE" : body.discountType === "fixed" ? "FIXED_AMOUNT" : "FREE_SHIPPING") : undefined,
      discountValue: body.discountValue,
      minOrderCents: body.minOrderAmount,
      maxUsesTotal: body.usageLimit,
      maxUsesPerUser: body.usagePerUser,
      isActive: body.status ? body.status === "active" : undefined,
      startsAt: body.startAt,
      expiresAt: body.endAt
    }),
  setStatus: (id: string, status: Coupon["status"]) =>
    apiClient.put<any>(`/admin/marketing/coupons/${id}`, { isActive: status === "active" }),
  remove: (id: string) => apiClient.delete<void>(`/admin/marketing/coupons/${id}`)
};

export const promotionService = {
  async list(params: ListParams): Promise<PaginatedResponse<Promotion>> {
    const res = await apiClient.get<any>(`/admin/marketing/promotions${buildQuery({
      page: params.page,
      pageSize: params.pageSize
    })}`);
    const rows = listFrom<any>(res, ["promotions", "data"]).map(mapPromotion);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },
  async get(id: string) {
    const res = await apiClient.get<any>(`/admin/marketing/promotions/${id}`);
    return mapPromotion(res?.promotion ?? res);
  },
  create: (body: Partial<Promotion>) =>
    apiClient.post<any>("/admin/marketing/promotions", {
      title: body.name,
      description: body.description,
      discountType: body.discountType ? (body.discountType === "percentage" ? "PERCENTAGE" : body.discountType === "fixed" ? "FIXED_AMOUNT" : "FREE_SHIPPING") : undefined,
      discountValue: body.discountValue ?? 0,
      minOrderCents: body.minOrderAmount,
      isActive: body.status !== "paused",
      startsAt: body.startAt,
      expiresAt: body.endAt,
      stackable: body.stackable ?? false
    }),
  update: (id: string, body: Partial<Promotion>) =>
    apiClient.put<any>(`/admin/marketing/promotions/${id}`, {
      title: body.name,
      description: body.description,
      discountType: body.discountType ? (body.discountType === "percentage" ? "PERCENTAGE" : body.discountType === "fixed" ? "FIXED_AMOUNT" : "FREE_SHIPPING") : undefined,
      discountValue: body.discountValue,
      minOrderCents: body.minOrderAmount,
      isActive: body.status ? body.status !== "paused" : undefined,
      startsAt: body.startAt,
      expiresAt: body.endAt,
      stackable: body.stackable
    }),
  pause: (id: string) => apiClient.put<any>(`/admin/marketing/promotions/${id}`, { isActive: false }),
  remove: (id: string) => apiClient.delete<void>(`/admin/marketing/promotions/${id}`)
};

export const blogService = {
  async list(params: ListParams & { status?: string }): Promise<PaginatedResponse<BlogPost>> {
    const res = await apiClient.get<any>(`/admin/cms/blog-posts${buildQuery({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      status: params.status ? (params.status === "published" ? "PUBLISHED" : params.status === "scheduled" ? "ARCHIVED" : "DRAFT") : undefined
    })}`);
    const rows = listFrom<any>(res, ["posts", "data"]).map(mapBlog);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },
  async get(id: string) {
    const res = await apiClient.get<any>(`/admin/cms/blog-posts/${id}`);
    return mapBlog(res?.post ?? res);
  },
  create: (body: Partial<BlogPost>) =>
    apiClient.post<any>("/admin/cms/blog-posts", {
      title: body.title,
      slug: body.slug,
      content: body.content,
      excerpt: body.excerpt,
      coverImageUrl: body.coverImage,
      category: body.category,
      authorName: body.author,
      tags: body.tags ?? [],
      status: body.status === "published" ? "PUBLISHED" : "DRAFT"
    }),
  update: (id: string, body: Partial<BlogPost>) =>
    apiClient.put<any>(`/admin/cms/blog-posts/${id}`, {
      title: body.title,
      slug: body.slug,
      content: body.content,
      excerpt: body.excerpt,
      coverImageUrl: body.coverImage,
      category: body.category,
      authorName: body.author,
      tags: body.tags,
      status: body.status ? (body.status === "published" ? "PUBLISHED" : "DRAFT") : undefined
    }),
  remove: (id: string) => apiClient.delete<void>(`/admin/cms/blog-posts/${id}`),
  publish: (id: string) => apiClient.put<any>(`/admin/cms/blog-posts/${id}`, { status: "PUBLISHED", publishedAt: new Date().toISOString() })
};

export const bannerService = {
  async list(): Promise<Banner[]> {
    const res = await apiClient.get<any>("/admin/cms/banners?page=1&pageSize=50");
    return listFrom<any>(res, ["banners", "data"]).map(mapBanner);
  },
  create: (body: Partial<Banner>) =>
    apiClient.post<any>("/admin/cms/banners", {
      title: body.name,
      imageUrl: body.imageUrl,
      linkUrl: body.linkUrl,
      subtitle: body.ctaText,
      isActive: body.status !== "hidden",
      sortOrder: body.sortOrder ?? 0
    }),
  update: (id: string, body: Partial<Banner>) =>
    apiClient.put<any>(`/admin/cms/banners/${id}`, {
      title: body.name,
      imageUrl: body.imageUrl,
      linkUrl: body.linkUrl,
      subtitle: body.ctaText,
      isActive: body.status ? body.status !== "hidden" : undefined,
      sortOrder: body.sortOrder
    }),
  reorder: (ids: string[]) => apiClient.post<void>("/admin/cms/banners/reorder", { ids }),
  remove: (id: string) => apiClient.delete<void>(`/admin/cms/banners/${id}`)
};

export const pageService = {
  async list(params?: ListParams & { status?: string }): Promise<PaginatedResponse<StaticPage>> {
    const res = await apiClient.get<any>(`/admin/cms/pages${buildQuery({
      page: params?.page,
      pageSize: params?.pageSize,
      search: params?.search,
      status: params?.status ? (params.status === "published" ? "PUBLISHED" : "DRAFT") : undefined
    })}`);
    const rows = listFrom<any>(res, ["pages", "data"]).map(mapPage);
    return { data: rows, total: totalFrom(res, rows.length), page: params?.page ?? 1, pageSize: params?.pageSize ?? 20 };
  },
  async get(id: string) {
    const res = await apiClient.get<any>(`/admin/cms/pages/${id}`);
    return mapPage(res?.page ?? res);
  },
  create: (body: Partial<StaticPage>) =>
    apiClient.post<any>("/admin/cms/pages", {
      title: body.title,
      slug: body.slug,
      content: body.content,
      status: body.status === "published" ? "PUBLISHED" : "DRAFT",
      metaTitle: body.metaTitle,
      metaDescription: body.metaDescription
    }),
  update: (id: string, body: Partial<StaticPage>) =>
    apiClient.put<any>(`/admin/cms/pages/${id}`, {
      title: body.title,
      slug: body.slug,
      content: body.content,
      status: body.status ? (body.status === "published" ? "PUBLISHED" : "DRAFT") : undefined,
      metaTitle: body.metaTitle,
      metaDescription: body.metaDescription
    }),
  remove: (id: string) => apiClient.delete<void>(`/admin/cms/pages/${id}`)
};

const SHOPS_STORAGE_KEY = "admin_shops_v1";

function readShops(): Shop[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(SHOPS_STORAGE_KEY) ?? "[]") as Shop[];
  } catch {
    return [];
  }
}

function writeShops(shops: Shop[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SHOPS_STORAGE_KEY, JSON.stringify(shops));
}

function makeDemoOrders(shop: Shop): ShopReportSummary["orders"] {
  const baseDate = new Date();
  const products = shop.products.slice(0, 3);
  return Array.from({ length: Math.max(3, Math.min(8, products.length + 2)) }, (_, i) => {
    const p = products[i % Math.max(products.length, 1)];
    const total = p ? p.shopPrice * ((i % 2) + 1) : 1200 + i * 150;
    const status = i % 3 === 0 ? "completed" : i % 3 === 1 ? "shipped" : "preparing";
    return {
      orderNo: `SHP-${shop.slug.toUpperCase().slice(0, 6)}-${String(i + 1).padStart(3, "0")}`,
      memberName: `會員${i + 1}`,
      items: p ? `${p.productName} x ${(i % 2) + 1}` : "示例商品",
      total,
      status,
      createdAt: new Date(baseDate.getTime() - i * 86400000).toISOString(),
    };
  });
}

function buildReport(shop: Shop): ShopReportSummary {
  const orders = makeDemoOrders(shop);
  const gmv = orders.reduce((sum, o) => sum + o.total, 0);
  const orderCount = orders.length;
  const avgOrderValue = orderCount > 0 ? Math.round(gmv / orderCount) : 0;

  const dailyMap = new Map<string, { orders: number; revenue: number }>();
  for (const o of orders) {
    const d = o.createdAt.slice(0, 10);
    const v = dailyMap.get(d) ?? { orders: 0, revenue: 0 };
    v.orders += 1;
    v.revenue += o.total;
    dailyMap.set(d, v);
  }

  const dailySales = Array.from(dailyMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, value]) => ({ date, orders: value.orders, revenue: value.revenue }));

  const topProducts = shop.products.slice(0, 5).map((p, idx) => ({
    productName: p.productName,
    quantity: Math.max(1, 10 - idx * 2),
    revenue: Math.max(0, p.shopPrice * Math.max(1, 10 - idx * 2)),
  }));

  return { orderCount, gmv, avgOrderValue, dailySales, topProducts, orders };
}

export const shopService = {
  async list(params: ListParams & { status?: string; type?: string }): Promise<PaginatedResponse<Shop>> {
    const all = readShops();
    let data = all;
    if (params.search) {
      const keyword = params.search.toLowerCase();
      data = data.filter((s) =>
        s.name.toLowerCase().includes(keyword) ||
        s.slug.toLowerCase().includes(keyword) ||
        (s.kolName ?? "").toLowerCase().includes(keyword)
      );
    }
    if (params.status) data = data.filter((s) => s.status === params.status);
    if (params.type) data = data.filter((s) => s.type === params.type);

    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const start = (page - 1) * pageSize;
    const rows = data.slice(start, start + pageSize);
    return { data: rows, total: data.length, page, pageSize };
  },
  async get(id: string): Promise<Shop> {
    const shop = readShops().find((s) => s.id === id);
    if (!shop) throw new Error("找不到賣場");
    return shop;
  },
  async create(body: Partial<Shop>): Promise<Shop> {
    const now = new Date().toISOString();
    const shop: Shop = {
      id: crypto.randomUUID(),
      name: body.name ?? "未命名賣場",
      slug: body.slug ?? `shop-${Date.now()}`,
      description: body.description ?? "",
      type: body.type ?? "kol",
      status: body.status ?? "active",
      password: body.password ?? "",
      reportPassword: body.reportPassword ?? "",
      kolName: body.kolName ?? "",
      startAt: body.startAt ?? "",
      endAt: body.endAt ?? "",
      products: (body.products ?? []) as ShopProduct[],
      orderCount: Number(body.orderCount ?? 0),
      gmv: Number(body.gmv ?? 0),
      createdAt: now,
      updatedAt: now,
    };
    const all = readShops();
    all.unshift(shop);
    writeShops(all);
    return shop;
  },
  async update(id: string, body: Partial<Shop>): Promise<Shop> {
    const all = readShops();
    const idx = all.findIndex((s) => s.id === id);
    if (idx < 0) throw new Error("找不到賣場");
    const next: Shop = {
      ...all[idx],
      ...body,
      id,
      updatedAt: new Date().toISOString(),
    };
    all[idx] = next;
    writeShops(all);
    return next;
  },
  async remove(id: string): Promise<void> {
    writeShops(readShops().filter((s) => s.id !== id));
  },
  async setStatus(id: string, status: Shop["status"]): Promise<Shop> {
    return this.update(id, { status });
  },
  async getReport(id: string, from?: string, to?: string): Promise<ShopReportSummary> {
    const shop = await this.get(id);
    const report = buildReport(shop);
    const fromMs = from ? new Date(from).getTime() : 0;
    const toMs = to ? new Date(to).getTime() + 86400000 - 1 : Number.MAX_SAFE_INTEGER;
    const orders = report.orders.filter((o) => {
      const t = new Date(o.createdAt).getTime();
      return t >= fromMs && t <= toMs;
    });
    const gmv = orders.reduce((sum, o) => sum + o.total, 0);
    const orderCount = orders.length;
    const avgOrderValue = orderCount > 0 ? Math.round(gmv / orderCount) : 0;
    return {
      ...report,
      orders,
      gmv,
      orderCount,
      avgOrderValue,
      dailySales: report.dailySales.filter((d) => {
        const t = new Date(d.date).getTime();
        return t >= fromMs && t <= toMs;
      }),
    };
  },
  async exportReport(id: string, from?: string, to?: string): Promise<Blob> {
    const report = await this.getReport(id, from, to);
    const header = "orderNo,memberName,items,total,status,createdAt\n";
    const rows = report.orders
      .map((o) => `${o.orderNo},${o.memberName},${o.items},${o.total},${o.status},${o.createdAt}`)
      .join("\n");
    return new Blob([header + rows], { type: "text/csv;charset=utf-8" });
  },
};

export const publicReportService = {
  async verify(slug: string, password: string): Promise<{ token: string }> {
    const shop = readShops().find((s) => s.slug === slug);
    if (!shop) throw new Error("找不到賣場");
    if ((shop.reportPassword ?? "") !== password) throw new Error("密碼錯誤");
    const token = btoa(`${slug}:${Date.now()}`);
    return { token };
  },
  async get(slug: string, token: string, from?: string, to?: string): Promise<ShopReportSummary & { shopName: string; kolName?: string; endAt?: string }> {
    const decoded = atob(token);
    if (!decoded.startsWith(`${slug}:`)) throw new Error("無效 token");
    const shop = readShops().find((s) => s.slug === slug);
    if (!shop) throw new Error("找不到賣場");
    const summary = await shopService.getReport(shop.id, from, to);
    return {
      ...summary,
      shopName: shop.name,
      kolName: shop.kolName,
      endAt: shop.endAt,
    };
  },
  async exportReport(slug: string, token: string, from?: string, to?: string): Promise<Blob> {
    const decoded = atob(token);
    if (!decoded.startsWith(`${slug}:`)) throw new Error("無效 token");
    const shop = readShops().find((s) => s.slug === slug);
    if (!shop) throw new Error("找不到賣場");
    return shopService.exportReport(shop.id, from, to);
  },
};

// ─── Member service ───────────────────────────────────────────────────────────

function mapMember(raw: any): Member {
  return {
    id: String(raw.id),
    email: raw.email ?? "",
    name: raw.name ?? undefined,
    phone: raw.phone ?? undefined,
    avatarUrl: raw.avatarUrl ?? undefined,
    isActive: Boolean(raw.isActive ?? true),
    tierId: raw.tierId ?? undefined,
    tierName: raw.tier?.name ?? undefined,
    tierColor: raw.tier?.color ?? undefined,
    tierAssignMode: raw.tierAssignMode ?? "AUTO",
    tierAssignedAt: raw.tierAssignedAt ?? undefined,
    pointBalance: raw.pointBalance ?? 0,
    pointLifetime: raw.pointLifetime ?? 0,
    totalSpentCents: raw.totalSpentCents ?? 0,
    periodSpentCents: raw.periodSpentCents ?? 0,
    orderCount: raw.orderCount ?? 0,
    lastOrderAt: raw.orders?.[0]?.createdAt ?? undefined,
    adminNote: raw.adminNote ?? undefined,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

function mapTier(raw: any): MemberTier {
  return {
    id: String(raw.id),
    code: raw.code ?? "",
    name: raw.name ?? "",
    color: raw.color ?? "#8A93B2",
    sortOrder: raw.sortOrder ?? 0,
    isActive: Boolean(raw.isActive ?? true),
    description: raw.description ?? undefined,
    spendThresholdCents: raw.spendThresholdCents ?? undefined,
    orderCountThreshold: raw.orderCountThreshold ?? undefined,
    requireBoth: Boolean(raw.requireBoth),
    resetPeriodValue: raw.resetPeriodValue ?? undefined,
    resetPeriodUnit: raw.resetPeriodUnit ?? undefined,
    benefitType: raw.benefitType ?? "NONE",
    discountPct: raw.discountPct ?? undefined,
    cashbackCents: raw.cashbackCents ?? undefined,
    cashbackPeriodValue: raw.cashbackPeriodValue ?? undefined,
    cashbackPeriodUnit: raw.cashbackPeriodUnit ?? undefined,
    benefitNote: raw.benefitNote ?? undefined,
    adminRule: raw.adminRule ?? undefined,
    userCount: raw._count?.users ?? raw.userCount ?? 0,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? new Date().toISOString(),
  };
}

export const memberService = {
  async list(params: ListParams & { tierId?: string; status?: string }): Promise<PaginatedResponse<Member>> {
    const res = await apiClient.get<any>(`/admin/members${buildQuery({
      page: params.page,
      pageSize: params.pageSize,
      search: params.search,
      tierId: params.tierId || undefined,
      isActive: params.status === "active" ? "true" : params.status === "inactive" ? "false" : undefined,
    })}`);
    const rows = listFrom<any>(res, ["data", "members"]).map(mapMember);
    return { data: rows, total: totalFrom(res, rows.length), page: params.page ?? 1, pageSize: params.pageSize ?? 20 };
  },

  async get(id: string): Promise<Member> {
    const res = await apiClient.get<any>(`/admin/members/${id}`);
    return mapMember(res?.data ?? res);
  },

  async update(id: string, body: Partial<Member>): Promise<Member> {
    const res = await apiClient.put<any>(`/admin/members/${id}`, {
      name: body.name,
      phone: body.phone,
      isActive: body.isActive,
      tierId: body.tierId ?? null,
      tierAssignMode: body.tierAssignMode,
      adminNote: body.adminNote,
    });
    return mapMember(res?.data ?? res);
  },

  async getOrders(id: string, page = 1): Promise<PaginatedResponse<MemberOrderSummary>> {
    const res = await apiClient.get<any>(`/admin/members/${id}/orders${buildQuery({ page, pageSize: 10 })}`);
    const rows = listFrom<any>(res, ["data", "orders"]).map((o: any) => ({
      id: String(o.id),
      orderNumber: o.orderNumber ?? "",
      totalCents: o.totalCents ?? 0,
      status: o.status ?? "",
      paymentStatus: o.paymentStatus ?? "",
      createdAt: o.createdAt ?? "",
    }));
    return { data: rows, total: totalFrom(res, rows.length), page, pageSize: 10 };
  },

  async getPointLedger(id: string, page = 1): Promise<PaginatedResponse<PointLedgerEntry>> {
    const res = await apiClient.get<any>(`/admin/members/${id}/points${buildQuery({ page, pageSize: 20 })}`);
    const rows = listFrom<any>(res, ["data", "ledger"]).map((e: any) => ({
      id: String(e.id),
      type: e.type,
      delta: e.delta ?? 0,
      balanceAfter: e.balanceAfter ?? 0,
      orderId: e.orderId ?? undefined,
      note: e.note ?? undefined,
      operatorId: e.operatorId ?? undefined,
      createdAt: e.createdAt ?? "",
    }));
    return { data: rows, total: totalFrom(res, rows.length), page, pageSize: 20 };
  },

  async adjustPoints(id: string, delta: number, note: string): Promise<void> {
    await apiClient.post<any>(`/admin/members/${id}/points`, { delta, note });
  },

  setStatus: (id: string, isActive: boolean) =>
    apiClient.put<any>(`/admin/members/${id}`, { isActive }),
};

export const tierService = {
  async list(): Promise<MemberTier[]> {
    const res = await apiClient.get<any>("/admin/tiers");
    return listFrom<any>(res, ["data", "tiers"]).map(mapTier);
  },

  async get(id: string): Promise<MemberTier> {
    const res = await apiClient.get<any>(`/admin/tiers/${id}`);
    return mapTier(res?.data ?? res);
  },

  create: (body: Partial<MemberTier>) =>
    apiClient.post<any>("/admin/tiers", {
      code: body.code,
      name: body.name,
      color: body.color ?? "#8A93B2",
      sortOrder: body.sortOrder ?? 0,
      isActive: body.isActive ?? true,
      description: body.description ?? null,
      spendThresholdCents: body.spendThresholdCents ?? null,
      orderCountThreshold: body.orderCountThreshold ?? null,
      requireBoth: body.requireBoth ?? false,
      resetPeriodValue: body.resetPeriodValue ?? null,
      resetPeriodUnit: body.resetPeriodUnit ?? null,
      benefitType: body.benefitType ?? "NONE",
      discountPct: body.discountPct ?? null,
      cashbackCents: body.cashbackCents ?? null,
      cashbackPeriodValue: body.cashbackPeriodValue ?? null,
      cashbackPeriodUnit: body.cashbackPeriodUnit ?? null,
      benefitNote: body.benefitNote ?? null,
      adminRule: body.adminRule ?? null,
    }),

  update: (id: string, body: Partial<MemberTier>) =>
    apiClient.put<any>(`/admin/tiers/${id}`, {
      code: body.code,
      name: body.name,
      color: body.color,
      sortOrder: body.sortOrder,
      isActive: body.isActive,
      description: body.description ?? null,
      spendThresholdCents: body.spendThresholdCents ?? null,
      orderCountThreshold: body.orderCountThreshold ?? null,
      requireBoth: body.requireBoth,
      resetPeriodValue: body.resetPeriodValue ?? null,
      resetPeriodUnit: body.resetPeriodUnit ?? null,
      benefitType: body.benefitType,
      discountPct: body.discountPct ?? null,
      cashbackCents: body.cashbackCents ?? null,
      cashbackPeriodValue: body.cashbackPeriodValue ?? null,
      cashbackPeriodUnit: body.cashbackPeriodUnit ?? null,
      benefitNote: body.benefitNote ?? null,
      adminRule: body.adminRule ?? null,
    }),

  remove: (id: string) => apiClient.delete<void>(`/admin/tiers/${id}`),
};

export const adminService = {
  listStaff: async () => {
    const res = await apiClient.get<any>("/admin/staff");
    return listFrom<any>(res, ["data", "staff"]);
  },

  createStaff: async (body: any) => {
    const res = await apiClient.post<any>("/admin/staff", body);
    return res.data;
  },

  updateStaff: async (id: string, body: any) => {
    const res = await apiClient.put<any>(`/admin/staff/${id}`, body);
    return res.data;
  },

  removeStaff: async (id: string) => apiClient.delete<void>(`/admin/staff/${id}`),
};
