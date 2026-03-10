/**
 * lib/services.ts
 *
 * One function per API operation, grouped by domain.
 * Each function shows exactly which endpoint to hit and what shape to expect.
 *
 * ✏️  Replace the path strings / shapes to match your real backend.
 */

import { apiClient, buildQuery } from "./api";
import type {
  DashboardData,
  PaginatedResponse,
  ListParams,
  Product,
  Order,
  InventoryItem,
  Coupon,
  Promotion,
  BlogPost,
  Banner,
  StaticPage,
} from "@/types";

// ═══════════════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════════════

export const dashboardService = {
  /** GET /admin/dashboard */
  getData: () => apiClient.get<DashboardData>("/admin/dashboard"),
};

// ═══════════════════════════════════════════════════════════════════
// PRODUCTS
// ═══════════════════════════════════════════════════════════════════

export const productService = {
  /** GET /admin/products?page=1&pageSize=20&search=&status=&category= */
  list: (params: ListParams & { status?: string; category?: string }) =>
    apiClient.get<PaginatedResponse<Product>>(`/admin/products${buildQuery(params)}`),

  /** GET /admin/products/:id */
  get: (id: string) => apiClient.get<Product>(`/admin/products/${id}`),

  /** POST /admin/products */
  create: (body: Omit<Product, "id" | "createdAt" | "updatedAt" | "salesCount">) =>
    apiClient.post<Product>("/admin/products", body),

  /** PUT /admin/products/:id */
  update: (id: string, body: Partial<Product>) =>
    apiClient.put<Product>(`/admin/products/${id}`, body),

  /** DELETE /admin/products/:id */
  remove: (id: string) => apiClient.delete<void>(`/admin/products/${id}`),

  /** PATCH /admin/products/:id/status */
  setStatus: (id: string, status: Product["status"]) =>
    apiClient.patch<Product>(`/admin/products/${id}/status`, { status }),

  /** POST /admin/products/import  (multipart/form-data CSV) */
  importCsv: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "/api"}/admin/products/import`, {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("admin_jwt") ?? ""}` },
      body: form,
    });
  },
};

// ═══════════════════════════════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════════════════════════════

export const orderService = {
  /** GET /admin/orders?page=&status=&search=&date= */
  list: (params: ListParams & { status?: string; date?: string }) =>
    apiClient.get<PaginatedResponse<Order>>(`/admin/orders${buildQuery(params)}`),

  /** GET /admin/orders/:id */
  get: (id: string) => apiClient.get<Order>(`/admin/orders/${id}`),

  /** PATCH /admin/orders/:id/ship */
  ship: (id: string, trackingNo: string) =>
    apiClient.patch<Order>(`/admin/orders/${id}/ship`, { trackingNo }),

  /** PATCH /admin/orders/:id/status */
  setStatus: (id: string, status: Order["status"]) =>
    apiClient.patch<Order>(`/admin/orders/${id}/status`, { status }),

  /** POST /admin/orders/bulk-ship  (CSV of tracking numbers) */
  bulkShip: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "/api"}/admin/orders/bulk-ship`, {
      method: "POST",
      headers: { Authorization: `Bearer ${localStorage.getItem("admin_jwt") ?? ""}` },
      body: form,
    });
  },
};

// ═══════════════════════════════════════════════════════════════════
// INVENTORY
// ═══════════════════════════════════════════════════════════════════

export const inventoryService = {
  /** GET /admin/inventory?page=&category=&warehouse=&level= */
  list: (params: ListParams & { category?: string; warehouse?: string; level?: string }) =>
    apiClient.get<PaginatedResponse<InventoryItem>>(`/admin/inventory${buildQuery(params)}`),

  /** PATCH /admin/inventory/:variantId/restock */
  restock: (variantId: string, quantity: number, note?: string) =>
    apiClient.patch<InventoryItem>(`/admin/inventory/${variantId}/restock`, { quantity, note }),

  /** GET /admin/inventory/low-stock  (quick list for dashboard) */
  getLowStock: () => apiClient.get<InventoryItem[]>("/admin/inventory/low-stock"),
};

// ═══════════════════════════════════════════════════════════════════
// COUPONS
// ═══════════════════════════════════════════════════════════════════

export const couponService = {
  /** GET /admin/coupons?page=&status=&type= */
  list: (params: ListParams & { status?: string; type?: string }) =>
    apiClient.get<PaginatedResponse<Coupon>>(`/admin/coupons${buildQuery(params)}`),

  /** GET /admin/coupons/:id */
  get: (id: string) => apiClient.get<Coupon>(`/admin/coupons/${id}`),

  /** POST /admin/coupons */
  create: (body: Omit<Coupon, "id" | "usedCount" | "createdAt">) =>
    apiClient.post<Coupon>("/admin/coupons", body),

  /** PUT /admin/coupons/:id */
  update: (id: string, body: Partial<Coupon>) =>
    apiClient.put<Coupon>(`/admin/coupons/${id}`, body),

  /** PATCH /admin/coupons/:id/status */
  setStatus: (id: string, status: Coupon["status"]) =>
    apiClient.patch<Coupon>(`/admin/coupons/${id}/status`, { status }),

  /** DELETE /admin/coupons/:id */
  remove: (id: string) => apiClient.delete<void>(`/admin/coupons/${id}`),
};

// ═══════════════════════════════════════════════════════════════════
// PROMOTIONS
// ═══════════════════════════════════════════════════════════════════

export const promotionService = {
  /** GET /admin/promotions?page=&status= */
  list: (params: ListParams & { status?: string }) =>
    apiClient.get<PaginatedResponse<Promotion>>(`/admin/promotions${buildQuery(params)}`),

  /** GET /admin/promotions/:id */
  get: (id: string) => apiClient.get<Promotion>(`/admin/promotions/${id}`),

  /** POST /admin/promotions */
  create: (body: Omit<Promotion, "id" | "usedCount" | "revenue" | "createdAt">) =>
    apiClient.post<Promotion>("/admin/promotions", body),

  /** PUT /admin/promotions/:id */
  update: (id: string, body: Partial<Promotion>) =>
    apiClient.put<Promotion>(`/admin/promotions/${id}`, body),

  /** PATCH /admin/promotions/:id/pause */
  pause: (id: string) =>
    apiClient.patch<Promotion>(`/admin/promotions/${id}/pause`, {}),

  /** DELETE /admin/promotions/:id */
  remove: (id: string) => apiClient.delete<void>(`/admin/promotions/${id}`),
};

// ═══════════════════════════════════════════════════════════════════
// BLOG
// ═══════════════════════════════════════════════════════════════════

export const blogService = {
  /** GET /admin/blog?page=&status=&category= */
  list: (params: ListParams & { status?: string; category?: string }) =>
    apiClient.get<PaginatedResponse<BlogPost>>(`/admin/blog${buildQuery(params)}`),

  /** GET /admin/blog/:id */
  get: (id: string) => apiClient.get<BlogPost>(`/admin/blog/${id}`),

  /** POST /admin/blog */
  create: (body: Omit<BlogPost, "id" | "viewCount" | "createdAt" | "updatedAt">) =>
    apiClient.post<BlogPost>("/admin/blog", body),

  /** PUT /admin/blog/:id */
  update: (id: string, body: Partial<BlogPost>) =>
    apiClient.put<BlogPost>(`/admin/blog/${id}`, body),

  /** DELETE /admin/blog/:id */
  remove: (id: string) => apiClient.delete<void>(`/admin/blog/${id}`),

  /** PATCH /admin/blog/:id/publish */
  publish: (id: string) =>
    apiClient.patch<BlogPost>(`/admin/blog/${id}/publish`, {}),
};

// ═══════════════════════════════════════════════════════════════════
// BANNERS
// ═══════════════════════════════════════════════════════════════════

export const bannerService = {
  /** GET /admin/banners?placement= */
  list: (params?: { placement?: string }) =>
    apiClient.get<Banner[]>(`/admin/banners${buildQuery(params ?? {})}`),

  /** POST /admin/banners */
  create: (body: Omit<Banner, "id" | "createdAt">) =>
    apiClient.post<Banner>("/admin/banners", body),

  /** PUT /admin/banners/:id */
  update: (id: string, body: Partial<Banner>) =>
    apiClient.put<Banner>(`/admin/banners/${id}`, body),

  /** PATCH /admin/banners/reorder  body: { ids: string[] } ordered list */
  reorder: (ids: string[]) =>
    apiClient.patch<void>("/admin/banners/reorder", { ids }),

  /** DELETE /admin/banners/:id */
  remove: (id: string) => apiClient.delete<void>(`/admin/banners/${id}`),
};

// ═══════════════════════════════════════════════════════════════════
// STATIC PAGES
// ═══════════════════════════════════════════════════════════════════

export const pageService = {
  /** GET /admin/pages */
  list: (params?: ListParams & { status?: string }) =>
    apiClient.get<PaginatedResponse<StaticPage>>(`/admin/pages${buildQuery(params ?? {})}`),

  /** GET /admin/pages/:id */
  get: (id: string) => apiClient.get<StaticPage>(`/admin/pages/${id}`),

  /** POST /admin/pages */
  create: (body: Omit<StaticPage, "id" | "viewCount" | "createdAt" | "updatedAt">) =>
    apiClient.post<StaticPage>("/admin/pages", body),

  /** PUT /admin/pages/:id */
  update: (id: string, body: Partial<StaticPage>) =>
    apiClient.put<StaticPage>(`/admin/pages/${id}`, body),

  /** DELETE /admin/pages/:id */
  remove: (id: string) => apiClient.delete<void>(`/admin/pages/${id}`),
};
