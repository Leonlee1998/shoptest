"use client";

import { useState, useEffect, useRef } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import {
  Button, Card, CardHeader, TableWrap, TableToolbar, TablePager,
  SearchInput, FilterSelect, Badge, LoadingState, ErrorState, EmptyState,
  FormGroup, Input, Textarea, NativeSelect, SectionTitle, Toggle, Alert, Modal,
} from "@/components/admin/ui";
import { useApi, useMutation } from "@/hooks/useApi";
import { shopService, productService } from "@/lib/services";
import type { Shop, ShopProduct, Product } from "@/types";

// ─── helpers ──────────────────────────────────────────────────────────────────

function Th({ children }: { children: React.ReactNode }) {
  return <th style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text3)", background: "var(--sidebar)", borderBottom: "1px solid var(--border)", textTransform: "uppercase", letterSpacing: ".5px", whiteSpace: "nowrap" }}>{children}</th>;
}
function Td({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <td style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-l)", fontSize: 13, verticalAlign: "middle", ...style }}>{children}</td>;
}

const SHOP_TYPE_LABELS: Record<Shop["type"], string> = {
  kol: "KOL 團購", b2b: "B2B 私密", flash: "限時特賣", private: "專屬賣場",
};
const SHOP_TYPE_COLORS: Record<Shop["type"], string> = {
  kol: "var(--purple)", b2b: "var(--primary)", flash: "var(--danger)", private: "var(--warning)",
};

function shopBadge(s: Shop) {
  if (s.status === "active")   return <Badge variant="active">進行中</Badge>;
  if (s.status === "scheduled") return <Badge variant="pending">排程中</Badge>;
  return <Badge variant="inactive">已停用</Badge>;
}

// ─── Countdown ────────────────────────────────────────────────────────────────

function Countdown({ endAt }: { endAt: string }) {
  const [remain, setRemain] = useState("");
  useEffect(() => {
    const calc = () => {
      const diff = new Date(endAt).getTime() - Date.now();
      if (diff <= 0) { setRemain("已結束"); return; }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemain(d > 0 ? `${d}天 ${h}時 ${m}分` : `${h}時 ${m}分 ${s}秒`);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [endAt]);
  return <span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--danger)", fontWeight: 700 }}>{remain}</span>;
}

// ─── QR Code modal ────────────────────────────────────────────────────────────

function QRModal({ shop, onClose }: { shop: Shop; onClose: () => void }) {
  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/shop/${shop.slug}`;
  // Use QR server API (no external lib needed)
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}`;

  const copyUrl = () => {
    navigator.clipboard.writeText(url);
  };

  return (
    <Modal title={`${shop.name} — 賣場連結`} onClose={onClose}>
      <div style={{ textAlign: "center", padding: "8px 0 16px" }}>
        <img src={qrUrl} alt="QR Code" style={{ width: 200, height: 200, borderRadius: 8, border: "1px solid var(--border)" }} />
      </div>

      <FormGroup label="賣場網址">
        <div style={{ display: "flex", gap: 8 }}>
          <Input value={url} readOnly style={{ flex: 1, fontSize: 12, color: "var(--primary)", fontFamily: "monospace" }} />
          <Button variant="outline" size="sm" onClick={copyUrl}>複製</Button>
        </div>
      </FormGroup>

      {shop.password && (
        <div className="a-info" style={{ marginBottom: 12 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
            <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
          </svg>
          此為私密賣場，訪客需輸入密碼：<strong>{shop.password}</strong>
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <Button variant="primary" onClick={() => { const a = document.createElement("a"); a.href = qrUrl; a.download = `${shop.slug}-qr.png`; a.click(); }} style={{ flex: 1, justifyContent: "center" }}>
          下載 QR Code
        </Button>
        <Button variant="outline" onClick={onClose}>關閉</Button>
      </div>
    </Modal>
  );
}

// ─── Product picker modal ─────────────────────────────────────────────────────

function ProductPicker({
  selected, onSave, onClose,
}: {
  selected: ShopProduct[];
  onSave: (products: ShopProduct[]) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const [picks, setPicks] = useState<ShopProduct[]>(selected);

  const { data, loading } = useApi(
    () => productService.list({ page: 1, pageSize: 50, search }),
    [search]
  );

  const isAdded = (p: Product) => picks.some((x) => x.productId === p.id);

  const add = (p: Product) => {
    if (isAdded(p)) return;
    setPicks((prev) => [...prev, {
      productId: p.id, productName: p.name, imageUrl: p.images[0],
      originalPrice: p.price, shopPrice: p.price, enabled: true,
    }]);
  };

  const remove = (productId: string) => setPicks((prev) => prev.filter((x) => x.productId !== productId));

  const setShopPrice = (productId: string, price: number) =>
    setPicks((prev) => prev.map((x) => x.productId === productId ? { ...x, shopPrice: price } : x));

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1001 }}>
      <div className="card" style={{ width: 780, maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div className="card-title">選擇商品並設定賣場價格</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 22, color: "var(--text3)", lineHeight: 1 }}>×</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, flex: 1, overflow: "hidden" }}>
          {/* Left: product list */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>商品庫（點擊加入）</div>
            <SearchInput placeholder="搜尋商品..." value={search} onChange={setSearch} />
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
              {loading && <LoadingState />}
              {data?.data.map((p) => (
                <div key={p.id}
                  onClick={() => add(p)}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                    border: "1px solid var(--border)", borderRadius: 8, cursor: isAdded(p) ? "default" : "pointer",
                    background: isAdded(p) ? "var(--primary-bg)" : "#fff",
                    opacity: isAdded(p) ? 0.6 : 1,
                    transition: "all .15s",
                  }}>
                  <div style={{ width: 36, height: 36, borderRadius: 6, background: "var(--bg)", flexShrink: 0, overflow: "hidden", border: "1px solid var(--border)" }}>
                    {p.images[0] && <img src={p.images[0]} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: "var(--text3)" }}>NT${p.price.toLocaleString()}</div>
                  </div>
                  {isAdded(p)
                    ? <span style={{ fontSize: 10, color: "var(--primary)", fontWeight: 600 }}>已加入</span>
                    : <svg viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  }
                </div>
              ))}
            </div>
          </div>

          {/* Right: selected + price setting */}
          <div style={{ display: "flex", flexDirection: "column", gap: 10, overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>已選商品（設定賣場專屬價）</div>
              <span style={{ fontSize: 11, color: "var(--text3)" }}>{picks.length} 件</span>
            </div>
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
              {picks.length === 0 && (
                <div style={{ padding: 24, textAlign: "center", color: "var(--text3)", fontSize: 13, border: "2px dashed var(--border)", borderRadius: 8 }}>從左側加入商品</div>
              )}
              {picks.map((p) => (
                <div key={p.productId} style={{ border: "1px solid var(--border)", borderRadius: 8, padding: "10px 12px", background: "#fff" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <div style={{ flex: 1, fontSize: 12, fontWeight: 600 }}>{p.productName}</div>
                    <button onClick={() => remove(p.productId)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--danger)", fontSize: 16, lineHeight: 1 }}>×</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3 }}>原價</div>
                      <div style={{ fontSize: 12, fontFamily: "monospace", color: "var(--text3)", textDecoration: "line-through" }}>NT${p.originalPrice.toLocaleString()}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 10, color: "var(--text3)", marginBottom: 3 }}>賣場專屬價 *</div>
                      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <span style={{ fontSize: 11, color: "var(--text3)" }}>NT$</span>
                        <input type="number" value={p.shopPrice}
                          onChange={(e) => setShopPrice(p.productId, Number(e.target.value))}
                          style={{ border: "1.5px solid var(--primary)", borderRadius: 5, padding: "4px 6px", fontSize: 12, fontFamily: "monospace", fontWeight: 700, color: "var(--primary)", width: 80, outline: "none" }} />
                      </div>
                      {p.shopPrice < p.originalPrice && (
                        <div style={{ fontSize: 10, color: "var(--success)", marginTop: 2 }}>
                          折 {Math.round(p.shopPrice / p.originalPrice * 10 * 10) / 10} 折
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
          <Button variant="primary" onClick={() => onSave(picks)} style={{ flex: 1, justifyContent: "center" }}>
            確認選擇（{picks.length} 件商品）
          </Button>
          <Button variant="outline" onClick={onClose}>取消</Button>
        </div>
      </div>
    </div>
  );
}

// ─── Shop Form ────────────────────────────────────────────────────────────────

function ShopForm({ shop, onBack, onSaved }: { shop?: Shop; onBack: () => void; onSaved: () => void }) {
  const isEdit = !!shop;
  const [form, setForm] = useState({
    name: shop?.name ?? "",
    slug: shop?.slug ?? "",
    description: shop?.description ?? "",
    type: shop?.type ?? "kol" as Shop["type"],
    status: shop?.status ?? "active" as Shop["status"],
    password: shop?.password ?? "",
    startAt: shop?.startAt ?? "",
    endAt: shop?.endAt ?? "",
    kolName: shop?.kolName ?? "",
    reportPassword: shop?.reportPassword ?? "",
  });
  const setF = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const [products, setProducts] = useState<ShopProduct[]>(shop?.products ?? []);
  const [showPicker, setShowPicker] = useState(false);
  const [showQR, setShowQR] = useState(false);

  const { mutate: save, loading, error } = useMutation(
    () => {
      const body = { ...form, products };
      return isEdit ? shopService.update(shop!.id, body) : shopService.create(body as never);
    },
    { onSuccess: onSaved }
  );

  const autoSlug = (name: string) =>
    name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "").slice(0, 40);

  const shopUrl = `${typeof window !== "undefined" ? window.location.origin : "yourshop.com"}/shop/${form.slug || "your-shop-slug"}`;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Button variant="outline" size="sm" onClick={onBack}>← 返回列表</Button>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{isEdit ? `編輯賣場：${shop.name}` : "建立新賣場"}</div>
        {isEdit && <Button variant="outline" size="sm" onClick={() => setShowQR(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
            <path d="M14 14h3v3M17 17h3M20 14v3"/>
          </svg>
          查看連結 / QR
        </Button>}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 20, alignItems: "start" }}>
        {/* Left */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Basic info */}
          <div className="card">
            <SectionTitle>賣場基本設定</SectionTitle>
            <div className="form-row2">
              <FormGroup label="賣場名稱" required>
                <Input value={form.name}
                  onChange={(e) => { setF("name", e.target.value); if (!isEdit) setF("slug", autoSlug(e.target.value)); }}
                  placeholder="例：夏日特賣 × 小美團購" />
              </FormGroup>
              <FormGroup label="賣場類型" required>
                <NativeSelect value={form.type} onChange={(e) => setF("type", e.target.value)}>
                  <option value="kol">KOL 團購</option>
                  <option value="b2b">B2B 私密</option>
                  <option value="flash">限時特賣</option>
                  <option value="private">專屬賣場</option>
                </NativeSelect>
              </FormGroup>
            </div>
            <div className="form-row2">
              <FormGroup label="URL Slug" required hint={`/shop/${form.slug || "your-slug"}`}>
                <Input value={form.slug} onChange={(e) => setF("slug", e.target.value)} placeholder="summer-sale-kol" />
              </FormGroup>
              <FormGroup label="KOL / 合作夥伴名稱">
                <Input value={form.kolName} onChange={(e) => setF("kolName", e.target.value)} placeholder="小美 / 華醫極品" />
              </FormGroup>
            </div>
            <FormGroup label="賣場描述">
              <Textarea value={form.description} onChange={(e) => setF("description", e.target.value)} rows={2} placeholder="顯示給訪客看的賣場說明" />
            </FormGroup>
          </div>

          {/* Products */}
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div>
                <div className="card-title">賣場商品</div>
                <div className="card-sub">為每個商品設定賣場專屬價格</div>
              </div>
              <Button variant="primary" size="sm" onClick={() => setShowPicker(true)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                {products.length > 0 ? `管理商品（${products.length}）` : "選擇商品"}
              </Button>
            </div>

            {products.length === 0 ? (
              <div style={{ padding: "24px 0", textAlign: "center", color: "var(--text3)", fontSize: 13, border: "2px dashed var(--border)", borderRadius: 8 }}>
                尚未加入任何商品，點擊右上角按鈕選擇
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {["商品", "原價", "賣場價", "折扣", ""].map((h) => (
                      <Th key={h}>{h}</Th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => {
                    const disc = Math.round(p.shopPrice / p.originalPrice * 10 * 10) / 10;
                    return (
                      <tr key={p.productId}>
                        <Td>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>{p.productName}</div>
                          {p.variantLabel && <div style={{ fontSize: 11, color: "var(--text3)" }}>{p.variantLabel}</div>}
                        </Td>
                        <Td style={{ fontFamily: "monospace", color: "var(--text3)", textDecoration: "line-through" }}>NT${p.originalPrice.toLocaleString()}</Td>
                        <Td>
                          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                            <span style={{ fontSize: 11, color: "var(--text3)" }}>NT$</span>
                            <input type="number" value={p.shopPrice}
                              onChange={(e) => setProducts((prev) => prev.map((x) => x.productId === p.productId ? { ...x, shopPrice: Number(e.target.value) } : x))}
                              style={{ border: "1.5px solid var(--primary)", borderRadius: 5, padding: "4px 6px", fontSize: 13, fontFamily: "monospace", fontWeight: 700, color: "var(--primary)", width: 90, outline: "none" }} />
                          </div>
                        </Td>
                        <Td>
                          <span style={{ fontSize: 12, fontWeight: 700, color: p.shopPrice < p.originalPrice ? "var(--success)" : "var(--text3)" }}>
                            {p.shopPrice < p.originalPrice ? `${disc} 折` : "原價"}
                          </span>
                        </Td>
                        <Td>
                          <Button variant="outline" size="xs" style={{ color: "var(--danger)", borderColor: "var(--danger)" }}
                            onClick={() => setProducts((prev) => prev.filter((x) => x.productId !== p.productId))}>移除</Button>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Status & schedule */}
          <div className="card">
            <SectionTitle>狀態與排程</SectionTitle>
            <FormGroup label="賣場狀態">
              <NativeSelect value={form.status} onChange={(e) => setF("status", e.target.value)}>
                <option value="active">立即啟用</option>
                <option value="scheduled">依時間排程</option>
                <option value="inactive">停用</option>
              </NativeSelect>
            </FormGroup>
            <FormGroup label="開始時間" hint="留空表示立即開始">
              <Input type="datetime-local" value={form.startAt} onChange={(e) => setF("startAt", e.target.value)} />
            </FormGroup>
            <FormGroup label="結束時間" hint="留空表示永久開放" style={{ marginBottom: 0 }}>
              <Input type="datetime-local" value={form.endAt} onChange={(e) => setF("endAt", e.target.value)} />
            </FormGroup>
          </div>

          {/* Access control */}
          <div className="card">
            <SectionTitle>訪問設定</SectionTitle>
            <FormGroup label="賣場密碼" hint="設定後訪客需輸入密碼才能進入">
              <Input value={form.password} onChange={(e) => setF("password", e.target.value)} placeholder="留空表示公開" type="text" />
            </FormGroup>
            <FormGroup label="報表密碼" hint="KOL 查業績用，可與賣場密碼不同" style={{ marginBottom: 0 }}>
              <Input value={form.reportPassword} onChange={(e) => setF("reportPassword", e.target.value)} placeholder="設定報表查看密碼" type="text" />
            </FormGroup>
            {form.reportPassword && (
              <div style={{ marginTop: 10, padding: "10px 12px", background: "var(--primary-bg)", borderRadius: 6, fontSize: 12 }}>
                <div style={{ fontWeight: 600, color: "var(--primary)", marginBottom: 4 }}>報表連結</div>
                <div style={{ fontFamily: "monospace", fontSize: 11, color: "var(--text2)", wordBreak: "break-all" }}>
                  {shopUrl.replace("/shop/", "/report/")}
                </div>
              </div>
            )}
          </div>

          {/* Save */}
          <div className="card">
            {error && <p style={{ fontSize: 12, color: "var(--danger)", marginBottom: 8 }}>{error}</p>}
            <Button variant="primary" loading={loading} onClick={() => save(undefined)} style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}>
              {isEdit ? "儲存變更" : "建立賣場"}
            </Button>
            <Button variant="outline" onClick={onBack} style={{ width: "100%", justifyContent: "center" }}>取消</Button>
          </div>
        </div>
      </div>

      {/* Product picker */}
      {showPicker && (
        <ProductPicker
          selected={products}
          onSave={(p) => { setProducts(p); setShowPicker(false); }}
          onClose={() => setShowPicker(false)}
        />
      )}

      {/* QR modal */}
      {showQR && isEdit && (
        <QRModal shop={{ ...shop!, slug: form.slug }} onClose={() => setShowQR(false)} />
      )}
    </div>
  );
}

// ─── Shop Report (inline, for admin) ──────────────────────────────────────────

function ShopReport({ shop, onBack }: { shop: Shop; onBack: () => void }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const { data, loading, error, refetch } = useApi(
    () => shopService.getReport(shop.id, from || undefined, to || undefined),
    [shop.id, from, to]
  );

  const exportCsv = async () => {
    try {
      const blob = await shopService.exportReport(shop.id, from || undefined, to || undefined);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `report-${shop.slug}.xlsx`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { alert("匯出失敗，請稍後再試"); }
  };

  const reportUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/report/${shop.slug}`;

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Button variant="outline" size="sm" onClick={onBack}>← 返回</Button>
        <div style={{ fontSize: 16, fontWeight: 700 }}>銷售報表：{shop.name}</div>
      </div>

      {/* Report link for KOL */}
      {shop.reportPassword && (
        <Alert type="info">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <div>
            <div style={{ fontWeight: 600, marginBottom: 2 }}>KOL 自助查看連結</div>
            <div style={{ fontFamily: "monospace", fontSize: 12 }}>{reportUrl}</div>
            <div style={{ fontSize: 11, marginTop: 2 }}>密碼：{shop.reportPassword}</div>
          </div>
          <Button variant="outline" size="sm" style={{ marginLeft: "auto", flexShrink: 0 }}
            onClick={() => navigator.clipboard.writeText(`${reportUrl}\n密碼：${shop.reportPassword}`)}>
            複製
          </Button>
        </Alert>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
          <FormGroup label="開始日期" style={{ marginBottom: 0 }}>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </FormGroup>
          <FormGroup label="結束日期" style={{ marginBottom: 0 }}>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </FormGroup>
          <Button variant="outline" size="sm" onClick={refetch}>套用</Button>
          <Button variant="outline" size="sm" onClick={() => { setFrom(""); setTo(""); }}>清除</Button>
          <Button variant="success" size="sm" onClick={exportCsv} style={{ marginLeft: "auto" }}
            icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>}>
            匯出 Excel
          </Button>
        </div>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}

      {data && (
        <>
          {/* KPI */}
          <div className="g3" style={{ marginBottom: 20 }}>
            {[
              { label: "訂單數", value: data.orderCount.toLocaleString(), color: "var(--primary)" },
              { label: "總 GMV", value: `NT$${data.gmv.toLocaleString()}`, color: "var(--success)" },
              { label: "平均客單價", value: `NT$${data.avgOrderValue.toLocaleString()}`, color: "var(--warning)" },
            ].map(({ label, value, color }) => (
              <div key={label} className="card" style={{ borderTop: `3px solid ${color}` }}>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>{label}</div>
                <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "Inter,monospace", color }}>{value}</div>
              </div>
            ))}
          </div>

          <div className="g21" style={{ marginBottom: 20, alignItems: "start" }}>
            {/* Daily sales bar chart */}
            <div className="card">
              <CardHeader title="每日銷售" subtitle="訂單量與營收趨勢" />
              {data.dailySales.length === 0 ? (
                <EmptyState label="銷售資料" />
              ) : (
                <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 120, paddingBottom: 20 }}>
                  {data.dailySales.map((d) => {
                    const max = Math.max(...data.dailySales.map((x) => x.revenue), 1);
                    const pct = Math.round((d.revenue / max) * 100);
                    return (
                      <div key={d.date} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", height: "100%", justifyContent: "flex-end" }}>
                        <div style={{ fontSize: 9, color: "var(--text3)", marginBottom: 2 }}>{d.orders}</div>
                        <div style={{ width: "100%", height: `${pct}%`, background: "linear-gradient(180deg,var(--primary),rgba(74,108,247,.3))", borderRadius: "3px 3px 0 0", minHeight: 4 }} />
                        <div style={{ fontSize: 9, color: "var(--text3)", marginTop: 4, transform: "rotate(-30deg)", whiteSpace: "nowrap" }}>{d.date.slice(5)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top products */}
            <div className="card">
              <CardHeader title="商品銷售排行" />
              {data.topProducts.length === 0 ? <EmptyState label="商品" /> : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {data.topProducts.map((p, i) => {
                    const maxRev = Math.max(...data.topProducts.map((x) => x.revenue), 1);
                    const pct = Math.round((p.revenue / maxRev) * 100);
                    return (
                      <div key={p.productName}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                          <span style={{ fontWeight: 500 }}>{i + 1}. {p.productName}</span>
                          <span className="mono fw7">NT${p.revenue.toLocaleString()}</span>
                        </div>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${pct}%`, background: "var(--primary)" }} />
                        </div>
                        <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>售出 {p.quantity} 件</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Order list */}
          <TableWrap>
            <div className="tbl-head">
              <div><div className="tbl-head-title">訂單明細</div><div className="tbl-head-sub">共 {data.orders.length} 筆</div></div>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead><tr><Th>訂單編號</Th><Th>會員</Th><Th>商品</Th><Th>金額</Th><Th>狀態</Th><Th>下單時間</Th></tr></thead>
                <tbody>
                  {data.orders.map((o) => (
                    <tr key={o.orderNo}>
                      <Td><span style={{ fontFamily: "monospace", fontSize: 12, color: "var(--primary)", fontWeight: 600 }}>{o.orderNo}</span></Td>
                      <Td>{o.memberName}</Td>
                      <Td style={{ fontSize: 12, color: "var(--text2)", maxWidth: 220 }}>{o.items}</Td>
                      <Td className="mono fw7">NT${o.total.toLocaleString()}</Td>
                      <Td><Badge variant={o.status === "completed" ? "done" : o.status === "shipped" ? "shipped" : "pending"}>{o.status === "completed" ? "已完成" : o.status === "shipped" ? "已出貨" : "備貨中"}</Badge></Td>
                      <Td style={{ fontSize: 12, color: "var(--text3)" }}>{new Date(o.createdAt).toLocaleString("zh-TW")}</Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TableWrap>
        </>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type View = "list" | "form" | "report";

export default function ShopsPage() {
  const [view, setView] = useState<View>("list");
  const [editing, setEditing] = useState<Shop | undefined>();
  const [reporting, setReporting] = useState<Shop | undefined>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [qrShop, setQrShop] = useState<Shop | null>(null);

  const { data, loading, error, refetch } = useApi(
    () => shopService.list({ page, pageSize: 20, search, status: statusFilter, type: typeFilter }),
    [page, search, statusFilter, typeFilter]
  );

  const { mutate: setStatus } = useMutation(
    ({ id, s }: { id: string; s: Shop["status"] }) => shopService.setStatus(id, s),
    { onSuccess: refetch }
  );
  const { mutate: remove } = useMutation(
    (id: string) => shopService.remove(id),
    { onSuccess: refetch }
  );

  if (view === "form") {
    return (
      <AdminLayout title={editing ? "編輯賣場" : "建立賣場"} subtitle="設定商品、專屬價格、訪問控制">
        <ShopForm
          shop={editing}
          onBack={() => { setView("list"); setEditing(undefined); }}
          onSaved={() => { refetch(); setView("list"); setEditing(undefined); }}
        />
      </AdminLayout>
    );
  }

  if (view === "report" && reporting) {
    return (
      <AdminLayout title="銷售報表" subtitle="查看賣場業績，複製 KOL 查看連結">
        <ShopReport shop={reporting} onBack={() => { setView("list"); setReporting(undefined); }} />
      </AdminLayout>
    );
  }

  // ─── List view ───────────────────────────────────────────────────
  return (
    <AdminLayout
      title="多賣場管理"
      subtitle="建立 KOL 團購、B2B 私密、限時特賣等多種賣場"
      actions={
        <Button variant="primary" onClick={() => { setEditing(undefined); setView("form"); }}>
          + 建立賣場
        </Button>
      }
    >
      {/* KPI */}
      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { label: "進行中賣場", value: data?.data.filter((s) => s.status === "active").length ?? "—", color: "var(--primary)" },
          { label: "排程中", value: data?.data.filter((s) => s.status === "scheduled").length ?? "—", color: "var(--warning)" },
          { label: "累計訂單", value: data?.data.reduce((s, x) => s + x.orderCount, 0).toLocaleString() ?? "—", color: "var(--success)" },
          { label: "累計 GMV", value: `NT$${(data?.data.reduce((s, x) => s + x.gmv, 0) ?? 0).toLocaleString()}`, color: "var(--purple)" },
        ].map(({ label, value, color }) => (
          <div key={label} className="card" style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>{label}</div>
            <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "Inter,monospace", color }}>{value}</div>
          </div>
        ))}
      </div>

      <TableWrap>
        <TableToolbar>
          <SearchInput placeholder="搜尋賣場名稱、KOL..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <FilterSelect value={typeFilter} onChange={(v) => { setTypeFilter(v); setPage(1); }}>
            <option value="">全部類型</option>
            <option value="kol">KOL 團購</option>
            <option value="b2b">B2B 私密</option>
            <option value="flash">限時特賣</option>
            <option value="private">專屬賣場</option>
          </FilterSelect>
          <FilterSelect value={statusFilter} onChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <option value="">全部狀態</option>
            <option value="active">進行中</option>
            <option value="scheduled">排程中</option>
            <option value="inactive">已停用</option>
          </FilterSelect>
          <span className="tbl-count">共 {data?.total ?? "—"} 個賣場</span>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data && data.data.length === 0 && <EmptyState label="賣場" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <Th>賣場名稱</Th><Th>類型</Th><Th>KOL</Th><Th>商品數</Th>
                    <Th>訂單</Th><Th>GMV</Th><Th>倒數</Th><Th>狀態</Th><Th>操作</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.data.map((shop) => (
                    <tr key={shop.id}>
                      <Td>
                        <div style={{ fontWeight: 600 }}>{shop.name}</div>
                        <div style={{ fontSize: 11, color: "var(--text3)", fontFamily: "monospace" }}>/shop/{shop.slug}</div>
                        {shop.password && (
                          <div style={{ fontSize: 10, color: "var(--warning)", marginTop: 2, display: "flex", alignItems: "center", gap: 3 }}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 10, height: 10 }}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                            私密賣場
                          </div>
                        )}
                      </Td>
                      <Td>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 20, background: `${SHOP_TYPE_COLORS[shop.type]}18`, color: SHOP_TYPE_COLORS[shop.type] }}>
                          {SHOP_TYPE_LABELS[shop.type]}
                        </span>
                      </Td>
                      <Td style={{ fontSize: 12 }}>{shop.kolName || "—"}</Td>
                      <Td style={{ fontFamily: "monospace", fontWeight: 700 }}>{shop.products.length}</Td>
                      <Td style={{ fontFamily: "monospace", fontWeight: 700 }}>{shop.orderCount}</Td>
                      <Td style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--success)" }}>
                        NT${shop.gmv.toLocaleString()}
                      </Td>
                      <Td>
                        {shop.endAt
                          ? <Countdown endAt={shop.endAt} />
                          : <span style={{ fontSize: 11, color: "var(--text3)" }}>無期限</span>}
                      </Td>
                      <Td>{shopBadge(shop)}</Td>
                      <Td>
                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                          <Button variant="outline" size="xs" onClick={() => { setEditing(shop); setView("form"); }}>編輯</Button>
                          <Button variant="outline" size="xs" onClick={() => setQrShop(shop)}>QR</Button>
                          <Button variant="outline" size="xs" onClick={() => { setReporting(shop); setView("report"); }}>報表</Button>
                          {shop.status === "active"
                            ? <Button variant="outline" size="xs" onClick={() => setStatus({ id: shop.id, s: "inactive" })}>停用</Button>
                            : <Button variant="outline" size="xs" onClick={() => setStatus({ id: shop.id, s: "active" })}>啟用</Button>}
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

      {qrShop && <QRModal shop={qrShop} onClose={() => setQrShop(null)} />}
    </AdminLayout>
  );
}
