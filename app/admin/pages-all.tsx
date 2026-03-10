"use client";

import { useState } from "react";
import AdminLayout from "@/components/admin/AdminPageLayout";
import {
  Button, Card, TableWrap, TableToolbar, TablePager,
  SearchInput, FilterSelect, Badge, LoadingState, ErrorState, EmptyState,
  FormGroup, Input, Textarea, NativeSelect, SectionTitle, Toggle,
  Alert, UploadZone, RichTextEditor, StockBar, Modal,
} from "@/components/admin/ui";
import { useApi, useMutation } from "@/hooks/useApi";
import {
  orderService, inventoryService, couponService,
  promotionService, blogService, bannerService, pageService,
} from "@/lib/services";
import type { Order, InventoryItem, Coupon, Promotion, BlogPost, Banner, StaticPage } from "@/types/admin";
import Link from "next/link";

// ─── shared row helpers ───────────────────────────────────────────
function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={className} style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text3)", background: "var(--sidebar)", borderBottom: "1px solid var(--border)", textTransform: "uppercase" as const, letterSpacing: ".5px", whiteSpace: "nowrap" as const }}>{children}</th>;
}
function Td({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return <td className={className} style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-l)", fontSize: 13, verticalAlign: "middle" as const, ...style }}>{children}</td>;
}

// ════════════════════════════════════════════════════════════════
// ORDERS
// ════════════════════════════════════════════════════════════════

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

  const TABS = [
    { value: "", label: "全部" },
    { value: "preparing", label: "待出貨" },
    { value: "shipped", label: "已出貨" },
    { value: "refund_requested", label: "退貨申請" },
    { value: "completed", label: "已完成" },
  ];

  const orderBadge = (o: Order) => {
    const map: Record<string, [React.ComponentProps<typeof Badge>["variant"], string]> = {
      pending: ["warning", "待確認"], preparing: ["pending", "備貨中"],
      shipped: ["shipped", "已出貨"], completed: ["done", "已完成"],
      cancelled: ["inactive", "已取消"], refund_requested: ["danger", "退貨中"],
    };
    const [v, l] = map[o.status] ?? ["draft", o.status];
    return <Badge variant={v}>{l}</Badge>;
  };

  return (
    <AdminLayout title="訂單管理" subtitle="處理訂單、安排出貨、管理退換貨"
      actions={<Button variant="primary">批量出貨</Button>}>

      {/* Status tabs */}
      <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: "var(--rlg) var(--rlg) 0 0", overflow: "hidden" }}>
        <div style={{ padding: "0 16px", borderBottom: "1px solid var(--border)", display: "flex" }}>
          {TABS.map((tab) => (
            <button key={tab.value} onClick={() => { setStatus(tab.value); setPage(1); }}
              style={{ padding: "12px 16px", fontSize: 13, fontWeight: status === tab.value ? 700 : 400, color: status === tab.value ? "var(--primary)" : "var(--text3)", borderBottom: status === tab.value ? "2px solid var(--primary)" : "2px solid transparent", background: "transparent", border: "none", borderBottomStyle: "solid", cursor: "pointer", whiteSpace: "nowrap", fontFamily: "inherit" }}>
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: selected ? "1fr 340px" : "1fr", border: "1px solid var(--border)", borderTop: "none", borderRadius: "0 0 var(--rlg) var(--rlg)", background: "#fff", marginBottom: 20, boxShadow: "var(--shadow-sm)" }}>
        <div>
          <div className="tbl-toolbar">
            <SearchInput placeholder="訂單編號、會員姓名..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
            <input type="date" className="flt" />
            <FilterSelect value="" onChange={() => {}}>
              <option value="">全部付款</option>
              <option value="paid">已付款</option>
              <option value="pending">待付款</option>
            </FilterSelect>
            <span className="tbl-count">共 {data?.total ?? "—"} 筆</span>
          </div>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.data.length === 0 && <EmptyState label="訂單" />}

          {data && data.data.length > 0 && (
            <>
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead><tr><Th>訂單編號</Th><Th>下單時間</Th><Th>會員</Th><Th>商品數</Th><Th>金額</Th><Th>付款</Th><Th>狀態</Th></tr></thead>
                  <tbody>
                    {data.data.map((o) => (
                      <tr key={o.id} onClick={() => setSelected(o)} style={{ cursor: "pointer", background: selected?.id === o.id ? "#FAFBFF" : "" }}>
                        <Td><span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--primary)", fontWeight: 600 }}>{o.orderNo}</span></Td>
                        <Td style={{ fontSize: 12, color: "var(--text3)" }}>{new Date(o.createdAt).toLocaleDateString("zh-TW")}</Td>
                        <Td style={{ fontWeight: 500 }}>{o.memberName}</Td>
                        <Td style={{ color: "var(--text3)" }}>{o.items.length} 件</Td>
                        <Td><span className="mono fw7">NT${o.total.toLocaleString()}</span></Td>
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
          <div style={{ borderLeft: "1px solid var(--border)", background: "var(--sidebar)", padding: 18, overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>訂單詳情</div>
              <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "var(--text3)" }}>×</button>
            </div>
            <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "monospace", marginBottom: 16 }}>{selected.orderNo}</div>

            <div style={{ marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 8 }}>收件資訊</div>
              <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.8 }}>
                {selected.memberName}<br />{selected.memberPhone}<br />{selected.address}
              </div>
            </div>

            <div style={{ marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 10 }}>商品明細</div>
              {selected.items.map((item, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, fontSize: 12, gap: 8 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500 }}>{item.productName}</div>
                    <div style={{ color: "var(--text3)" }}>{item.variantLabel}</div>
                  </div>
                  <span className="mono fw7">NT${item.subtotal.toLocaleString()}</span>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 700, paddingTop: 10, borderTop: "1px dashed var(--border)" }}>
                <span>總計</span><span className="c-primary">NT${selected.total.toLocaleString()}</span>
              </div>
            </div>

            {/* Timeline */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 12 }}>訂單時間軸</div>
              <div className="tl-wrap">
                {[
                  { done: true, label: "訂單建立", time: selected.createdAt },
                  { done: selected.paymentStatus === "paid", label: "付款完成", time: selected.paymentStatus === "paid" ? selected.updatedAt : "" },
                  { done: selected.status !== "pending" && selected.status !== "preparing", label: "出貨完成", time: selected.trackingNo ? selected.updatedAt : "" },
                  { done: selected.status === "completed", label: "訂單完成", time: selected.status === "completed" ? selected.updatedAt : "" },
                ].map((step, i, arr) => (
                  <div key={i} className="tl-item">
                    <div className="tl-dot-col">
                      <div className={`tl-dot ${step.done ? "done" : "idle"}`}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} style={{ width: 11, height: 11 }}>
                          <polyline points="20 6 9 17 4 12"/>
                        </svg>
                      </div>
                      {i < arr.length - 1 && <div className="tl-line" />}
                    </div>
                    <div className="tl-body">
                      <div className="tl-title" style={{ color: step.done ? "var(--text)" : "var(--text3)" }}>{step.label}</div>
                      {step.time && <div className="tl-time">{new Date(step.time).toLocaleString("zh-TW")}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {selected.status === "preparing" && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)", marginBottom: 8 }}>出貨操作</div>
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

// ════════════════════════════════════════════════════════════════
// INVENTORY
// ════════════════════════════════════════════════════════════════

export function InventoryPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [restocking, setRestocking] = useState<InventoryItem | null>(null);
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => inventoryService.list({ page, pageSize: 20, search, level }),
    [page, search, level]
  );
  const { mutate: restock, loading: saving } = useMutation(
    ({ id, q, n }: { id: string; q: number; n: string }) => inventoryService.restock(id, q, n),
    { onSuccess: () => { refetch(); setRestocking(null); setQty(""); setNote(""); } }
  );

  const pct = (item: InventoryItem) => Math.min(100, Math.round((item.stock / Math.max(item.safetyStock, 1)) * 100));
  const barColor = (item: InventoryItem) =>
    item.stockLevel === "critical" ? "var(--danger)" : item.stockLevel === "low" ? "var(--warning)" : "var(--success)";

  const lowCount = data?.data.filter((i) => i.stockLevel === "critical" || i.stockLevel === "low").length ?? 0;

  return (
    <AdminLayout title="庫存管理" subtitle="監控各 SKU 庫存狀況，設定安全庫存水位"
      actions={<Button variant="primary">新增入庫單</Button>}>

      {/* KPI */}
      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { label: "總 SKU 數", value: data?.total ?? "—", sub: "個品項規格", color: "var(--primary)" },
          { label: "嚴重不足", value: data?.data.filter((i) => i.stockLevel === "critical").length ?? "—", sub: "需立即補貨", color: "var(--danger)" },
          { label: "庫存偏低", value: data?.data.filter((i) => i.stockLevel === "low").length ?? "—", sub: "低於安全水位", color: "var(--warning)" },
          { label: "庫存充足", value: data?.data.filter((i) => i.stockLevel === "normal" || i.stockLevel === "abundant").length ?? "—", sub: "正常水位", color: "var(--success)" },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="card" style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "Inter,sans-serif", color }}>{value}</div>
            <div style={{ fontSize: 12, color: "var(--text3)" }}>{sub}</div>
          </div>
        ))}
      </div>

      {lowCount > 0 && (
        <Alert type="warning">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0, marginTop: 1 }}>
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
          </svg>
          目前有 <strong>{lowCount} 件</strong> SKU 低於安全庫存，請盡快安排補貨
        </Alert>
      )}

      <TableWrap>
        <TableToolbar>
          <SearchInput placeholder="搜尋商品 / SKU..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <FilterSelect value={level} onChange={(v) => { setLevel(v); setPage(1); }}>
            <option value="">全部狀態</option>
            <option value="critical">嚴重不足</option>
            <option value="low">庫存偏低</option>
            <option value="normal">正常</option>
            <option value="abundant">充足</option>
          </FilterSelect>
          <span className="tbl-count">共 {data?.total ?? "—"} 筆</span>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="庫存" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead><tr><Th>商品 / SKU</Th><Th>現有庫存</Th><Th>庫存狀況</Th><Th>安全水位</Th><Th>最後入庫</Th><Th>倉庫</Th><Th>操作</Th></tr></thead>
                <tbody>
                  {data.data.map((item) => (
                    <tr key={item.variantId} style={{ background: item.stockLevel === "critical" ? "#FFF7ED" : "" }}>
                      <Td>
                        <div className="fw6">{item.productName}</div>
                        <div style={{ fontSize: 11, color: "var(--text3)" }}>{item.sku} · {item.variantLabel}</div>
                      </Td>
                      <Td>
                        <span style={{ fontSize: 18, fontFamily: "monospace", fontWeight: 700, color: barColor(item) }}>{item.stock}</span>
                      </Td>
                      <Td>
                        <div style={{ minWidth: 130 }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                            <Badge variant={item.stockLevel === "critical" ? "danger" : item.stockLevel === "low" ? "warning" : "active"}>
                              {item.stockLevel === "critical" ? "嚴重不足" : item.stockLevel === "low" ? "庫存偏低" : item.stockLevel === "abundant" ? "充足" : "正常"}
                            </Badge>
                            <span style={{ fontSize: 10, color: "var(--text3)", fontFamily: "monospace" }}>{pct(item)}%</span>
                          </div>
                          <div className="stock-bar"><div className="stock-fill" style={{ width: `${pct(item)}%`, background: barColor(item) }} /></div>
                        </div>
                      </Td>
                      <Td className="mono">{item.safetyStock}</Td>
                      <Td style={{ fontSize: 12, color: "var(--text3)" }}>{item.lastRestockedAt ? new Date(item.lastRestockedAt).toLocaleDateString("zh-TW") : "—"}</Td>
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

      {/* Restock modal */}
      {restocking && (
        <Modal title="新增入庫" onClose={() => setRestocking(null)}>
          <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16, paddingBottom: 12, borderBottom: "1px solid var(--border)" }}>
            {restocking.productName} — {restocking.variantLabel}
            <span className="mono" style={{ marginLeft: 8, color: "var(--text3)" }}>現有：{restocking.stock}</span>
          </div>
          <FormGroup label="入庫數量" required>
            <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0" />
          </FormGroup>
          <FormGroup label="備註">
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="例：廠商補貨、盤點調整" />
          </FormGroup>
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <Button variant="primary" loading={saving} onClick={() => restock({ id: restocking.variantId, q: Number(qty), n: note })}>確認入庫</Button>
            <Button variant="outline" onClick={() => setRestocking(null)}>取消</Button>
          </div>
        </Modal>
      )}
    </AdminLayout>
  );
}

// ════════════════════════════════════════════════════════════════
// COUPONS
// ════════════════════════════════════════════════════════════════

export function CouponsPage() {
  const [view, setView] = useState<"list" | "form">("list");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  // form state
  const [form, setForm] = useState({
    code: "", name: "", discountType: "percentage" as Coupon["discountType"],
    discountValue: 10, minOrderAmount: 0, usageLimit: "",
    usagePerUser: "", startAt: "", endAt: "", applicableTo: "all",
    isNewMemberOnly: true, stackable: false, excludeSale: true,
  });
  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const { data, loading, error, refetch } = useApi(
    () => couponService.list({ page, pageSize: 20, search, status }),
    [page, search, status]
  );
  const { mutate: setStatus_ } = useMutation(
    ({ id, s }: { id: string; s: Coupon["status"] }) => couponService.setStatus(id, s),
    { onSuccess: refetch }
  );
  const { mutate: create, loading: creating, error: createErr } = useMutation(
    () => couponService.create({
      ...form,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
      usagePerUser: form.usagePerUser ? Number(form.usagePerUser) : undefined,
      minOrderAmount: form.minOrderAmount || undefined,
      startAt: form.startAt || undefined,
      endAt: form.endAt || undefined,
      status: "active",
    } as never),
    { onSuccess: () => { refetch(); setView("list"); } }
  );

  const pct = (c: Coupon) => c.usageLimit ? Math.round((c.usedCount / c.usageLimit) * 100) : 100;

  return (
    <AdminLayout title="優惠碼管理" subtitle="建立與管理折扣碼，設定使用條件及有效期限"
      actions={view === "list" ? <Button variant="primary" onClick={() => setView("form")}>+ 建立優惠碼</Button> : undefined}>

      {/* KPI */}
      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { label: "啟用中的優惠碼", value: "12", sub: "共 20 個優惠碼", color: "var(--primary)" },
          { label: "本月使用次數", value: "1,712", sub: "+23.4% 較上月", color: "var(--success)" },
          { label: "本月折抵金額", value: "NT$48,620", sub: "帶動營收 NT$320K", color: "var(--warning)" },
          { label: "即將到期", value: "3", sub: "7 天內到期", color: "var(--danger)" },
        ].map(({ label, value, sub, color }) => (
          <div key={label} className="card" style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "Inter,sans-serif", color }}>{value}</div>
            <div style={{ fontSize: 12, color: "var(--text3)" }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {(["list", "form"] as const).map((v) => (
          <button key={v} onClick={() => setView(v)} className={`btn ${view === v ? "btn-primary" : "btn-outline"} btn-sm`}>
            {v === "list" ? "← 返回列表" : "建立優惠碼"}
          </button>
        ))}
      </div>

      {view === "list" && (
        <TableWrap>
          <TableToolbar>
            <SearchInput placeholder="搜尋優惠碼名稱..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
            <FilterSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }}>
              <option value="">全部狀態</option>
              <option value="active">啟用中</option>
              <option value="inactive">已停用</option>
              <option value="expired">已到期</option>
            </FilterSelect>
            <FilterSelect value="" onChange={() => {}}>
              <option value="">全部類型</option>
              <option value="percentage">百分比折扣</option>
              <option value="fixed">固定金額</option>
              <option value="free_shipping">免運費</option>
            </FilterSelect>
            <span className="tbl-count">共 {data?.total ?? "—"} 筆</span>
          </TableToolbar>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.data.length === 0 && <EmptyState label="優惠碼" />}

          {data && data.data.length > 0 && (
            <>
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead><tr><Th>優惠碼</Th><Th>折扣</Th><Th>最低消費</Th><Th>使用進度</Th><Th>有效期限</Th><Th>狀態</Th><Th>操作</Th></tr></thead>
                  <tbody>
                    {data.data.map((c) => {
                      const p = pct(c);
                      return (
                        <tr key={c.id}>
                          <Td>
                            <div style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 700, color: c.status === "expired" ? "var(--text3)" : "var(--primary)" }}>{c.code}</div>
                            <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.name}</div>
                          </Td>
                          <Td>
                            <span style={{ fontSize: 14, fontWeight: 700, color: "var(--primary)" }}>
                              {c.discountType === "percentage" ? `${c.discountValue}% OFF` : c.discountType === "fixed" ? `-NT$${c.discountValue}` : "免運"}
                            </span>
                          </Td>
                          <Td className="mono">{c.minOrderAmount ? `NT$${c.minOrderAmount.toLocaleString()}` : "—"}</Td>
                          <Td>
                            <div style={{ minWidth: 130 }}>
                              <div style={{ fontSize: 12, fontFamily: "monospace", marginBottom: 4 }}>{c.usedCount} / {c.usageLimit ?? "無上限"}</div>
                              <div className="progress-track">
                                <div className="progress-fill" style={{ width: `${p}%`, background: p >= 100 ? "var(--danger)" : p >= 80 ? "var(--warning)" : "var(--success)" }} />
                              </div>
                            </div>
                          </Td>
                          <Td style={{ fontSize: 12, color: "var(--text3)" }}>{c.endAt ? new Date(c.endAt).toLocaleDateString("zh-TW") : "無限制"}</Td>
                          <Td>
                            <Badge variant={c.status === "active" ? "active" : c.status === "expired" ? "inactive" : "draft"}>
                              {c.status === "active" ? "啟用中" : c.status === "expired" ? "已到期" : "已停用"}
                            </Badge>
                          </Td>
                          <Td>
                            <div style={{ display: "flex", gap: 6 }}>
                              <Button variant="outline" size="xs">編輯</Button>
                              {c.status === "active"
                                ? <Button variant="outline" size="xs" onClick={() => setStatus_({ id: c.id, s: "inactive" })}>停用</Button>
                                : c.status !== "expired"
                                ? <Button variant="outline" size="xs" onClick={() => setStatus_({ id: c.id, s: "active" })}>啟用</Button>
                                : <Button variant="outline" size="xs">複製</Button>}
                            </div>
                          </Td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <TablePager page={page} pageSize={20} total={data.total} onPageChange={setPage} />
            </>
          )}
        </TableWrap>
      )}

      {view === "form" && (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <Button variant="outline" size="sm" onClick={() => setView("list")}>← 返回列表</Button>
            <div style={{ fontSize: 16, fontWeight: 700 }}>建立優惠碼</div>
          </div>
          <div className="g21" style={{ alignItems: "start" }}>
            {/* Form */}
            <div className="card">
              <SectionTitle>優惠碼設定</SectionTitle>
              <div className="form-row2">
                <FormGroup label="優惠碼名稱" required hint="大寫英數字，不含空格">
                  <Input value={form.code} onChange={(e) => setF("code", e.target.value.toUpperCase())} placeholder="例：WELCOME10" />
                </FormGroup>
                <FormGroup label="折扣類型" required>
                  <NativeSelect value={form.discountType} onChange={(e) => setF("discountType", e.target.value)}>
                    <option value="percentage">百分比折扣（%）</option>
                    <option value="fixed">固定金額折扣（NT$）</option>
                    <option value="free_shipping">免運費</option>
                  </NativeSelect>
                </FormGroup>
              </div>
              <div className="form-row2">
                <FormGroup label="折扣值" required hint={form.discountType === "percentage" ? "百分比：輸入 10 代表 9折" : ""}>
                  <Input type="number" value={form.discountValue} onChange={(e) => setF("discountValue", Number(e.target.value))} placeholder="10" />
                </FormGroup>
                <FormGroup label="最低消費金額（NT$）">
                  <Input type="number" value={form.minOrderAmount} onChange={(e) => setF("minOrderAmount", Number(e.target.value))} placeholder="0" />
                </FormGroup>
              </div>
              <div className="form-row2">
                <FormGroup label="使用次數上限">
                  <Input type="number" value={form.usageLimit} onChange={(e) => setF("usageLimit", e.target.value)} placeholder="留空表示無上限" />
                </FormGroup>
                <FormGroup label="每人使用次數上限">
                  <Input type="number" value={form.usagePerUser} onChange={(e) => setF("usagePerUser", e.target.value)} placeholder="留空表示無上限" />
                </FormGroup>
              </div>
              <div className="form-row2">
                <FormGroup label="開始日期">
                  <Input type="date" value={form.startAt} onChange={(e) => setF("startAt", e.target.value)} />
                </FormGroup>
                <FormGroup label="結束日期" hint="留空表示永不過期">
                  <Input type="date" value={form.endAt} onChange={(e) => setF("endAt", e.target.value)} />
                </FormGroup>
              </div>
              <FormGroup label="適用商品">
                <NativeSelect value={form.applicableTo} onChange={(e) => setF("applicableTo", e.target.value)}>
                  <option value="all">全部商品</option>
                  <option value="category">指定分類</option>
                  <option value="product">指定商品</option>
                </NativeSelect>
              </FormGroup>
              {createErr && <p style={{ fontSize: 12, color: "var(--danger)", marginBottom: 8 }}>{createErr}</p>}
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <Button variant="primary" loading={creating} onClick={() => create(undefined)}>建立優惠碼</Button>
                <Button variant="outline" onClick={() => setView("list")}>取消</Button>
              </div>
            </div>

            {/* Preview panel */}
            <div className="card">
              <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>優惠碼預覽</div>
              <div className="coupon-card" style={{ marginBottom: 16 }}>
                <div className="coupon-code">{form.code || "WELCOME10"}</div>
                <div className="coupon-desc">{form.name || "優惠碼說明"}</div>
                <div className="coupon-meta">
                  <div className="coupon-meta-item">
                    <div className="label">折扣</div>
                    <div className="val">{form.discountType === "percentage" ? `${form.discountValue}% OFF` : form.discountType === "fixed" ? `-NT$${form.discountValue}` : "免運"}</div>
                  </div>
                  <div className="coupon-meta-item">
                    <div className="label">最低消費</div>
                    <div className="val">{form.minOrderAmount ? `NT$${form.minOrderAmount}` : "無限制"}</div>
                  </div>
                  <div className="coupon-meta-item">
                    <div className="label">效期</div>
                    <div className="val">{form.endAt ? new Date(form.endAt).toLocaleDateString("zh-TW") : "無限制"}</div>
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 10, color: "var(--text2)" }}>限制條件</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  { key: "isNewMemberOnly", label: "僅限新會員" },
                  { key: "stackable", label: "可與其他優惠疊加" },
                  { key: "excludeSale", label: "排除特價商品" },
                ].map(({ key, label }) => (
                  <div key={key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 13 }}>
                    <span>{label}</span>
                    <Toggle checked={(form as never)[key]} onChange={(v) => setF(key, v)} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// ════════════════════════════════════════════════════════════════
// PROMOTIONS
// ════════════════════════════════════════════════════════════════

export function PromotionsPage() {
  const [view, setView] = useState<"list" | "form">("list");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");

  const [form, setForm] = useState({
    name: "", type: "site_wide" as Promotion["type"],
    discountType: "percentage" as Promotion["discountType"],
    discountValue: 30, startAt: "", endAt: "", applicableTo: "all",
    description: "",
    showBanner: true, stackable: false, excludeSale: true, sendEmail: false,
  });
  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const { data, loading, error, refetch } = useApi(
    () => promotionService.list({ page, pageSize: 20, status: statusFilter }),
    [page, statusFilter]
  );
  const { mutate: pause } = useMutation(
    (id: string) => promotionService.pause(id),
    { onSuccess: refetch }
  );
  const { mutate: create, loading: creating } = useMutation(
    () => promotionService.create({ ...form, minOrderAmount: undefined } as never),
    { onSuccess: () => { refetch(); setView("list"); } }
  );

  const promoBadge = (p: Promotion) => {
    if (p.status === "active")    return <Badge variant="active">進行中</Badge>;
    if (p.status === "scheduled") return <Badge variant="pending">即將開始</Badge>;
    if (p.status === "paused")    return <Badge variant="draft">暫停</Badge>;
    return <Badge variant="inactive">已結束</Badge>;
  };

  const pct = (p: Promotion) => p.targetCount ? Math.min(100, Math.round((p.usedCount / p.targetCount) * 100)) : 0;

  return (
    <AdminLayout title="促銷活動" subtitle="規劃限時特賣、滿額折扣、買一送一等促銷方案"
      actions={view === "list" ? <Button variant="primary" onClick={() => setView("form")}>+ 建立活動</Button> : undefined}>

      {/* KPI */}
      <div className="g3" style={{ marginBottom: 20 }}>
        {[
          { label: "進行中活動", value: "3", color: "var(--primary)", icon: <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /> },
          { label: "即將開始", value: "2", color: "var(--warning)", icon: <><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></> },
          { label: "本月帶動收益", value: "NT$580K", color: "var(--success)", icon: <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></> },
        ].map(({ label, value, color, icon }) => (
          <div key={label} className="card" style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
                <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "Inter,sans-serif", color }}>{value}</div>
              </div>
              <div style={{ width: 40, height: 40, background: `${color}18`, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} style={{ width: 20, height: 20 }}>{icon}</svg>
              </div>
            </div>
          </div>
        ))}
      </div>

      {view === "list" ? (
        <>
          <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            {[{ v: "", l: "全部" }, { v: "active", l: "進行中" }, { v: "scheduled", l: "即將開始" }, { v: "paused", l: "暫停" }, { v: "ended", l: "已結束" }].map(({ v, l }) => (
              <button key={v} onClick={() => { setStatusFilter(v); setPage(1); }}
                className={`btn ${statusFilter === v ? "btn-primary" : "btn-outline"} btn-sm`} style={{ borderRadius: 20 }}>
                {l}
              </button>
            ))}
          </div>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.data.length === 0 && <EmptyState label="促銷活動" />}

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {data?.data.map((p) => (
              <div key={p.id} className="card">
                <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</div>
                      {promoBadge(p)}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 14 }}>
                      {p.startAt ? new Date(p.startAt).toLocaleDateString("zh-TW") : "—"}
                      {p.endAt ? ` – ${new Date(p.endAt).toLocaleDateString("zh-TW")}` : " · 長期活動"}
                      {" · "}{p.discountType === "percentage" ? `${p.discountValue}%` : `NT$${p.discountValue}`} 折扣
                    </div>
                    <div className="g4" style={{ marginBottom: 12 }}>
                      {[
                        { l: "使用次數", v: p.usedCount.toLocaleString() },
                        { l: "帶動收益", v: `NT$${(p.revenue / 1000).toFixed(0)}K` },
                        { l: "達成率", v: `${pct(p)}%` },
                        { l: "目標次數", v: p.targetCount?.toLocaleString() ?? "—" },
                      ].map(({ l, v }) => (
                        <div key={l}>
                          <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 4 }}>{l}</div>
                          <div style={{ fontSize: 18, fontWeight: 700, fontFamily: "Inter,monospace" }}>{v}</div>
                        </div>
                      ))}
                    </div>
                    {p.targetCount && (
                      <div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${pct(p)}%`, background: "var(--primary)" }} />
                        </div>
                        <div className="progress-meta"><span>目標 {p.targetCount} 次</span><span>{pct(p)}% 完成</span></div>
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                    <Button variant="outline" size="sm">編輯</Button>
                    {p.status === "active" && <Button variant="outline" size="sm" onClick={() => pause(p.id)}>暫停</Button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <Button variant="outline" size="sm" onClick={() => setView("list")}>← 返回列表</Button>
            <div style={{ fontSize: 16, fontWeight: 700 }}>建立促銷活動</div>
          </div>

          <div className="g21" style={{ alignItems: "start" }}>
            <div className="card">
              <SectionTitle>活動基本設定</SectionTitle>
              <FormGroup label="活動名稱" required>
                <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="例：夏日特賣 SALE" />
              </FormGroup>
              <FormGroup label="活動類型" required>
                <NativeSelect value={form.type} onChange={(e) => setF("type", e.target.value)}>
                  <option value="site_wide">全館折扣</option>
                  <option value="category">指定分類折扣</option>
                  <option value="threshold">滿額折扣</option>
                  <option value="bundle">組合優惠</option>
                  <option value="flash_sale">限時特賣</option>
                </NativeSelect>
              </FormGroup>
              <div className="form-row2">
                <FormGroup label="折扣方式" required>
                  <NativeSelect value={form.discountType} onChange={(e) => setF("discountType", e.target.value)}>
                    <option value="percentage">百分比折扣</option>
                    <option value="fixed">固定金額折扣</option>
                  </NativeSelect>
                </FormGroup>
                <FormGroup label="折扣值" required>
                  <Input type="number" value={form.discountValue} onChange={(e) => setF("discountValue", Number(e.target.value))} placeholder="30" />
                </FormGroup>
              </div>
              <div className="form-row2">
                <FormGroup label="開始時間" required>
                  <Input type="datetime-local" value={form.startAt} onChange={(e) => setF("startAt", e.target.value)} />
                </FormGroup>
                <FormGroup label="結束時間" hint="留空表示長期活動">
                  <Input type="datetime-local" value={form.endAt} onChange={(e) => setF("endAt", e.target.value)} />
                </FormGroup>
              </div>
              <FormGroup label="適用商品範圍">
                <NativeSelect value={form.applicableTo} onChange={(e) => setF("applicableTo", e.target.value)}>
                  <option value="all">全部商品</option>
                  <option value="category">指定分類</option>
                  <option value="product">指定商品</option>
                </NativeSelect>
              </FormGroup>
              <FormGroup label="活動描述">
                <Textarea value={form.description} onChange={(e) => setF("description", e.target.value)} rows={3} placeholder="對顧客顯示的活動說明" />
              </FormGroup>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <Button variant="primary" loading={creating} onClick={() => create(undefined)}>建立活動</Button>
                <Button variant="outline" onClick={() => setView("list")}>取消</Button>
              </div>
            </div>

            {/* Options panel */}
            <div className="card">
              <SectionTitle>活動選項</SectionTitle>
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {[
                  { key: "stackable", label: "可與優惠碼疊加", hint: "允許顧客同時使用優惠碼" },
                  { key: "excludeSale", label: "排除特價商品", hint: "已特價商品不套用此活動" },
                  { key: "showBanner", label: "首頁顯示 Banner", hint: "自動在首頁顯示活動橫幅" },
                  { key: "sendEmail", label: "發送 EMAIL 通知", hint: "活動開始時自動發送 EDM" },
                ].map(({ key, label, hint }) => (
                  <div key={key} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{hint}</div>
                    </div>
                    <Toggle checked={(form as never)[key]} onChange={(v) => setF(key, v)} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// ════════════════════════════════════════════════════════════════
// BLOG
// ════════════════════════════════════════════════════════════════

export function BlogPage() {
  const [view, setView] = useState<"list" | "form">("list");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [form, setForm] = useState({
    title: "", content: "", category: "穿搭指南", tags: [] as string[],
    author: "Admin", status: "draft" as BlogPost["status"],
    metaTitle: "", metaDescription: "", scheduledAt: "",
  });
  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const { data, loading, error, refetch } = useApi(
    () => blogService.list({ page, pageSize: 20, search, status }),
    [page, search, status]
  );
  const { mutate: publish } = useMutation(
    (id: string) => blogService.publish(id),
    { onSuccess: refetch }
  );
  const { mutate: create, loading: creating } = useMutation(
    () => blogService.create({ ...form, slug: form.title.toLowerCase().replace(/\s+/g, "-") } as never),
    { onSuccess: () => { refetch(); setView("list"); } }
  );

  const postBadge = (p: BlogPost) => {
    if (p.status === "published") return <Badge variant="active">已發布</Badge>;
    if (p.status === "scheduled") return <Badge variant="pending">排程發布</Badge>;
    return <Badge variant="draft">草稿</Badge>;
  };

  return (
    <AdminLayout title="部落格文章" subtitle="撰寫與管理商店部落格，提升 SEO 與品牌內容"
      actions={view === "list" ? <Button variant="primary" onClick={() => setView("form")}>撰寫文章</Button> : undefined}>

      {view === "list" ? (
        <TableWrap>
          <TableToolbar>
            <SearchInput placeholder="搜尋文章標題..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
            <FilterSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }}>
              <option value="">全部狀態</option>
              <option value="published">已發布</option>
              <option value="draft">草稿</option>
              <option value="scheduled">排程</option>
            </FilterSelect>
            <span className="tbl-count">共 {data?.total ?? "—"} 篇</span>
          </TableToolbar>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.data.length === 0 && <EmptyState label="文章" />}

          {data && data.data.length > 0 && (
            <>
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead><tr><Th>文章標題</Th><Th>分類</Th><Th>作者</Th><Th>觀看數</Th><Th>發布日期</Th><Th>狀態</Th><Th>操作</Th></tr></thead>
                  <tbody>
                    {data.data.map((p) => (
                      <tr key={p.id}>
                        <Td>
                          <div className="fw6">{p.title}</div>
                          <div style={{ fontSize: 11, color: "var(--text3)" }}>{p.tags.join(" / ")}</div>
                        </Td>
                        <Td style={{ fontSize: 12 }}>{p.category}</Td>
                        <Td style={{ fontSize: 12 }}>{p.author}</Td>
                        <Td className="mono fw7">{p.viewCount.toLocaleString()}</Td>
                        <Td style={{ fontSize: 12, color: "var(--text3)" }}>
                          {p.publishedAt ? new Date(p.publishedAt).toLocaleDateString("zh-TW") : p.scheduledAt ? `排程 ${new Date(p.scheduledAt).toLocaleDateString("zh-TW")}` : "—"}
                        </Td>
                        <Td>{postBadge(p)}</Td>
                        <Td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <Button variant="outline" size="xs" onClick={() => setView("form")}>編輯</Button>
                            {p.status === "draft" && <Button variant="primary" size="xs" onClick={() => publish(p.id)}>發布</Button>}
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
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <Button variant="outline" size="sm" onClick={() => setView("list")}>← 返回列表</Button>
            <div style={{ fontSize: 16, fontWeight: 700 }}>撰寫文章</div>
          </div>

          <div className="g21" style={{ alignItems: "start" }}>
            {/* Editor */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card">
                <FormGroup label="文章標題" required>
                  <Input value={form.title} onChange={(e) => setF("title", e.target.value)} placeholder="輸入文章標題" style={{ fontSize: 16, fontWeight: 600 }} />
                </FormGroup>
                <FormGroup label="文章內容" required style={{ marginBottom: 0 }}>
                  <RichTextEditor value={form.content} onChange={(v) => setF("content", v)} placeholder="在此開始撰寫文章內容..." />
                </FormGroup>
              </div>

              <div className="card">
                <SectionTitle>SEO 設定</SectionTitle>
                <FormGroup label="SEO 標題">
                  <Input value={form.metaTitle} onChange={(e) => setF("metaTitle", e.target.value)} placeholder="文章標題 | 品牌名稱" />
                </FormGroup>
                <FormGroup label="Meta 描述" style={{ marginBottom: 0 }}>
                  <Textarea value={form.metaDescription} onChange={(e) => setF("metaDescription", e.target.value)} rows={2} placeholder="150-160 字元的文章描述" />
                </FormGroup>
              </div>
            </div>

            {/* Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card">
                <SectionTitle>封面圖片</SectionTitle>
                <UploadZone hint="建議尺寸 1200×630px" />
              </div>

              <div className="card">
                <FormGroup label="文章分類">
                  <NativeSelect value={form.category} onChange={(e) => setF("category", e.target.value)}>
                    <option>穿搭指南</option><option>品牌故事</option><option>保養教學</option><option>新品介紹</option>
                  </NativeSelect>
                </FormGroup>
                <FormGroup label="標籤" hint="以逗號分隔">
                  <Input value={form.tags.join(",")} onChange={(e) => setF("tags", e.target.value.split(",").map((t) => t.trim()))} placeholder="春夏,棉質,休閒" />
                </FormGroup>
                <FormGroup label="發布設定">
                  <NativeSelect value={form.status} onChange={(e) => setF("status", e.target.value)}>
                    <option value="published">立即發布</option>
                    <option value="draft">儲存為草稿</option>
                    <option value="scheduled">排程發布</option>
                  </NativeSelect>
                </FormGroup>
                {form.status === "scheduled" && (
                  <FormGroup label="排程日期" style={{ marginBottom: 0 }}>
                    <Input type="datetime-local" value={form.scheduledAt} onChange={(e) => setF("scheduledAt", e.target.value)} />
                  </FormGroup>
                )}
              </div>

              <div style={{ display: "flex", gap: 8 }}>
                <Button variant="primary" loading={creating} onClick={() => create(undefined)} style={{ flex: 1, justifyContent: "center" }}>發布文章</Button>
                <Button variant="outline" onClick={() => setView("list")}>取消</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// ════════════════════════════════════════════════════════════════
// BANNERS
// ════════════════════════════════════════════════════════════════

export function BannersPage() {
  const [view, setView] = useState<"list" | "form">("list");

  const [form, setForm] = useState({
    name: "", imageUrl: "", linkUrl: "", ctaText: "",
    placement: "home_carousel" as Banner["placement"],
    sortOrder: 1, showFrom: "", showUntil: "",
  });
  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const { data, loading, error, refetch } = useApi(() => bannerService.list(), []);
  const { mutate: update } = useMutation(
    ({ id, s }: { id: string; s: Banner["status"] }) => bannerService.update(id, { status: s }),
    { onSuccess: refetch }
  );
  const { mutate: remove } = useMutation(
    (id: string) => bannerService.remove(id),
    { onSuccess: refetch }
  );
  const { mutate: create, loading: creating } = useMutation(
    () => bannerService.create({ ...form, status: "visible" } as never),
    { onSuccess: () => { refetch(); setView("list"); } }
  );

  const PLACEMENTS: { value: Banner["placement"]; label: string }[] = [
    { value: "home_carousel", label: "首頁輪播" },
    { value: "category_women", label: "女裝分類頁" },
    { value: "category_men", label: "男裝分類頁" },
    { value: "category_accessories", label: "配件分類頁" },
  ];

  return (
    <AdminLayout title="橫幅 Banner 管理" subtitle="管理首頁輪播橫幅、分類頁 Banner 及活動廣告圖"
      actions={view === "list" ? <Button variant="primary" onClick={() => setView("form")}>+ 新增 Banner</Button> : undefined}>

      {view === "list" ? (
        <>
          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.length === 0 && <EmptyState label="Banner" />}

          {data && data.length > 0 && PLACEMENTS.map((pl) => {
            const banners = data.filter((b) => b.placement === pl.value);
            if (banners.length === 0) return null;
            return (
              <div key={pl.value} className="card" style={{ marginBottom: 16 }}>
                <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4 }}>{pl.label} Banner</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 16 }}>建議尺寸 1920×600px</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {banners.sort((a, b) => a.sortOrder - b.sortOrder).map((banner) => (
                    <div key={banner.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: 14, border: "1px solid var(--border)", borderRadius: "var(--r)", background: "var(--sidebar)" }}>
                      {/* drag handle */}
                      <div style={{ cursor: "grab", color: "var(--text3)", flexShrink: 0 }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
                          <line x1="9" y1="5" x2="9" y2="19"/><line x1="15" y1="5" x2="15" y2="19"/>
                        </svg>
                      </div>
                      {banner.imageUrl
                        ? <img src={banner.imageUrl} alt={banner.name} style={{ width: 120, height: 44, objectFit: "cover", borderRadius: "var(--rsm)", flexShrink: 0 }} />
                        : <div style={{ width: 120, height: 44, background: "var(--border)", borderRadius: "var(--rsm)", flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "var(--text3)" }}>無圖片</div>
                      }
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{banner.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>
                          {banner.linkUrl || "無連結"} · 順序 #{banner.sortOrder}
                        </div>
                      </div>
                      <Badge variant={banner.status === "visible" ? "active" : "draft"}>{banner.status === "visible" ? "顯示中" : "已隱藏"}</Badge>
                      <div style={{ display: "flex", gap: 6 }}>
                        <Button variant="outline" size="xs" onClick={() => setView("form")}>編輯</Button>
                        <Button variant="outline" size="xs" onClick={() => update({ id: banner.id, s: banner.status === "visible" ? "hidden" : "visible" })}>
                          {banner.status === "visible" ? "隱藏" : "顯示"}
                        </Button>
                        <Button variant="outline" size="xs" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => remove(banner.id)}>刪除</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <Button variant="outline" size="sm" onClick={() => setView("list")}>← 返回列表</Button>
            <div style={{ fontSize: 16, fontWeight: 700 }}>新增 Banner</div>
          </div>

          <div className="g21" style={{ alignItems: "start" }}>
            <div className="card">
              <SectionTitle>Banner 圖片</SectionTitle>
              <UploadZone hint="建議尺寸 1920×600px，PNG / JPG，最大 5MB" />
              <SectionTitle style={{ marginTop: 20 }}>連結設定</SectionTitle>
              <FormGroup label="點擊連結網址">
                <Input value={form.linkUrl} onChange={(e) => setF("linkUrl", e.target.value)} placeholder="https://yourshop.com/collections/sale" />
              </FormGroup>
              <FormGroup label="行動呼籲文字 (CTA)" style={{ marginBottom: 0 }}>
                <Input value={form.ctaText} onChange={(e) => setF("ctaText", e.target.value)} placeholder="例：立即選購 / 了解更多" />
              </FormGroup>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card">
                <FormGroup label="Banner 名稱（內部用）">
                  <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="春夏主視覺" />
                </FormGroup>
                <FormGroup label="放置位置">
                  <NativeSelect value={form.placement} onChange={(e) => setF("placement", e.target.value)}>
                    {PLACEMENTS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </NativeSelect>
                </FormGroup>
                <FormGroup label="排列順序" hint="數字越小越先顯示">
                  <Input type="number" value={form.sortOrder} onChange={(e) => setF("sortOrder", Number(e.target.value))} />
                </FormGroup>
                <FormGroup label="排程顯示" hint="留空表示立即顯示">
                  <Input type="datetime-local" value={form.showFrom} onChange={(e) => setF("showFrom", e.target.value)} />
                </FormGroup>
                <FormGroup label="排程結束" hint="留空表示永久顯示" style={{ marginBottom: 16 }}>
                  <Input type="datetime-local" value={form.showUntil} onChange={(e) => setF("showUntil", e.target.value)} />
                </FormGroup>
                <div style={{ display: "flex", gap: 8 }}>
                  <Button variant="primary" loading={creating} onClick={() => create(undefined)}>儲存 Banner</Button>
                  <Button variant="outline" onClick={() => setView("list")}>取消</Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}

// ════════════════════════════════════════════════════════════════
// STATIC PAGES
// ════════════════════════════════════════════════════════════════

export function StaticPagesPage() {
  const [view, setView] = useState<"list" | "form">("list");
  const [editing, setEditing] = useState<StaticPage | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");

  const [form, setForm] = useState({
    title: "", content: "", slug: "", status: "published" as StaticPage["status"],
    metaTitle: "", metaDescription: "",
  });
  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const openEdit = (p: StaticPage) => {
    setEditing(p);
    setForm({ title: p.title, content: p.content, slug: p.slug, status: p.status, metaTitle: p.metaTitle ?? "", metaDescription: p.metaDescription ?? "" });
    setView("form");
  };

  const { data, loading, error, refetch } = useApi(
    () => pageService.list({ page, pageSize: 20, status: statusFilter }),
    [page, statusFilter]
  );
  const { mutate: remove } = useMutation(
    (id: string) => pageService.remove(id),
    { onSuccess: refetch }
  );
  const { mutate: save, loading: saving } = useMutation(
    () => editing ? pageService.update(editing.id, form) : pageService.create(form as never),
    { onSuccess: () => { refetch(); setView("list"); setEditing(null); } }
  );

  return (
    <AdminLayout title="靜態頁面" subtitle="管理關於我們、運送說明、退換貨政策等固定頁面"
      actions={view === "list" ? <Button variant="primary" onClick={() => { setEditing(null); setForm({ title: "", content: "", slug: "", status: "published", metaTitle: "", metaDescription: "" }); setView("form"); }}>+ 新增頁面</Button> : undefined}>

      {/* KPI */}
      <div className="g3" style={{ marginBottom: 20 }}>
        {[
          { label: "已發布頁面", value: data?.data.filter((p) => p.status === "published").length ?? "—", color: "var(--primary)" },
          { label: "草稿頁面", value: data?.data.filter((p) => p.status === "draft").length ?? "—", color: "var(--warning)" },
          { label: "本月總瀏覽", value: data?.data.reduce((s, p) => s + p.viewCount, 0).toLocaleString() ?? "—", color: "var(--success)" },
        ].map(({ label, value, color }) => (
          <div key={label} className="card" style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "Inter,sans-serif", color }}>{value}</div>
          </div>
        ))}
      </div>

      {view === "list" ? (
        <TableWrap>
          <TableToolbar>
            <FilterSelect value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <option value="">全部狀態</option>
              <option value="published">已發布</option>
              <option value="draft">草稿</option>
            </FilterSelect>
            <span className="tbl-count">共 {data?.total ?? "—"} 個頁面</span>
          </TableToolbar>

          {loading && <LoadingState />}
          {error && <ErrorState message={error} onRetry={refetch} />}
          {data && data.data.length === 0 && <EmptyState label="靜態頁面" />}

          {data && data.data.length > 0 && (
            <>
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead><tr><Th>頁面標題</Th><Th>URL 路徑</Th><Th>最後修改</Th><Th>瀏覽次數</Th><Th>狀態</Th><Th>操作</Th></tr></thead>
                  <tbody>
                    {data.data.map((p) => (
                      <tr key={p.id}>
                        <Td><div className="fw6">{p.title}</div></Td>
                        <Td><span className="mono c-primary">/pages/{p.slug}</span></Td>
                        <Td style={{ fontSize: 12, color: "var(--text3)" }}>{new Date(p.updatedAt).toLocaleDateString("zh-TW")}</Td>
                        <Td className="mono fw7">{p.viewCount.toLocaleString()}</Td>
                        <Td><Badge variant={p.status === "published" ? "active" : "draft"}>{p.status === "published" ? "已發布" : "草稿"}</Badge></Td>
                        <Td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <Button variant="outline" size="xs" onClick={() => openEdit(p)}>編輯</Button>
                            <Button variant="outline" size="xs" style={{ color: "var(--danger)", borderColor: "var(--danger)" }} onClick={() => remove(p.id)}>刪除</Button>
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
      ) : (
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
            <Button variant="outline" size="sm" onClick={() => { setView("list"); setEditing(null); }}>← 返回列表</Button>
            <div style={{ fontSize: 16, fontWeight: 700 }}>{editing ? "編輯頁面" : "新增靜態頁面"}</div>
          </div>

          <div className="g21" style={{ alignItems: "start" }}>
            {/* Content editor */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card">
                <FormGroup label="頁面標題" required>
                  <Input value={form.title} onChange={(e) => setF("title", e.target.value)} placeholder="退換貨政策" />
                </FormGroup>
                <FormGroup label="頁面內容" required style={{ marginBottom: 0 }}>
                  <RichTextEditor value={form.content} onChange={(v) => setF("content", v)} placeholder="在此輸入頁面內容..." />
                </FormGroup>
              </div>

              <div className="card">
                <SectionTitle>SEO 設定</SectionTitle>
                <FormGroup label="SEO 標題">
                  <Input value={form.metaTitle} onChange={(e) => setF("metaTitle", e.target.value)} placeholder="退換貨政策 | MAISON" />
                </FormGroup>
                <FormGroup label="Meta 描述" style={{ marginBottom: 0 }}>
                  <Textarea value={form.metaDescription} onChange={(e) => setF("metaDescription", e.target.value)} rows={2} placeholder="150-160 字元描述" />
                </FormGroup>
              </div>
            </div>

            {/* Settings sidebar */}
            <div className="card">
              <FormGroup label="URL 路徑" required hint="例：returns → /pages/returns">
                <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
                  <div style={{ padding: "9px 12px", background: "var(--bg)", border: "1.5px solid var(--border)", borderRight: "none", borderRadius: "var(--rsm) 0 0 var(--rsm)", fontSize: 12, color: "var(--text3)", whiteSpace: "nowrap" }}>/pages/</div>
                  <Input value={form.slug} onChange={(e) => setF("slug", e.target.value)} placeholder="returns" style={{ borderRadius: "0 var(--rsm) var(--rsm) 0" }} />
                </div>
              </FormGroup>
              <FormGroup label="頁面狀態">
                <NativeSelect value={form.status} onChange={(e) => setF("status", e.target.value)}>
                  <option value="published">已發布</option>
                  <option value="draft">草稿</option>
                </NativeSelect>
              </FormGroup>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <Button variant="primary" loading={saving} onClick={() => save(undefined)} style={{ flex: 1, justifyContent: "center" }}>
                  {editing ? "儲存變更" : "發布頁面"}
                </Button>
                <Button variant="outline" onClick={() => { setView("list"); setEditing(null); }}>取消</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
