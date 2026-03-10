/**
 * Page skeletons for:
 *   /admin/orders        → OrdersPage
 *   /admin/inventory     → InventoryPage
 *   /admin/coupons       → CouponsPage
 *   /admin/promotions    → PromotionsPage
 *   /admin/blog          → BlogPage
 *   /admin/banners       → BannersPage
 *   /admin/pages         → StaticPagesPage
 *
 * Every page follows the same pattern:
 *   1. useApi() to load data
 *   2. useMutation() for actions
 *   3. Renders AdminLayout + the data (or LoadingState / ErrorState)
 *
 * ─────────────────────────────────────────────────────────────────
 * FILL IN YOUR OWN: Filter values, column definitions, form fields.
 * The service calls are already wired; swap the mock data for real API data.
 * ─────────────────────────────────────────────────────────────────
 */

"use client";

// ════════════════════════════════════════════════════════════════════
// ORDERS  /admin/orders
// ════════════════════════════════════════════════════════════════════
import { useState } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Button, TableWrap, TableToolbar, TablePager,
  SearchInput, Badge, LoadingState, ErrorState, EmptyState,
  Card, FormGroup, Input, Alert,
} from "@/components/admin/ui";
import { useApi, useMutation } from "@/hooks/useApi";
import {
  orderService, inventoryService, couponService,
  promotionService, blogService, bannerService, pageService,
} from "@/lib/services";
import type { Order, InventoryItem, Coupon, Promotion, BlogPost, Banner, StaticPage } from "@/types";

// ─── shared helpers ───────────────────────────────────────────────

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "#8A93B2", background: "#F8F9FC", borderBottom: "1px solid #E4E7EF", textTransform: "uppercase", whiteSpace: "nowrap" }}>
      {children}
    </th>
  );
}
function Td({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <td style={{ padding: "12px 16px", borderBottom: "1px solid #F0F2F8", fontSize: 13, verticalAlign: "middle", ...style }}>{children}</td>;
}

// ═══════════════════════════════════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════════════════════════════════

export function OrdersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [trackingNo, setTrackingNo] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => orderService.list({ page, pageSize: 20, search, status }),
    [page, search, status]
  );

  const { mutate: ship, loading: shipping } = useMutation(
    ({ id, no }: { id: string; no: string }) => orderService.ship(id, no),
    { onSuccess: () => { refetch(); setTrackingNo(""); } }
  );

  const STATUS_TABS = [
    { value: "", label: "全部" },
    { value: "preparing", label: "待出貨" },
    { value: "shipped", label: "已出貨" },
    { value: "refund_requested", label: "退貨申請" },
    { value: "completed", label: "已完成" },
  ];

  const orderBadge = (o: Order) => {
    const map: Record<string, [React.ComponentProps<typeof Badge>["variant"], string]> = {
      pending:          ["warning",  "待確認"],
      preparing:        ["pending",  "備貨中"],
      shipped:          ["shipped",  "已出貨"],
      completed:        ["done",     "已完成"],
      cancelled:        ["inactive", "已取消"],
      refund_requested: ["danger",   "退貨中"],
    };
    const [v, l] = map[o.status] ?? ["draft", o.status];
    return <Badge variant={v}>{l}</Badge>;
  };

  return (
    <AdminLayout
      title="訂單管理"
      subtitle="處理訂單、安排出貨、管理退換貨"
      actions={
        <Button variant="primary">批量出貨</Button>
      }
    >
      {/* Status tabs */}
      <div style={{ background: "#fff", border: "1px solid #E4E7EF", borderRadius: "12px 12px 0 0", overflow: "hidden" }}>
        <div style={{ padding: "0 16px", borderBottom: "1px solid #E4E7EF", display: "flex", gap: 0 }}>
          {STATUS_TABS.map((tab) => (
            <button key={tab.value} onClick={() => { setStatus(tab.value); setPage(1); }}
              style={{
                padding: "12px 16px", fontSize: 13, fontWeight: status === tab.value ? 700 : 400,
                color: status === tab.value ? "#4A6CF7" : "#8A93B2",
                borderBottom: status === tab.value ? "2px solid #4A6CF7" : "2px solid transparent",
                background: "transparent", border: "none", cursor: "pointer", whiteSpace: "nowrap",
              }}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table + panel */}
      <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 340px" : "1fr", border: "1px solid #E4E7EF", borderTop: "none", borderRadius: "0 0 12px 12px", background: "#fff", marginBottom: 20 }}>
        <div>
          <TableToolbar>
            <SearchInput placeholder="訂單編號、會員姓名..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
            <input type="date" style={{ border: "1px solid #E4E7EF", borderRadius: 6, padding: "7px 10px", fontSize: 12, outline: "none" }} />
          </TableToolbar>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.data.length === 0 && <EmptyState label="訂單" />}

          {data && data.data.length > 0 && (
            <>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead><tr>
                    <Th>訂單編號</Th><Th>下單時間</Th><Th>會員</Th><Th>金額</Th><Th>付款</Th><Th>狀態</Th>
                  </tr></thead>
                  <tbody>
                    {data.data.map((o) => (
                      <tr key={o.id} onClick={() => setSelected(o)} style={{ cursor: "pointer", background: selected?.id === o.id ? "#FAFBFF" : "" }}
                        onMouseEnter={(e) => { if (selected?.id !== o.id) e.currentTarget.style.background = "#FAFBFF"; }}
                        onMouseLeave={(e) => { if (selected?.id !== o.id) e.currentTarget.style.background = ""; }}>
                        <Td><span style={{ fontFamily: "monospace", fontSize: 12, color: "#4A6CF7", fontWeight: 600 }}>{o.orderNo}</span></Td>
                        <Td style={{ fontSize: 12, color: "#8A93B2", fontFamily: "monospace" }}>{new Date(o.createdAt).toLocaleDateString("zh-TW")}</Td>
                        <Td style={{ fontWeight: 500 }}>{o.memberName}</Td>
                        <Td><span style={{ fontFamily: "monospace", fontWeight: 700 }}>NT${o.total.toLocaleString()}</span></Td>
                        <Td><Badge variant={o.paymentStatus === "paid" ? "paid" : "pending"}>{o.paymentStatus === "paid" ? "已付款" : "待付款"}</Badge></Td>
                        <Td>{orderBadge(o)}</Td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TablePager page={page} pageSize={20} total={data.total} onPageChange={setPage} />
            </>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <div style={{ borderLeft: "1px solid #E4E7EF", background: "#F8F9FC", padding: 18, overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>訂單詳情</div>
              <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 18, color: "#8A93B2" }}>×</button>
            </div>
            <div style={{ fontSize: 11, color: "#8A93B2", fontFamily: "monospace", marginBottom: 16 }}>{selected.orderNo}</div>

            {/* Info */}
            <div style={{ marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #E4E7EF" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#8A93B2", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 8 }}>收件資訊</div>
              <div style={{ fontSize: 13, color: "#4A5270", lineHeight: 1.8 }}>
                {selected.memberName}<br />{selected.memberPhone}<br />{selected.address}
              </div>
            </div>

            {/* Items */}
            <div style={{ marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #E4E7EF" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#8A93B2", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>商品明細</div>
              {selected.items.map((item, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, fontSize: 12 }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{item.productName}</div>
                    <div style={{ color: "#8A93B2" }}>{item.variantLabel}</div>
                  </div>
                  <span style={{ fontFamily: "monospace", fontWeight: 700 }}>NT${item.subtotal.toLocaleString()}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 13, paddingTop: 10, borderTop: "1px dashed #E4E7EF" }}>
                <span>總計</span><span style={{ color: "#4A6CF7" }}>NT${selected.total.toLocaleString()}</span>
              </div>
            </div>

            {/* Ship action */}
            {selected.status === "preparing" && (
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: "#8A93B2", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>出貨操作</div>
                <div style={{ display: "flex", gap: 8 }}>
                  <Input value={trackingNo} onChange={(e) => setTrackingNo(e.target.value)} placeholder="輸入物流追蹤碼" style={{ flex: 1, fontSize: 12, padding: "7px 10px" }} />
                  <Button variant="primary" size="sm" loading={shipping} onClick={() => ship({ id: selected.id, no: trackingNo })}>出貨</Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

// ═══════════════════════════════════════════════════════════════════
// INVENTORY
// ═══════════════════════════════════════════════════════════════════

export function InventoryPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [restocking, setRestocking] = useState<InventoryItem | null>(null);
  const [qty, setQty] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => inventoryService.list({ page, pageSize: 20, search, level }),
    [page, search, level]
  );

  const { mutate: restock, loading: saving } = useMutation(
    ({ id, q }: { id: string; q: number }) => inventoryService.restock(id, q),
    { onSuccess: () => { refetch(); setRestocking(null); setQty(""); } }
  );

  const stockBadge = (item: InventoryItem) => {
    if (item.stockLevel === "critical") return <Badge variant="danger">嚴重不足</Badge>;
    if (item.stockLevel === "low")      return <Badge variant="warning">庫存偏低</Badge>;
    if (item.stockLevel === "abundant") return <Badge variant="active">充足</Badge>;
    return <Badge variant="done">正常</Badge>;
  };

  const pct = (item: InventoryItem) => Math.min(100, Math.round((item.stock / item.safetyStock) * 100));

  return (
    <AdminLayout
      title="庫存管理"
      subtitle="監控各 SKU 庫存狀況，設定安全庫存水位"
      actions={<Button variant="primary">新增入庫</Button>}
    >
      {data && data.data.some((i) => i.stockLevel === "critical" || i.stockLevel === "low") && (
        <Alert type="warning">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          <span>目前有 <strong>{data.data.filter((i) => i.stockLevel === "critical" || i.stockLevel === "low").length} 件</strong> SKU 低於安全庫存，請盡快補貨</span>
        </Alert>
      )}

      <TableWrap>
        <TableToolbar>
          <SearchInput placeholder="搜尋商品 / SKU..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <select value={level} onChange={(e) => { setLevel(e.target.value); setPage(1); }}
            style={{ background: "#fff", border: "1px solid #E4E7EF", borderRadius: 6, padding: "7px 10px", fontSize: 12, color: "#4A5270", outline: "none", fontFamily: "inherit" }}>
            <option value="">全部狀態</option>
            <option value="critical">嚴重不足</option>
            <option value="low">庫存偏低</option>
            <option value="normal">正常</option>
            <option value="abundant">充足</option>
          </select>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="庫存" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>商品 / SKU</Th><Th>現有庫存</Th><Th>庫存狀況</Th><Th>安全庫存</Th><Th>最後入庫</Th><Th>倉庫</Th><Th>操作</Th></tr></thead>
                <tbody>
                  {data.data.map((item) => (
                    <tr key={item.variantId} style={{ borderBottom: "1px solid #F0F2F8", background: item.stockLevel === "critical" ? "#FFF7ED" : "" }}>
                      <Td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{item.productName} — {item.variantLabel}</div>
                        <div style={{ fontSize: 11, color: "#8A93B2" }}>{item.sku}</div>
                      </Td>
                      <Td><span style={{ fontSize: 16, fontFamily: "monospace", fontWeight: 700, color: item.stockLevel === "critical" ? "#EF4444" : item.stockLevel === "low" ? "#F59E0B" : "#22C55E" }}>{item.stock}</span></Td>
                      <Td>
                        <div style={{ minWidth: 120 }}>
                          <div style={{ height: 5, background: "#F1F3F8", borderRadius: 3, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${pct(item)}%`, borderRadius: 3, background: item.stockLevel === "critical" ? "#EF4444" : item.stockLevel === "low" ? "#F59E0B" : "#22C55E" }} />
                          </div>
                          <div style={{ fontSize: 10, color: "#8A93B2", marginTop: 3, fontFamily: "monospace" }}>{pct(item)}%</div>
                        </div>
                      </Td>
                      <Td style={{ fontFamily: "monospace" }}>{item.safetyStock}</Td>
                      <Td style={{ fontSize: 12, color: "#8A93B2" }}>{item.lastRestockedAt ? new Date(item.lastRestockedAt).toLocaleDateString("zh-TW") : "—"}</Td>
                      <Td style={{ fontSize: 12 }}>{item.warehouse}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Button variant="primary" size="sm" onClick={() => setRestocking(item)}>入庫</Button>
                          <Button variant="outline" size="sm">記錄</Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePager page={page} pageSize={20} total={data.total} onPageChange={setPage} />
          </>
        )}
      </TableWrap>

      {/* Restock modal (simple inline) */}
      {restocking && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <Card style={{ width: 400 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>新增入庫</div>
            <div style={{ fontSize: 12, color: "#8A93B2", marginBottom: 16 }}>{restocking.productName} — {restocking.variantLabel}</div>
            <FormGroup label="入庫數量" required>
              <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" />
            </FormGroup>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <Button variant="primary" loading={saving} onClick={() => restock({ id: restocking.variantId, q: Number(qty) })}>確認入庫</Button>
              <Button variant="outline" onClick={() => setRestocking(null)}>取消</Button>
            </div>
          </Card>
        </div>
      )}
    </AdminLayout>
  );
}

// ═══════════════════════════════════════════════════════════════════
// COUPONS
// ═══════════════════════════════════════════════════════════════════

export function CouponsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => couponService.list({ page, pageSize: 20, search, status }),
    [page, search, status]
  );

  const { mutate: setStatus_ } = useMutation(
    ({ id, s }: { id: string; s: Coupon["status"] }) => couponService.setStatus(id, s),
    { onSuccess: refetch }
  );

  const couponBadge = (c: Coupon) => {
    if (c.status === "active")   return <Badge variant="active">啟用中</Badge>;
    if (c.status === "expired")  return <Badge variant="inactive">已到期</Badge>;
    return <Badge variant="draft">已停用</Badge>;
  };

  const pct = (c: Coupon) =>
    c.usageLimit ? Math.round((c.usedCount / c.usageLimit) * 100) : 100;

  return (
    <AdminLayout
      title="優惠碼管理"
      subtitle="建立與管理折扣碼，設定使用條件及有效期限"
      actions={<Button variant="primary">建立優惠碼</Button>}
    >
      <TableWrap>
        <TableToolbar>
          <SearchInput placeholder="搜尋優惠碼名稱..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            style={{ background: "#fff", border: "1px solid #E4E7EF", borderRadius: 6, padding: "7px 10px", fontSize: 12, color: "#4A5270", outline: "none", fontFamily: "inherit" }}>
            <option value="">全部狀態</option>
            <option value="active">啟用中</option>
            <option value="inactive">已停用</option>
            <option value="expired">已到期</option>
          </select>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="優惠碼" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>優惠碼</Th><Th>類型</Th><Th>折扣</Th><Th>最低消費</Th><Th>使用進度</Th><Th>有效期限</Th><Th>狀態</Th><Th>操作</Th></tr></thead>
                <tbody>
                  {data.data.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid #F0F2F8" }}>
                      <Td>
                        <div style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 700, color: "#4A6CF7" }}>{c.code}</div>
                        <div style={{ fontSize: 11, color: "#8A93B2" }}>{c.name}</div>
                      </Td>
                      <Td style={{ fontSize: 12 }}>
                        {c.discountType === "percentage" ? "百分比" : c.discountType === "fixed" ? "固定金額" : "免運費"}
                      </Td>
                      <Td>
                        <span style={{ fontSize: 14, fontWeight: 700, color: "#4A6CF7" }}>
                          {c.discountType === "percentage" ? `${c.discountValue}% OFF` : c.discountType === "fixed" ? `-NT$${c.discountValue}` : "免運"}
                        </span>
                      </Td>
                      <Td style={{ fontFamily: "monospace" }}>{c.minOrderAmount ? `NT$${c.minOrderAmount.toLocaleString()}` : "—"}</Td>
                      <Td>
                        <div style={{ minWidth: 120 }}>
                          <div style={{ fontSize: 12, fontFamily: "monospace", marginBottom: 3 }}>
                            {c.usedCount} / {c.usageLimit ?? "∞"}
                          </div>
                          <div style={{ height: 4, background: "#F1F3F8", borderRadius: 2, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${pct(c)}%`, borderRadius: 2, background: pct(c) >= 90 ? "#EF4444" : "#4A6CF7" }} />
                          </div>
                        </div>
                      </Td>
                      <Td style={{ fontSize: 12, color: "#8A93B2" }}>{c.endAt ? new Date(c.endAt).toLocaleDateString("zh-TW") : "無限制"}</Td>
                      <Td>{couponBadge(c)}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Button variant="outline" size="sm">編輯</Button>
                          {c.status === "active"
                            ? <Button variant="outline" size="sm" onClick={() => setStatus_({ id: c.id, s: "inactive" })}>停用</Button>
                            : <Button variant="outline" size="sm" onClick={() => setStatus_({ id: c.id, s: "active" })}>啟用</Button>
                          }
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePager page={page} pageSize={20} total={data.total} onPageChange={setPage} />
          </>
        )}
      </TableWrap>
    </AdminLayout>
  );
}

// ═══════════════════════════════════════════════════════════════════
// PROMOTIONS
// ═══════════════════════════════════════════════════════════════════

export function PromotionsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => promotionService.list({ page, pageSize: 20, status }),
    [page, status]
  );

  const { mutate: pause } = useMutation(
    (id: string) => promotionService.pause(id),
    { onSuccess: refetch }
  );

  const promoBadge = (p: Promotion) => {
    if (p.status === "active")    return <Badge variant="active">進行中</Badge>;
    if (p.status === "scheduled") return <Badge variant="pending">即將開始</Badge>;
    if (p.status === "paused")    return <Badge variant="draft">暫停</Badge>;
    return <Badge variant="inactive">已結束</Badge>;
  };

  const pct = (p: Promotion) =>
    p.targetCount ? Math.min(100, Math.round((p.usedCount / p.targetCount) * 100)) : 100;

  return (
    <AdminLayout
      title="促銷活動"
      subtitle="規劃限時特賣、滿額折扣、買一送一等促銷方案"
      actions={<Button variant="primary">建立活動</Button>}
    >
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[{ v: "", l: "全部" }, { v: "active", l: "進行中" }, { v: "scheduled", l: "即將開始" }, { v: "ended", l: "已結束" }].map(({ v, l }) => (
          <button key={v} onClick={() => { setStatus(v); setPage(1); }}
            style={{ padding: "6px 16px", borderRadius: 20, fontSize: 12, fontWeight: status === v ? 700 : 400, cursor: "pointer", border: "1px solid", borderColor: status === v ? "#4A6CF7" : "#E4E7EF", background: status === v ? "#EEF2FF" : "#fff", color: status === v ? "#4A6CF7" : "#4A5270" }}>
            {l}
          </button>
        ))}
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {data && data.data.length === 0 && <EmptyState label="促銷活動" />}

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {data?.data.map((p) => (
          <Card key={p.id}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</div>
                  {promoBadge(p)}
                </div>
                <div style={{ fontSize: 12, color: "#8A93B2", marginBottom: 12 }}>
                  {p.startAt ? new Date(p.startAt).toLocaleDateString("zh-TW") : "—"}
                  {p.endAt ? ` – ${new Date(p.endAt).toLocaleDateString("zh-TW")}` : " · 長期活動"}
                  {" · "}{p.discountType === "percentage" ? `${p.discountValue}%` : `NT$${p.discountValue}`} 折扣
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 12 }}>
                  {[
                    { l: "使用次數", v: p.usedCount.toLocaleString() },
                    { l: "帶動收益", v: `NT$${(p.revenue / 1000).toFixed(0)}K` },
                    { l: "達成率", v: `${pct(p)}%` },
                    { l: "目標", v: p.targetCount ? p.targetCount.toLocaleString() : "—" },
                  ].map(({ l, v }) => (
                    <div key={l}>
                      <div style={{ fontSize: 10, color: "#8A93B2", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 4 }}>{l}</div>
                      <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "Inter,monospace" }}>{v}</div>
                    </div>
                  ))}
                </div>
                {p.targetCount && (
                  <div>
                    <div style={{ height: 5, background: "#F1F3F8", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct(p)}%`, borderRadius: 3, background: "#4A6CF7" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#8A93B2", marginTop: 3 }}>
                      <span>目標 {p.targetCount} 次</span><span>{pct(p)}% 完成</span>
                    </div>
                  </div>
                )}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                <Button variant="outline" size="sm">編輯</Button>
                {p.status === "active" && <Button variant="outline" size="sm" onClick={() => pause(p.id)}>暫停</Button>}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </AdminLayout>
  );
}

// ═══════════════════════════════════════════════════════════════════
// BLOG
// ═══════════════════════════════════════════════════════════════════

export function BlogPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => blogService.list({ page, pageSize: 20, search, status }),
    [page, search, status]
  );

  const { mutate: publish } = useMutation(
    (id: string) => blogService.publish(id),
    { onSuccess: refetch }
  );

  const postBadge = (p: BlogPost) => {
    if (p.status === "published")  return <Badge variant="active">已發布</Badge>;
    if (p.status === "scheduled")  return <Badge variant="pending">排程發布</Badge>;
    return <Badge variant="draft">草稿</Badge>;
  };

  return (
    <AdminLayout
      title="部落格文章"
      subtitle="撰寫與管理商店部落格，提升 SEO 與品牌內容"
      actions={<Button variant="primary">撰寫文章</Button>}
    >
      <TableWrap>
        <TableToolbar>
          <SearchInput placeholder="搜尋文章標題..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            style={{ background: "#fff", border: "1px solid #E4E7EF", borderRadius: 6, padding: "7px 10px", fontSize: 12, color: "#4A5270", outline: "none", fontFamily: "inherit" }}>
            <option value="">全部狀態</option>
            <option value="published">已發布</option>
            <option value="draft">草稿</option>
            <option value="scheduled">排程</option>
          </select>
          <span style={{ marginLeft: "auto", fontSize: 12, color: "#8A93B2" }}>共 {data?.total ?? "—"} 篇</span>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="文章" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>文章標題</Th><Th>分類</Th><Th>作者</Th><Th>觀看數</Th><Th>發布日期</Th><Th>狀態</Th><Th>操作</Th></tr></thead>
                <tbody>
                  {data.data.map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #F0F2F8" }}>
                      <Td>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{p.title}</div>
                        <div style={{ fontSize: 11, color: "#8A93B2" }}>{p.tags.join(" / ")}</div>
                      </Td>
                      <Td style={{ fontSize: 12, color: "#4A5270" }}>{p.category}</Td>
                      <Td style={{ fontSize: 12 }}>{p.author}</Td>
                      <Td style={{ fontFamily: "monospace", fontWeight: 700 }}>{p.viewCount.toLocaleString()}</Td>
                      <Td style={{ fontSize: 12, color: "#8A93B2" }}>
                        {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString("zh-TW")
                          : p.scheduledAt ? `排程 ${new Date(p.scheduledAt).toLocaleDateString("zh-TW")}` : "—"}
                      </Td>
                      <Td>{postBadge(p)}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Button variant="outline" size="sm">編輯</Button>
                          {p.status === "draft" && <Button variant="primary" size="sm" onClick={() => publish(p.id)}>發布</Button>}
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePager page={page} pageSize={20} total={data.total} onPageChange={setPage} />
          </>
        )}
      </TableWrap>
    </AdminLayout>
  );
}

// ═══════════════════════════════════════════════════════════════════
// BANNERS
// ═══════════════════════════════════════════════════════════════════

export function BannersPage() {
  const { data, loading, error, refetch } = useApi(
    () => bannerService.list(),
    []
  );

  const { mutate: update } = useMutation(
    ({ id, status }: { id: string; status: Banner["status"] }) =>
      bannerService.update(id, { status }),
    { onSuccess: refetch }
  );

  const { mutate: remove } = useMutation(
    (id: string) => bannerService.remove(id),
    { onSuccess: refetch }
  );

  return (
    <AdminLayout
      title="橫幅 Banner 管理"
      subtitle="管理首頁輪播橫幅、分類頁 Banner 及活動廣告圖"
      actions={<Button variant="primary">新增 Banner</Button>}
    >
      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {data && data.length === 0 && <EmptyState label="Banner" />}

      {data && data.length > 0 && (
        <Card>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>首頁輪播 Banner</div>
          <div style={{ fontSize: 12, color: "#8A93B2", marginBottom: 16 }}>建議尺寸 1920×600px · 最多 5 張</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {data.map((banner) => (
              <div key={banner.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, border: "1px solid #E4E7EF", borderRadius: 8, background: "#F8F9FC" }}>
                {banner.imageUrl
                  ? <img src={banner.imageUrl} alt={banner.name} style={{ width: 120, height: 44, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
                  : <div style={{ width: 120, height: 44, background: "#E4E7EF", borderRadius: 6, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#8A93B2" }}>無圖片</div>
                }
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{banner.name}</div>
                  <div style={{ fontSize: 11, color: "#8A93B2", marginTop: 2 }}>
                    {banner.linkUrl ? `連結：${banner.linkUrl}` : "無連結"} · 順序 #{banner.sortOrder}
                  </div>
                </div>
                <Badge variant={banner.status === "visible" ? "active" : "draft"}>
                  {banner.status === "visible" ? "顯示中" : "已隱藏"}
                </Badge>
                <div style={{ display: "flex", gap: 6 }}>
                  <Button variant="outline" size="sm">編輯</Button>
                  <Button variant="outline" size="sm" onClick={() => update({ id: banner.id, status: banner.status === "visible" ? "hidden" : "visible" })}>
                    {banner.status === "visible" ? "隱藏" : "顯示"}
                  </Button>
                  <Button variant="outline" size="sm" style={{ color: "#EF4444", borderColor: "#EF4444" }} onClick={() => remove(banner.id)}>刪除</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </AdminLayout>
  );
}

// ═══════════════════════════════════════════════════════════════════
// STATIC PAGES
// ═══════════════════════════════════════════════════════════════════

export function StaticPagesPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => pageService.list({ page, pageSize: 20, status }),
    [page, status]
  );

  const { mutate: remove } = useMutation(
    (id: string) => pageService.remove(id),
    { onSuccess: refetch }
  );

  return (
    <AdminLayout
      title="靜態頁面"
      subtitle="管理關於我們、運送說明、退換貨政策等固定頁面"
      actions={<Button variant="primary">新增頁面</Button>}
    >
      <TableWrap>
        <TableToolbar>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            style={{ background: "#fff", border: "1px solid #E4E7EF", borderRadius: 6, padding: "7px 10px", fontSize: 12, color: "#4A5270", outline: "none", fontFamily: "inherit" }}>
            <option value="">全部狀態</option>
            <option value="published">已發布</option>
            <option value="draft">草稿</option>
          </select>
          <span style={{ marginLeft: "auto", fontSize: 12, color: "#8A93B2" }}>共 {data?.total ?? "—"} 個頁面</span>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="頁面" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><Th>頁面標題</Th><Th>URL 路徑</Th><Th>最後修改</Th><Th>瀏覽次數</Th><Th>狀態</Th><Th>操作</Th></tr></thead>
                <tbody>
                  {data.data.map((p: StaticPage) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #F0F2F8" }}>
                      <Td><div style={{ fontWeight: 600, fontSize: 13 }}>{p.title}</div></Td>
                      <Td><span style={{ fontFamily: "monospace", fontSize: 12, color: "#4A6CF7" }}>/pages/{p.slug}</span></Td>
                      <Td style={{ fontSize: 12, color: "#8A93B2" }}>{new Date(p.updatedAt).toLocaleDateString("zh-TW")}</Td>
                      <Td style={{ fontFamily: "monospace", fontWeight: 700 }}>{p.viewCount.toLocaleString()}</Td>
                      <Td><Badge variant={p.status === "published" ? "active" : "draft"}>{p.status === "published" ? "已發布" : "草稿"}</Badge></Td>
                      <Td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <Button variant="outline" size="sm">編輯</Button>
                          <Button variant="outline" size="sm" style={{ color: "#EF4444", borderColor: "#EF4444" }} onClick={() => remove(p.id)}>刪除</Button>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePager page={page} pageSize={20} total={data.total} onPageChange={setPage} />
          </>
        )}
      </TableWrap>
    </AdminLayout>
  );
}
