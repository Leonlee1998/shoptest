"use client";

import { useState } from "react";
import AdminLayout from "@/components/admin/AdminPageLayout";
import {
  Button, Card, CardHeader, TableWrap, TableToolbar, TablePager,
  SearchInput, FilterSelect, Badge, LoadingState, ErrorState, EmptyState,
  FormGroup, Input, Textarea, NativeSelect, SectionTitle, Toggle, Modal, Alert,
} from "@/components/admin/ui";
import { useApi, useMutation } from "@/hooks/useApi";
import { couponService, promotionService } from "@/lib/services";
import type { Coupon, Promotion } from "@/types/admin";

// ─── Shared helpers ────────────────────────────────────────────────────────

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th style={{ padding: "10px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text3)", background: "var(--sidebar)", borderBottom: "1px solid var(--border)", textTransform: "uppercase" as const, letterSpacing: ".5px", whiteSpace: "nowrap" as const }}>
      {children}
    </th>
  );
}
function Td({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return <td style={{ padding: "12px 16px", borderBottom: "1px solid var(--border-l)", fontSize: 13, verticalAlign: "middle" as const, ...style }}>{children}</td>;
}

const fmtDate = (s?: string) => s ? new Date(s).toLocaleDateString("zh-TW") : "—";
const fmtDateTime = (s?: string) => s ? new Date(s).toLocaleString("zh-TW", { dateStyle: "short", timeStyle: "short" }) : "—";

// ─── Tab navigation ────────────────────────────────────────────────────────

type TabKey = "promotions" | "coupons" | "automation" | "reviews";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "promotions",  label: "優惠活動",    icon: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" },
  { key: "coupons",     label: "優惠券",      icon: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01" },
  { key: "automation",  label: "自動化行銷",  icon: "M13 2L3 14h9l-1 8 10-12h-9l1-8z" },
  { key: "reviews",     label: "評價管理",    icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" },
];

function TabNav({ active, onChange }: { active: TabKey; onChange: (t: TabKey) => void }) {
  return (
    <div style={{ display: "flex", gap: 2, marginBottom: 24, borderBottom: "2px solid var(--border)", paddingBottom: 0 }}>
      {TABS.map((t) => (
        <button key={t.key} onClick={() => onChange(t.key)}
          style={{
            display: "flex", alignItems: "center", gap: 7,
            padding: "10px 18px", fontSize: 13, fontWeight: active === t.key ? 700 : 500,
            border: "none", background: "none", cursor: "pointer", fontFamily: "inherit",
            color: active === t.key ? "var(--primary)" : "var(--text2)",
            borderBottom: `2px solid ${active === t.key ? "var(--primary)" : "transparent"}`,
            marginBottom: -2, transition: "all .15s",
          }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
            <path d={t.icon} />
          </svg>
          {t.label}
        </button>
      ))}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 1: PROMOTIONS (優惠活動)
// ════════════════════════════════════════════════════════════════

type PromoView = "list" | "form";

const PROMO_TYPES = [
  { value: "THRESHOLD",       label: "滿額折扣",    icon: "💰", hint: "滿 NT$X 折 Y 元或打 Z 折" },
  { value: "TIERED_QUANTITY", label: "多層任選折扣", icon: "🎯", hint: "任選3件85折，任選5件8折（多層級）" },
  { value: "BUY_X_GET_Y",     label: "買X送Y",      icon: "🎁", hint: "買2件送1件，免費加購或指定商品" },
  { value: "FREE_GIFT",       label: "滿額贈品",    icon: "🎀", hint: "消費滿 NT$X 送指定贈品" },
  { value: "ADDON_PURCHASE",  label: "加價購",      icon: "➕", hint: "購買指定商品可以加價購入其他商品" },
  { value: "FLASH_SALE",      label: "限時特賣",    icon: "⚡", hint: "指定商品在特定時段折扣" },
  { value: "BUNDLE",          label: "組合優惠",    icon: "📦", hint: "指定商品組合一起購買享優惠" },
  { value: "SEASONAL",        label: "全館折扣",    icon: "🏷️", hint: "全館或指定分類活動折扣" },
] as const;

type PromoTypeValue = typeof PROMO_TYPES[number]["value"];

const DISCOUNT_TYPES = [
  { value: "PERCENTAGE",   label: "百分比折扣（%）" },
  { value: "FIXED_AMOUNT", label: "折現金（NT$）" },
  { value: "FREE_SHIPPING", label: "免運費" },
] as const;

// Multi-tier editor for TIERED_QUANTITY
type PromoTier = { minQty: number; discountType: "PERCENTAGE" | "FIXED_AMOUNT"; discountValue: number; label: string };

function TieredEditor({ tiers, onChange }: { tiers: PromoTier[]; onChange: (t: PromoTier[]) => void }) {
  const add = () => onChange([...tiers, { minQty: tiers.length > 0 ? (tiers[tiers.length - 1].minQty + 2) : 2, discountType: "PERCENTAGE", discountValue: 10, label: "" }]);
  const remove = (i: number) => onChange(tiers.filter((_, idx) => idx !== i));
  const update = (i: number, k: keyof PromoTier, v: PromoTier[keyof PromoTier]) =>
    onChange(tiers.map((t, idx) => idx === i ? { ...t, [k]: v } : t));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text2)" }}>折扣層級設定</div>
        <Button variant="outline" size="sm" onClick={add}>＋ 新增層級</Button>
      </div>
      {tiers.length === 0 && (
        <div style={{ padding: "20px", textAlign: "center", border: "2px dashed var(--border)", borderRadius: "var(--rsm)", color: "var(--text3)", fontSize: 13 }}>
          點擊「新增層級」建立多件折扣規則
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {tiers.map((t, i) => (
          <div key={i} style={{ display: "grid", gridTemplateColumns: "80px 140px 100px 1fr auto", gap: 8, alignItems: "end", padding: "12px", background: "var(--bg)", borderRadius: "var(--rsm)", border: "1px solid var(--border)" }}>
            <FormGroup label="最少件數" style={{ marginBottom: 0 }}>
              <Input type="number" min={1} value={t.minQty} onChange={(e) => update(i, "minQty", Number(e.target.value))} />
            </FormGroup>
            <FormGroup label="折扣方式" style={{ marginBottom: 0 }}>
              <NativeSelect value={t.discountType} onChange={(e) => update(i, "discountType", e.target.value as PromoTier["discountType"])}>
                <option value="PERCENTAGE">百分比（%）</option>
                <option value="FIXED_AMOUNT">折現金（NT$）</option>
              </NativeSelect>
            </FormGroup>
            <FormGroup label="折扣值" style={{ marginBottom: 0 }}>
              <Input type="number" min={0} value={t.discountValue} onChange={(e) => update(i, "discountValue", Number(e.target.value))}
                placeholder={t.discountType === "PERCENTAGE" ? "10 = 9折" : "100"} />
            </FormGroup>
            <FormGroup label="顯示文字（選填）" style={{ marginBottom: 0 }}>
              <Input value={t.label} onChange={(e) => update(i, "label", e.target.value)} placeholder={`任選${t.minQty}件${t.discountType === "PERCENTAGE" ? `${100 - t.discountValue}折` : `折NT$${t.discountValue}`}`} />
            </FormGroup>
            <div style={{ paddingBottom: 4 }}>
              <Button variant="danger" size="sm" onClick={() => remove(i)}>✕</Button>
            </div>
          </div>
        ))}
      </div>
      {tiers.length > 1 && (
        <div style={{ marginTop: 10, padding: "8px 12px", background: "var(--primary-bg)", borderRadius: "var(--rsm)", fontSize: 12, color: "var(--primary)" }}>
          💡 系統會自動套用符合條件的最高層級折扣
        </div>
      )}
    </div>
  );
}

function PromoTypeSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
      {PROMO_TYPES.map((t) => (
        <label key={t.value}
          style={{
            display: "flex", alignItems: "flex-start", gap: 10, padding: "10px 12px",
            borderRadius: "var(--rsm)", cursor: "pointer",
            background: value === t.value ? "var(--primary-bg)" : "var(--bg)",
            border: `1.5px solid ${value === t.value ? "var(--primary)" : "var(--border)"}`,
            transition: "all .15s",
          }}>
          <input type="radio" name="promoType" value={t.value} checked={value === t.value}
            onChange={() => onChange(t.value)} style={{ marginTop: 2, accentColor: "var(--primary)" }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: value === t.value ? "var(--primary)" : "var(--text)" }}>
              {t.icon} {t.label}
            </div>
            <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{t.hint}</div>
          </div>
        </label>
      ))}
    </div>
  );
}

function PromotionForm({ promo, onBack, onSaved }: { promo?: Promotion; onBack: () => void; onSaved: () => void }) {
  const isEdit = !!promo;
  const [form, setForm] = useState({
    name: promo?.name ?? "",
    type: (promo?.type ?? "THRESHOLD") as PromoTypeValue,
    discountType: promo?.discountType ?? "PERCENTAGE",
    discountValue: promo?.discountValue ?? 10,
    minOrderAmount: promo?.minOrderAmount ?? 0,
    startAt: promo?.startAt ?? "",
    endAt: promo?.endAt ?? "",
    description: promo?.description ?? "",
    stackable: promo?.stackable ?? false,
    excludeSale: (promo as any)?.excludeSale ?? true,
    showBanner: (promo as any)?.showBanner ?? true,
    sendEmail: (promo as any)?.sendEmail ?? false,
    // BUY_X_GET_Y
    buyQty: 2,
    getQty: 1,
    // FREE_GIFT
    giftProductId: "",
    giftMinOrderCents: 0,
    // ADDON_PURCHASE
    triggerProductIds: "",
    addonProductId: "",
    addonPriceCents: 0,
  });
  const [tiers, setTiers] = useState<PromoTier[]>([
    { minQty: 3, discountType: "PERCENTAGE", discountValue: 10, label: "" },
    { minQty: 5, discountType: "PERCENTAGE", discountValue: 15, label: "" },
  ]);
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const { mutate: save, loading, error } = useMutation(
    () => {
      const body = { ...form, type: form.type as any };
      return isEdit ? promotionService.update(promo!.id, body as never) : promotionService.create(body as never);
    },
    { onSuccess: onSaved }
  );

  const currentType = PROMO_TYPES.find((t) => t.value === form.type);

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Button variant="outline" size="sm" onClick={onBack}>← 返回列表</Button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{isEdit ? `編輯：${promo.name}` : "建立優惠活動"}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 20, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

          {/* Type selector */}
          <Card>
            <SectionTitle>活動類型</SectionTitle>
            <PromoTypeSelector value={form.type} onChange={(v) => set("type", v)} />
          </Card>

          {/* Basic info */}
          <Card>
            <SectionTitle>活動設定</SectionTitle>
            <FormGroup label="活動名稱" required>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={`例：${currentType?.label ?? "活動名稱"}`} />
            </FormGroup>

            {/* THRESHOLD */}
            {form.type === "THRESHOLD" && (
              <div className="form-row2">
                <FormGroup label="最低消費金額（NT$）" required>
                  <Input type="number" min={0} value={form.minOrderAmount} onChange={(e) => set("minOrderAmount", Number(e.target.value))} placeholder="例：1000" />
                </FormGroup>
                <div>
                  <FormGroup label="折扣方式" required style={{ marginBottom: 8 }}>
                    <NativeSelect value={form.discountType} onChange={(e) => set("discountType", e.target.value)}>
                      {DISCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                    </NativeSelect>
                  </FormGroup>
                  {form.discountType !== "FREE_SHIPPING" && (
                    <FormGroup label="折扣值" required style={{ marginBottom: 0 }}>
                      <Input type="number" min={0} value={form.discountValue} onChange={(e) => set("discountValue", Number(e.target.value))}
                        placeholder={form.discountType === "PERCENTAGE" ? "10 = 9折" : "100"} />
                    </FormGroup>
                  )}
                </div>
              </div>
            )}

            {/* TIERED_QUANTITY */}
            {form.type === "TIERED_QUANTITY" && (
              <TieredEditor tiers={tiers} onChange={setTiers} />
            )}

            {/* BUY_X_GET_Y */}
            {form.type === "BUY_X_GET_Y" && (
              <div className="form-row2">
                <FormGroup label="購買件數（X）" required>
                  <Input type="number" min={1} value={form.buyQty} onChange={(e) => set("buyQty", Number(e.target.value))} />
                </FormGroup>
                <FormGroup label="贈送件數（Y）" required hint="免費加購的件數">
                  <Input type="number" min={1} value={form.getQty} onChange={(e) => set("getQty", Number(e.target.value))} />
                </FormGroup>
              </div>
            )}

            {/* FREE_GIFT */}
            {form.type === "FREE_GIFT" && (
              <div className="form-row2">
                <FormGroup label="最低消費門檻（NT$）" required>
                  <Input type="number" min={0} value={form.giftMinOrderCents} onChange={(e) => set("giftMinOrderCents", Number(e.target.value))} placeholder="1000" />
                </FormGroup>
                <FormGroup label="贈品商品 ID" required hint="輸入商品 UUID 或從商品庫選取">
                  <Input value={form.giftProductId} onChange={(e) => set("giftProductId", e.target.value)} placeholder="商品 UUID" />
                </FormGroup>
              </div>
            )}

            {/* ADDON_PURCHASE */}
            {form.type === "ADDON_PURCHASE" && (
              <>
                <FormGroup label="觸發商品（購買哪些商品可加價購）">
                  <Input value={form.triggerProductIds} onChange={(e) => set("triggerProductIds", e.target.value)} placeholder="商品 UUID，多個用逗號分隔（留空 = 任意商品）" />
                </FormGroup>
                <div className="form-row2">
                  <FormGroup label="加價購商品 ID" required>
                    <Input value={form.addonProductId} onChange={(e) => set("addonProductId", e.target.value)} placeholder="商品 UUID" />
                  </FormGroup>
                  <FormGroup label="加價購特惠價（NT$）" required>
                    <Input type="number" min={0} value={form.addonPriceCents} onChange={(e) => set("addonPriceCents", Number(e.target.value))} placeholder="99" />
                  </FormGroup>
                </div>
              </>
            )}

            {/* FLASH_SALE / BUNDLE / SEASONAL - common discount setting */}
            {["FLASH_SALE", "BUNDLE", "SEASONAL"].includes(form.type) && (
              <div className="form-row2">
                <FormGroup label="折扣方式" required>
                  <NativeSelect value={form.discountType} onChange={(e) => set("discountType", e.target.value)}>
                    {DISCOUNT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </NativeSelect>
                </FormGroup>
                {form.discountType !== "FREE_SHIPPING" && (
                  <FormGroup label="折扣值" required>
                    <Input type="number" min={0} value={form.discountValue} onChange={(e) => set("discountValue", Number(e.target.value))}
                      placeholder={form.discountType === "PERCENTAGE" ? "10 = 9折" : "100"} />
                  </FormGroup>
                )}
              </div>
            )}

            <div className="form-row2">
              <FormGroup label="開始時間" required>
                <Input type="datetime-local" value={form.startAt} onChange={(e) => set("startAt", e.target.value)} />
              </FormGroup>
              <FormGroup label="結束時間" hint="留空 = 長期活動">
                <Input type="datetime-local" value={form.endAt} onChange={(e) => set("endAt", e.target.value)} />
              </FormGroup>
            </div>
            <FormGroup label="活動描述" hint="顯示在前台活動頁面">
              <Textarea value={form.description} onChange={(e) => set("description", e.target.value)} rows={2} placeholder="對顧客說明的活動內容" />
            </FormGroup>
          </Card>
        </div>

        {/* Right sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Preview */}
          <Card>
            <SectionTitle>活動摘要</SectionTitle>
            <div style={{ padding: "14px", background: "var(--bg)", borderRadius: "var(--rsm)", marginBottom: 14 }}>
              <div style={{ fontSize: 20, marginBottom: 6 }}>{currentType?.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{currentType?.label}</div>
              <div style={{ fontSize: 12, color: "var(--text3)" }}>{currentType?.hint}</div>
              {form.name && <div style={{ marginTop: 8, fontWeight: 600, fontSize: 13, color: "var(--primary)" }}>{form.name}</div>}
              {form.type === "THRESHOLD" && form.minOrderAmount > 0 && (
                <div style={{ fontSize: 12, marginTop: 4, color: "var(--text2)" }}>
                  滿 NT${form.minOrderAmount.toLocaleString()}
                  {form.discountType === "PERCENTAGE" && form.discountValue > 0 && ` 打${100 - form.discountValue}折`}
                  {form.discountType === "FIXED_AMOUNT" && form.discountValue > 0 && ` 折NT$${form.discountValue}`}
                  {form.discountType === "FREE_SHIPPING" && " 免運費"}
                </div>
              )}
              {form.type === "BUY_X_GET_Y" && (
                <div style={{ fontSize: 12, marginTop: 4, color: "var(--text2)" }}>
                  買 {form.buyQty} 件送 {form.getQty} 件
                </div>
              )}
              {form.type === "TIERED_QUANTITY" && tiers.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  {tiers.sort((a, b) => a.minQty - b.minQty).map((t, i) => (
                    <div key={i} style={{ fontSize: 11, color: "var(--text2)", padding: "2px 0" }}>
                      {t.label || `任選${t.minQty}件 ${t.discountType === "PERCENTAGE" ? `打${100 - t.discountValue}折` : `折NT$${t.discountValue}`}`}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>

          {/* Options */}
          <Card>
            <SectionTitle>活動選項</SectionTitle>
            {[
              { key: "stackable",   label: "可與優惠碼疊加", hint: "允許顧客同時使用優惠碼" },
              { key: "excludeSale", label: "排除特價商品",    hint: "已特價商品不套用此活動" },
              { key: "showBanner",  label: "首頁顯示 Banner", hint: "自動在首頁顯示活動橫幅" },
              { key: "sendEmail",   label: "發送 Email 通知", hint: "活動開始時自動發送 EDM" },
            ].map(({ key, label, hint }) => (
              <div key={key} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 14 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>{hint}</div>
                </div>
                <Toggle checked={(form as any)[key]} onChange={(v) => set(key, v)} />
              </div>
            ))}
          </Card>

          <Card>
            {error && <Alert type="danger"><span>{error}</span></Alert>}
            <Button variant="primary" loading={loading} onClick={() => save(undefined)}
              style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}>
              {isEdit ? "儲存變更" : "建立活動"}
            </Button>
            <Button variant="outline" onClick={onBack} style={{ width: "100%", justifyContent: "center" }}>取消</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PromotionsTab() {
  const [view, setView] = useState<PromoView>("list");
  const [editing, setEditing] = useState<Promotion | undefined>();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => promotionService.list({ page, pageSize: 20, status: statusFilter }),
    [page, statusFilter, typeFilter]
  );
  const { mutate: pause } = useMutation((id: string) => promotionService.pause(id), { onSuccess: refetch });

  if (view === "form") {
    return (
      <PromotionForm
        promo={editing}
        onBack={() => { setView("list"); setEditing(undefined); }}
        onSaved={() => { refetch(); setView("list"); setEditing(undefined); }}
      />
    );
  }

  const STATUS_FILTER_OPTS = [
    { v: "", l: "全部狀態" }, { v: "active", l: "進行中" },
    { v: "scheduled", l: "即將開始" }, { v: "paused", l: "暫停" }, { v: "ended", l: "已結束" },
  ];

  return (
    <div>
      {/* KPI */}
      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { label: "進行中活動",   value: data?.data.filter((p) => p.status === "active").length ?? "—",    color: "var(--primary)" },
          { label: "即將開始",     value: data?.data.filter((p) => p.status === "scheduled").length ?? "—", color: "var(--warning)" },
          { label: "本月帶動收益", value: `NT$${((data?.data.reduce((s, p) => s + (p.revenue ?? 0), 0) ?? 0) / 1000).toFixed(0)}K`, color: "var(--success)" },
          { label: "總活動數",     value: data?.total ?? "—", color: "var(--text2)" },
        ].map(({ label, value, color }) => (
          <Card key={label} style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "monospace", color }}>{value}</div>
          </Card>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div style={{ display: "flex", gap: 6 }}>
          {STATUS_FILTER_OPTS.map(({ v, l }) => (
            <button key={v} onClick={() => { setStatusFilter(v); setPage(1); }}
              className={`btn ${statusFilter === v ? "btn-primary" : "btn-outline"} btn-sm`}
              style={{ borderRadius: 20 }}>{l}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="flt">
            <option value="">全部類型</option>
            {PROMO_TYPES.map((t) => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}
          </select>
          <Button variant="primary" onClick={() => { setEditing(undefined); setView("form"); }}>
            + 建立活動
          </Button>
        </div>
      </div>

      {loading && <LoadingState />}
      {error && <ErrorState message={error} onRetry={refetch} />}
      {data?.data.length === 0 && <EmptyState label="促銷活動" />}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {data?.data.map((p) => {
          const typeInfo = PROMO_TYPES.find((t) => t.value === p.type);
          const pct = p.targetCount ? Math.min(100, Math.round(((p as any).usedCount / p.targetCount) * 100)) : 0;
          return (
            <Card key={p.id} style={{ border: p.status === "active" ? "1px solid var(--primary)30" : "1px solid var(--border)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                {/* Type icon */}
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "var(--primary-bg)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
                  {typeInfo?.icon ?? "🏷️"}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 15, fontWeight: 700 }}>{p.name}</span>
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 20, background: "var(--bg)", color: "var(--text3)", border: "1px solid var(--border)" }}>
                      {typeInfo?.label ?? p.type}
                    </span>
                    {p.status === "active" && <Badge variant="active">進行中</Badge>}
                    {p.status === "scheduled" && <Badge variant="pending">即將開始</Badge>}
                    {p.status === "paused" && <Badge variant="draft">暫停</Badge>}
                    {p.status === "ended" && <Badge variant="inactive">已結束</Badge>}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 12 }}>
                    {fmtDate(p.startAt)} – {p.endAt ? fmtDate(p.endAt) : "長期活動"}
                    {p.description && ` · ${p.description}`}
                  </div>
                  <div className="g4" style={{ gap: 12 }}>
                    {[
                      { l: "使用次數", v: ((p as any).usedCount ?? 0).toLocaleString() },
                      { l: "帶動收益", v: `NT$${((p.revenue ?? 0) / 1000).toFixed(0)}K` },
                      { l: "達成率",   v: `${pct}%` },
                      { l: "目標次數", v: p.targetCount?.toLocaleString() ?? "—" },
                    ].map(({ l, v }) => (
                      <div key={l}>
                        <div style={{ fontSize: 10, color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 2 }}>{l}</div>
                        <div style={{ fontSize: 16, fontWeight: 700, fontFamily: "monospace" }}>{v}</div>
                      </div>
                    ))}
                  </div>
                  {p.targetCount && (
                    <div style={{ marginTop: 10 }}>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%`, background: "var(--primary)" }} />
                      </div>
                    </div>
                  )}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                  <Button variant="outline" size="sm" onClick={() => { setEditing(p); setView("form"); }}>編輯</Button>
                  {p.status === "active" && <Button variant="outline" size="sm" onClick={() => pause(p.id)}>暫停</Button>}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 2: COUPONS (優惠券)
// ════════════════════════════════════════════════════════════════

type CouponView = "list" | "form";

const COUPON_TYPE_PRESETS = [
  { value: "percentage",    label: "百分比折扣",    icon: "%",  hint: "例：8折優惠碼" },
  { value: "fixed",         label: "固定折現金",    icon: "NT$", hint: "例：折NT$100" },
  { value: "free_shipping", label: "免運費",        icon: "🚚",  hint: "免除運費" },
  { value: "points_bonus",  label: "點數加倍",      icon: "⭐",  hint: "消費可獲得雙倍紅利點數" },
] as const;

function CouponForm({ coupon, onBack, onSaved }: { coupon?: Coupon; onBack: () => void; onSaved: () => void }) {
  const isEdit = !!coupon;
  const [form, setForm] = useState({
    code: coupon?.code ?? "",
    name: coupon?.name ?? "",
    discountType: coupon?.discountType ?? "percentage",
    discountValue: coupon?.discountValue ?? 10,
    minOrderAmount: coupon?.minOrderAmount ?? 0,
    usageLimit: coupon?.usageLimit?.toString() ?? "",
    usagePerUser: coupon?.usagePerUser?.toString() ?? "1",
    startAt: coupon?.startAt ?? "",
    endAt: coupon?.endAt ?? "",
    applicableTo: coupon?.applicableTo ?? "all",
    isNewMemberOnly: coupon?.isNewMemberOnly ?? false,
    stackable: coupon?.stackable ?? false,
    excludeSale: coupon?.excludeSale ?? true,
    autoGenerate: false,
    batchQty: 10,
    prefix: "SALE",
  });
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const autoSlug = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    return form.prefix + "-" + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  };

  const { mutate: save, loading, error } = useMutation(
    () => couponService.create({
      ...form,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
      usagePerUser: form.usagePerUser ? Number(form.usagePerUser) : undefined,
      minOrderAmount: form.minOrderAmount || undefined,
      startAt: form.startAt || undefined,
      endAt: form.endAt || undefined,
      status: "active",
    } as never),
    { onSuccess: onSaved }
  );

  const discountPreview = () => {
    if (form.discountType === "percentage") return `${form.discountValue}% OFF（${100 - form.discountValue}折）`;
    if (form.discountType === "fixed") return `折 NT$${form.discountValue}`;
    if (form.discountType === "free_shipping") return "免運費";
    return "點數加倍";
  };

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
        <Button variant="outline" size="sm" onClick={onBack}>← 返回列表</Button>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{isEdit ? `編輯：${coupon.code}` : "建立優惠券"}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 20, alignItems: "start" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <SectionTitle>優惠券類型</SectionTitle>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 }}>
              {COUPON_TYPE_PRESETS.map((t) => (
                <label key={t.value}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                    borderRadius: "var(--rsm)", cursor: "pointer",
                    background: form.discountType === t.value ? "var(--primary-bg)" : "var(--bg)",
                    border: `1.5px solid ${form.discountType === t.value ? "var(--primary)" : "var(--border)"}`,
                  }}>
                  <input type="radio" name="couponType" value={t.value} checked={form.discountType === t.value}
                    onChange={() => set("discountType", t.value)} style={{ accentColor: "var(--primary)" }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: form.discountType === t.value ? "var(--primary)" : "var(--text)" }}>
                      {t.icon} {t.label}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--text3)" }}>{t.hint}</div>
                  </div>
                </label>
              ))}
            </div>
          </Card>

          <Card>
            <SectionTitle>優惠券設定</SectionTitle>
            {/* Code + auto generate */}
            <FormGroup label="優惠碼" required hint="大寫英數字">
              <div style={{ display: "flex", gap: 8 }}>
                <Input value={form.code} onChange={(e) => set("code", e.target.value.toUpperCase().replace(/[^A-Z0-9-_]/g, ""))}
                  placeholder="例：WELCOME2024" style={{ flex: 1 }} />
                <Button variant="outline" size="sm" onClick={() => set("code", autoSlug())} title="自動產生">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
                    <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                  </svg>
                  亂數產生
                </Button>
              </div>
            </FormGroup>
            <FormGroup label="優惠券名稱" hint="後台備注用，不顯示給顧客">
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="例：新會員歡迎券" />
            </FormGroup>

            {form.discountType !== "free_shipping" && form.discountType !== "points_bonus" && (
              <div className="form-row2">
                <FormGroup label={form.discountType === "percentage" ? "折扣百分比（%）" : "折現金額（NT$）"} required
                  hint={form.discountType === "percentage" ? "輸入 20 = 打8折" : undefined}>
                  <Input type="number" min={0} value={form.discountValue} onChange={(e) => set("discountValue", Number(e.target.value))} />
                </FormGroup>
                <FormGroup label="最低消費金額（NT$）" hint="0 = 無限制">
                  <Input type="number" min={0} value={form.minOrderAmount} onChange={(e) => set("minOrderAmount", Number(e.target.value))} />
                </FormGroup>
              </div>
            )}

            <div className="form-row2">
              <FormGroup label="總使用次數上限" hint="留空 = 無上限">
                <Input type="number" min={1} value={form.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} placeholder="無上限" />
              </FormGroup>
              <FormGroup label="每人使用次數上限">
                <Input type="number" min={1} value={form.usagePerUser} onChange={(e) => set("usagePerUser", e.target.value)} />
              </FormGroup>
            </div>
            <div className="form-row2">
              <FormGroup label="生效日期" hint="留空 = 立即生效">
                <Input type="date" value={form.startAt} onChange={(e) => set("startAt", e.target.value)} />
              </FormGroup>
              <FormGroup label="到期日" hint="留空 = 永不到期">
                <Input type="date" value={form.endAt} onChange={(e) => set("endAt", e.target.value)} />
              </FormGroup>
            </div>
            <FormGroup label="適用範圍">
              <NativeSelect value={form.applicableTo} onChange={(e) => set("applicableTo", e.target.value)}>
                <option value="all">全部商品</option>
                <option value="category">指定分類</option>
                <option value="product">指定商品</option>
              </NativeSelect>
            </FormGroup>

            {/* Batch generate toggle */}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14, marginTop: 4 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>批次產生</div>
                  <div style={{ fontSize: 11, color: "var(--text3)" }}>一次產生多個隨機優惠碼（例：寄給多位 KOL）</div>
                </div>
                <Toggle checked={form.autoGenerate} onChange={(v) => set("autoGenerate", v)} />
              </div>
              {form.autoGenerate && (
                <div className="form-row2">
                  <FormGroup label="前綴碼" style={{ marginBottom: 0 }}>
                    <Input value={form.prefix} onChange={(e) => set("prefix", e.target.value.toUpperCase())} placeholder="SALE" />
                  </FormGroup>
                  <FormGroup label="產生數量" style={{ marginBottom: 0 }}>
                    <Input type="number" min={1} max={1000} value={form.batchQty} onChange={(e) => set("batchQty", Number(e.target.value))} />
                  </FormGroup>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Preview card */}
          <Card>
            <SectionTitle>預覽</SectionTitle>
            <div className="coupon-card" style={{ marginBottom: 14 }}>
              <div className="coupon-code">{form.code || "WELCOME10"}</div>
              <div className="coupon-desc">{form.name || "優惠券"}</div>
              <div className="coupon-meta">
                <div className="coupon-meta-item">
                  <div className="label">折扣</div>
                  <div className="val">{discountPreview()}</div>
                </div>
                <div className="coupon-meta-item">
                  <div className="label">最低消費</div>
                  <div className="val">{form.minOrderAmount ? `NT$${form.minOrderAmount}` : "無限制"}</div>
                </div>
                {form.endAt && (
                  <div className="coupon-meta-item">
                    <div className="label">效期</div>
                    <div className="val">{fmtDate(form.endAt)}</div>
                  </div>
                )}
              </div>
            </div>

            <SectionTitle>限制條件</SectionTitle>
            {[
              { key: "isNewMemberOnly", label: "僅限新會員" },
              { key: "stackable",       label: "可與促銷活動疊加" },
              { key: "excludeSale",     label: "排除特價商品" },
            ].map(({ key, label }) => (
              <div key={key} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <span style={{ fontSize: 13 }}>{label}</span>
                <Toggle checked={(form as any)[key]} onChange={(v) => set(key, v)} />
              </div>
            ))}
          </Card>

          <Card>
            {error && <Alert type="danger"><span style={{ fontSize: 12 }}>{error}</span></Alert>}
            <Button variant="primary" loading={loading} onClick={() => save(undefined)}
              style={{ width: "100%", justifyContent: "center", marginBottom: 8 }}>
              {form.autoGenerate ? `批次產生 ${form.batchQty} 張優惠券` : (isEdit ? "儲存變更" : "建立優惠券")}
            </Button>
            <Button variant="outline" onClick={onBack} style={{ width: "100%", justifyContent: "center" }}>取消</Button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CouponsTab() {
  const [view, setView] = useState<CouponView>("list");
  const [editing, setEditing] = useState<Coupon | undefined>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const { data, loading, error, refetch } = useApi(
    () => couponService.list({ page, pageSize: 20, search, status }),
    [page, search, status]
  );
  const { mutate: setStatus_ } = useMutation(
    ({ id, s }: { id: string; s: Coupon["status"] }) => couponService.setStatus(id, s),
    { onSuccess: refetch }
  );

  if (view === "form") {
    return (
      <CouponForm
        coupon={editing}
        onBack={() => { setView("list"); setEditing(undefined); }}
        onSaved={() => { refetch(); setView("list"); setEditing(undefined); }}
      />
    );
  }

  const pct = (c: Coupon) => c.usageLimit ? Math.round((c.usedCount / c.usageLimit) * 100) : 100;

  return (
    <div>
      {/* KPI */}
      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { label: "啟用中優惠券", value: data?.data.filter((c) => c.status === "active").length ?? "—",   color: "var(--primary)" },
          { label: "本月使用次數", value: data?.data.reduce((s, c) => s + c.usedCount, 0).toLocaleString() ?? "—", color: "var(--success)" },
          { label: "即將到期（7天）", value: data?.data.filter((c) => {
              if (!c.endAt) return false;
              const diff = new Date(c.endAt).getTime() - Date.now();
              return diff > 0 && diff < 7 * 86400000;
            }).length ?? "—", color: "var(--danger)" },
          { label: "總優惠券數", value: data?.total ?? "—", color: "var(--text2)" },
        ].map(({ label, value, color }) => (
          <Card key={label} style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "monospace", color }}>{value}</div>
          </Card>
        ))}
      </div>

      <TableWrap>
        <TableToolbar>
          <SearchInput placeholder="搜尋優惠碼..." value={search} onChange={(v) => { setSearch(v); setPage(1); }} />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="flt">
            <option value="">全部類型</option>
            <option value="percentage">% 折扣</option>
            <option value="fixed">折現金</option>
            <option value="free_shipping">免運費</option>
          </select>
          <FilterSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }}>
            <option value="">全部狀態</option>
            <option value="active">啟用中</option>
            <option value="inactive">已停用</option>
            <option value="expired">已到期</option>
          </FilterSelect>
          <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text3)" }}>共 {data?.total ?? "—"} 張</span>
          <Button variant="primary" size="sm" onClick={() => { setEditing(undefined); setView("form"); }}>+ 建立優惠券</Button>
        </TableToolbar>

        {loading && <LoadingState />}
        {error && <ErrorState message={error} onRetry={refetch} />}
        {data?.data.length === 0 && <EmptyState label="優惠券" />}

        {data && data.data.length > 0 && (
          <>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr><Th>優惠碼</Th><Th>折扣</Th><Th>最低消費</Th><Th>使用進度</Th><Th>有效期限</Th><Th>狀態</Th><Th>操作</Th></tr>
                </thead>
                <tbody>
                  {data.data.map((c) => {
                    const p = pct(c);
                    const expiringSoon = c.endAt && (new Date(c.endAt).getTime() - Date.now()) < 7 * 86400000 && new Date(c.endAt).getTime() > Date.now();
                    return (
                      <tr key={c.id} style={{ borderBottom: "1px solid var(--border-l)" }}>
                        <Td>
                          <div style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 700, color: c.status === "expired" ? "var(--text3)" : "var(--primary)", letterSpacing: 1 }}>
                            {c.code}
                          </div>
                          {c.name && <div style={{ fontSize: 11, color: "var(--text3)" }}>{c.name}</div>}
                        </Td>
                        <Td>
                          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--primary)" }}>
                            {c.discountType === "percentage" ? `${c.discountValue}% OFF` :
                             c.discountType === "fixed" ? `-NT$${c.discountValue}` : "免運"}
                          </span>
                        </Td>
                        <Td style={{ fontFamily: "monospace" }}>{c.minOrderAmount ? `NT$${c.minOrderAmount.toLocaleString()}` : "—"}</Td>
                        <Td>
                          <div style={{ minWidth: 130 }}>
                            <div style={{ fontSize: 12, fontFamily: "monospace", marginBottom: 4 }}>{c.usedCount} / {c.usageLimit ?? "∞"}</div>
                            <div className="progress-track">
                              <div className="progress-fill" style={{ width: `${p}%`, background: p >= 100 ? "var(--danger)" : p >= 80 ? "var(--warning)" : "var(--success)" }} />
                            </div>
                          </div>
                        </Td>
                        <Td style={{ fontSize: 12 }}>
                          <div style={{ color: expiringSoon ? "var(--danger)" : "var(--text3)" }}>
                            {expiringSoon && "⚠ "}{c.endAt ? fmtDate(c.endAt) : "無期限"}
                          </div>
                        </Td>
                        <Td>
                          <Badge variant={c.status === "active" ? "active" : c.status === "expired" ? "inactive" : "draft"}>
                            {c.status === "active" ? "啟用中" : c.status === "expired" ? "已到期" : "已停用"}
                          </Badge>
                        </Td>
                        <Td>
                          <div style={{ display: "flex", gap: 5 }}>
                            <Button variant="outline" size="xs" onClick={() => { setEditing(c); setView("form"); }}>編輯</Button>
                            {c.status === "active"
                              ? <Button variant="outline" size="xs" onClick={() => setStatus_({ id: c.id, s: "inactive" })}>停用</Button>
                              : c.status !== "expired"
                                ? <Button variant="outline" size="xs" onClick={() => setStatus_({ id: c.id, s: "active" })}>啟用</Button>
                                : null}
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
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 3: AUTOMATION (自動化行銷)
// ════════════════════════════════════════════════════════════════

type TriggerEvent = {
  value: string;
  label: string;
  icon: string;
  hint: string;
  category: "lifecycle" | "transaction" | "retention";
};

const TRIGGER_EVENTS: TriggerEvent[] = [
  // Lifecycle
  { value: "MEMBER_REGISTER",  label: "會員註冊禮",      icon: "🎉", hint: "新會員完成註冊時自動觸發",          category: "lifecycle" },
  { value: "MEMBER_BIRTHDAY",  label: "生日禮",          icon: "🎂", hint: "會員生日當月自動發放",               category: "lifecycle" },
  { value: "TIER_UPGRADE",     label: "等級升級禮",      icon: "🏅", hint: "會員升級至指定等級時觸發",           category: "lifecycle" },
  // Transaction
  { value: "FIRST_ORDER",      label: "首購禮",          icon: "🛍️", hint: "首次完成購買時觸發",                 category: "transaction" },
  { value: "ORDER_COMPLETE",   label: "訂單完成獎勵",    icon: "✅", hint: "每次訂單完成後自動發點數或券",       category: "transaction" },
  { value: "PRODUCT_PURCHASE", label: "特定商品購買獎勵", icon: "🎯", hint: "購買指定商品後觸發（可設多個商品）", category: "transaction" },
  // Retention
  { value: "CART_ABANDONED",   label: "購物車未結帳提醒", icon: "🛒", hint: "加入購物車後 N 分鐘未結帳，發送提醒", category: "retention" },
  { value: "COUPON_EXPIRING",  label: "優惠券到期通知",  icon: "⏰", hint: "優惠券到期前 N 天自動提醒",           category: "retention" },
  { value: "POINT_EXPIRING",   label: "點數到期通知",    icon: "💎", hint: "紅利點數到期前 N 天自動提醒",         category: "retention" },
];

type TriggerCategory = "all" | "lifecycle" | "transaction" | "retention";

const CATEGORY_LABELS: Record<TriggerCategory, string> = {
  all:         "全部",
  lifecycle:   "會員生命週期",
  transaction: "交易行為",
  retention:   "留存回購",
};

// Mock trigger data
const MOCK_TRIGGERS = [
  { id: "1", name: "新會員歡迎券", event: "MEMBER_REGISTER", isActive: true, rewardType: "COUPON", totalFired: 1248, lastFiredAt: "2025-03-09T10:30:00Z" },
  { id: "2", name: "生日100點紅利", event: "MEMBER_BIRTHDAY", isActive: true, rewardType: "POINTS", totalFired: 342, lastFiredAt: "2025-03-01T00:00:00Z" },
  { id: "3", name: "首購9折優惠", event: "FIRST_ORDER", isActive: true, rewardType: "COUPON", totalFired: 89, lastFiredAt: "2025-03-08T16:22:00Z" },
  { id: "4", name: "購物車未結帳提醒（24小時）", event: "CART_ABANDONED", isActive: false, rewardType: "COUPON", totalFired: 0, lastFiredAt: null },
];

function TriggerFormModal({ event, onClose, onSaved }: { event: TriggerEvent | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState({
    name: event ? `${event.label}` : "",
    delayMinutes: event?.value === "CART_ABANDONED" ? 1440 : 0,
    rewardType: "COUPON" as "COUPON" | "POINTS" | "FREE_SHIPPING",
    // Coupon reward
    couponDiscountType: "percentage" as "percentage" | "fixed" | "free_shipping",
    couponDiscountValue: 10,
    couponExpiryDays: 30,
    couponPrefix: "AUTO",
    // Points reward
    pointsDelta: 100,
    pointsNote: event?.label ?? "自動化行銷獎勵",
    // Limits
    maxFiresPerUser: 1,
    // Email
    sendEmail: true,
    emailSubject: `🎁 ${event?.label ?? "您有一份專屬優惠"}`,
  });
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  if (!event) return null;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
      <div className="card" style={{ width: 560, maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div style={{ fontSize: 28 }}>{event.icon}</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{event.label}</div>
            <div style={{ fontSize: 12, color: "var(--text3)" }}>{event.hint}</div>
          </div>
          <button onClick={onClose} style={{ marginLeft: "auto", background: "none", border: "none", cursor: "pointer", fontSize: 22, color: "var(--text3)" }}>×</button>
        </div>

        <FormGroup label="規則名稱" required>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder={event.label} />
        </FormGroup>

        {/* Delay setting (only for some events) */}
        {["CART_ABANDONED", "COUPON_EXPIRING", "POINT_EXPIRING"].includes(event.value) && (
          <FormGroup label={event.value === "CART_ABANDONED" ? "幾分鐘後觸發" : "到期前幾天提醒"}
            hint={event.value === "CART_ABANDONED" ? "建議 60–1440 分鐘（1小時到1天）" : "建議 7 天"}>
            <Input type="number" min={1} value={form.delayMinutes}
              onChange={(e) => set("delayMinutes", Number(e.target.value))}
              placeholder={event.value === "CART_ABANDONED" ? "1440（24小時）" : "7（天）"} />
          </FormGroup>
        )}

        {/* Reward type selector */}
        <SectionTitle>獎勵類型</SectionTitle>
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          {(["COUPON", "POINTS", "FREE_SHIPPING"] as const).map((r) => (
            <label key={r}
              style={{
                flex: 1, display: "flex", alignItems: "center", gap: 8, padding: "10px 12px",
                borderRadius: "var(--rsm)", cursor: "pointer",
                background: form.rewardType === r ? "var(--primary-bg)" : "var(--bg)",
                border: `1.5px solid ${form.rewardType === r ? "var(--primary)" : "var(--border)"}`,
              }}>
              <input type="radio" name="rewardType" value={r} checked={form.rewardType === r}
                onChange={() => set("rewardType", r)} style={{ accentColor: "var(--primary)" }} />
              <div style={{ fontSize: 12, fontWeight: 700, color: form.rewardType === r ? "var(--primary)" : "var(--text)" }}>
                {{ COUPON: "🎫 發放優惠券", POINTS: "⭐ 發放點數", FREE_SHIPPING: "🚚 發放免運券" }[r]}
              </div>
            </label>
          ))}
        </div>

        {/* Coupon reward config */}
        {form.rewardType === "COUPON" && (
          <div style={{ padding: 14, background: "var(--bg)", borderRadius: "var(--rsm)", border: "1px solid var(--border)", marginBottom: 14 }}>
            <div className="form-row2">
              <FormGroup label="折扣類型" style={{ marginBottom: 0 }}>
                <NativeSelect value={form.couponDiscountType} onChange={(e) => set("couponDiscountType", e.target.value)}>
                  <option value="percentage">百分比折扣</option>
                  <option value="fixed">折現金</option>
                  <option value="free_shipping">免運費</option>
                </NativeSelect>
              </FormGroup>
              {form.couponDiscountType !== "free_shipping" && (
                <FormGroup label={form.couponDiscountType === "percentage" ? "折扣（%）" : "折現金（NT$）"} style={{ marginBottom: 0 }}>
                  <Input type="number" min={0} value={form.couponDiscountValue}
                    onChange={(e) => set("couponDiscountValue", Number(e.target.value))} />
                </FormGroup>
              )}
            </div>
            <div className="form-row2" style={{ marginTop: 12 }}>
              <FormGroup label="有效天數" hint="發放後幾天內可使用" style={{ marginBottom: 0 }}>
                <Input type="number" min={1} value={form.couponExpiryDays}
                  onChange={(e) => set("couponExpiryDays", Number(e.target.value))} />
              </FormGroup>
              <FormGroup label="優惠碼前綴" style={{ marginBottom: 0 }}>
                <Input value={form.couponPrefix} onChange={(e) => set("couponPrefix", e.target.value.toUpperCase())} placeholder="AUTO" />
              </FormGroup>
            </div>
          </div>
        )}

        {/* Points reward config */}
        {form.rewardType === "POINTS" && (
          <div style={{ padding: 14, background: "var(--bg)", borderRadius: "var(--rsm)", border: "1px solid var(--border)", marginBottom: 14 }}>
            <div className="form-row2">
              <FormGroup label="發放點數" required style={{ marginBottom: 0 }}>
                <Input type="number" min={1} value={form.pointsDelta} onChange={(e) => set("pointsDelta", Number(e.target.value))} />
              </FormGroup>
              <FormGroup label="點數備注（顯示於點數紀錄）" style={{ marginBottom: 0 }}>
                <Input value={form.pointsNote} onChange={(e) => set("pointsNote", e.target.value)} />
              </FormGroup>
            </div>
          </div>
        )}

        {/* Limits */}
        <SectionTitle>規則限制</SectionTitle>
        <div className="form-row2" style={{ marginBottom: 16 }}>
          <FormGroup label="每位會員最多觸發次數" style={{ marginBottom: 0 }}>
            <Input type="number" min={1} value={form.maxFiresPerUser} onChange={(e) => set("maxFiresPerUser", Number(e.target.value))} />
          </FormGroup>
          <FormGroup label="Email 主旨" hint="空白 = 不寄送 Email" style={{ marginBottom: 0 }}>
            <Input value={form.emailSubject} onChange={(e) => set("emailSubject", e.target.value)} />
          </FormGroup>
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <Button variant="primary" onClick={onSaved} style={{ flex: 1, justifyContent: "center" }}>
            建立自動化規則
          </Button>
          <Button variant="outline" onClick={onClose}>取消</Button>
        </div>
      </div>
    </div>
  );
}

function AutomationTab() {
  const [catFilter, setCatFilter] = useState<TriggerCategory>("all");
  const [addingEvent, setAddingEvent] = useState<TriggerEvent | null>(null);
  const [triggers, setTriggers] = useState(MOCK_TRIGGERS);

  const toggleActive = (id: string) =>
    setTriggers((prev) => prev.map((t) => t.id === id ? { ...t, isActive: !t.isActive } : t));

  const filtered = catFilter === "all" ? TRIGGER_EVENTS : TRIGGER_EVENTS.filter((e) => e.category === catFilter);
  const activeTriggers = triggers.filter((t) => t.isActive);

  return (
    <div>
      {/* Summary */}
      <div className="g4" style={{ marginBottom: 24 }}>
        {[
          { label: "啟用規則數",   value: activeTriggers.length,                            color: "var(--primary)" },
          { label: "本月觸發次數", value: triggers.reduce((s, t) => s + t.totalFired, 0).toLocaleString(), color: "var(--success)" },
          { label: "轉換訂單",     value: "—",                                              color: "var(--warning)" },
          { label: "預估帶動收益", value: "NT$—",                                           color: "var(--purple, #8B5CF6)" },
        ].map(({ label, value, color }) => (
          <Card key={label} style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "monospace", color }}>{value}</div>
          </Card>
        ))}
      </div>

      {/* Category filter tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 20 }}>
        {(Object.keys(CATEGORY_LABELS) as TriggerCategory[]).map((c) => (
          <button key={c} onClick={() => setCatFilter(c)}
            className={`btn ${catFilter === c ? "btn-primary" : "btn-outline"} btn-sm`}
            style={{ borderRadius: 20 }}>
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        {filtered.map((event) => {
          const existing = triggers.find((t) => t.event === event.value);
          return (
            <div key={event.value}
              style={{
                display: "flex", alignItems: "flex-start", gap: 14, padding: "16px",
                background: "#fff", borderRadius: "var(--rlg)",
                border: `1.5px solid ${existing?.isActive ? "var(--primary)30" : "var(--border)"}`,
                boxShadow: "var(--shadow-sm)",
              }}>
              {/* Icon */}
              <div style={{ fontSize: 24, lineHeight: 1, flexShrink: 0, marginTop: 2 }}>{event.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 3 }}>{event.label}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 10, lineHeight: 1.5 }}>{event.hint}</div>
                {existing ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <Toggle checked={existing.isActive} onChange={() => toggleActive(existing.id)} label={existing.isActive ? "啟用中" : "已停用"} />
                    <div style={{ fontSize: 11, color: "var(--text3)" }}>
                      觸發 {existing.totalFired.toLocaleString()} 次
                      {existing.lastFiredAt && ` · 上次 ${fmtDate(existing.lastFiredAt)}`}
                    </div>
                    <Button variant="outline" size="xs" style={{ marginLeft: "auto" }}
                      onClick={() => setAddingEvent(event)}>設定</Button>
                  </div>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setAddingEvent(event)}>
                    + 建立規則
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Active rules list */}
      {triggers.length > 0 && (
        <Card>
          <CardHeader title="已設定的自動化規則" subtitle={`共 ${triggers.length} 條規則`} />
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr><Th>規則名稱</Th><Th>觸發事件</Th><Th>獎勵類型</Th><Th>觸發次數</Th><Th>狀態</Th><Th>操作</Th></tr>
              </thead>
              <tbody>
                {triggers.map((t) => {
                  const evt = TRIGGER_EVENTS.find((e) => e.value === t.event);
                  return (
                    <tr key={t.id} style={{ borderBottom: "1px solid var(--border-l)" }}>
                      <Td><span style={{ fontWeight: 600 }}>{t.name}</span></Td>
                      <Td>
                        <span style={{ fontSize: 12 }}>{evt?.icon} {evt?.label ?? t.event}</span>
                      </Td>
                      <Td>
                        <Badge variant={t.rewardType === "COUPON" ? "new" : t.rewardType === "POINTS" ? "warning" : "active"}>
                          {{ COUPON: "🎫 優惠券", POINTS: "⭐ 點數", FREE_SHIPPING: "🚚 免運" }[t.rewardType]}
                        </Badge>
                      </Td>
                      <Td style={{ fontFamily: "monospace", fontWeight: 700 }}>{t.totalFired.toLocaleString()}</Td>
                      <Td>
                        <Toggle checked={t.isActive} onChange={() => toggleActive(t.id)} label={t.isActive ? "啟用中" : "已停用"} />
                      </Td>
                      <Td>
                        <div style={{ display: "flex", gap: 5 }}>
                          <Button variant="outline" size="xs" onClick={() => setAddingEvent(TRIGGER_EVENTS.find((e) => e.value === t.event) ?? null)}>
                            編輯
                          </Button>
                          <Button variant="danger" size="xs" onClick={() => setTriggers((p) => p.filter((x) => x.id !== t.id))}>刪除</Button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {addingEvent && (
        <TriggerFormModal
          event={addingEvent}
          onClose={() => setAddingEvent(null)}
          onSaved={() => {
            setTriggers((p) => [...p, {
              id: Date.now().toString(), name: addingEvent.label,
              event: addingEvent.value, isActive: true, rewardType: "COUPON",
              totalFired: 0, lastFiredAt: null,
            }]);
            setAddingEvent(null);
          }}
        />
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// TAB 4: REVIEWS (評價管理)
// ════════════════════════════════════════════════════════════════

// Mock reviews
const MOCK_REVIEWS = [
  { id: "1", productName: "經典白色T恤", userName: "王小明", rating: 5, title: "非常好穿！", body: "布料很舒適，尺寸準確，非常推薦。", status: "PENDING", isVerified: true, createdAt: "2025-03-09T08:00:00Z" },
  { id: "2", productName: "黑色牛仔褲", userName: "李小華", rating: 4, title: "品質不錯", body: "版型很好，只是顏色比圖片深一點點。", status: "PENDING", isVerified: true, createdAt: "2025-03-08T14:30:00Z" },
  { id: "3", productName: "運動鞋", userName: "陳大偉", rating: 2, title: "有點失望", body: "材質感覺沒有照片好，而且比預期重。", status: "PENDING", isVerified: false, createdAt: "2025-03-07T10:00:00Z" },
  { id: "4", productName: "棉質連帽衫", userName: "張美麗", rating: 5, title: "超級推薦！", body: "第二次購買了，品質一如既往地好。", status: "APPROVED", isVerified: true, createdAt: "2025-03-06T09:00:00Z" },
  { id: "5", productName: "皮革錢包", userName: "林志豪", rating: 1, title: "廣告不實", body: "跟網站圖片差很多，要求退款。", status: "REJECTED", isVerified: true, createdAt: "2025-03-05T16:00:00Z" },
];

function StarRating({ rating }: { rating: number }) {
  return (
    <div style={{ display: "flex", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} viewBox="0 0 24 24" fill={s <= rating ? "#F59E0B" : "none"} stroke="#F59E0B" strokeWidth={1.5} style={{ width: 14, height: 14 }}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      ))}
    </div>
  );
}

function ReviewsTab() {
  const [reviews, setReviews] = useState(MOCK_REVIEWS);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [search, setSearch] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const updateStatus = (id: string, status: string) =>
    setReviews((prev) => prev.map((r) => r.id === id ? { ...r, status } : r));

  const filtered = reviews.filter((r) => {
    if (statusFilter && r.status !== statusFilter) return false;
    if (search && !r.productName.includes(search) && !r.userName.includes(search) && !r.body.includes(search)) return false;
    return true;
  });

  const pending = reviews.filter((r) => r.status === "PENDING").length;

  return (
    <div>
      {/* KPI */}
      <div className="g4" style={{ marginBottom: 20 }}>
        {[
          { label: "待審核",  value: reviews.filter((r) => r.status === "PENDING").length,  color: "var(--warning)" },
          { label: "已核准",  value: reviews.filter((r) => r.status === "APPROVED").length, color: "var(--success)" },
          { label: "已拒絕",  value: reviews.filter((r) => r.status === "REJECTED").length, color: "var(--danger)" },
          { label: "平均評分", value: (reviews.filter((r) => r.status === "APPROVED").reduce((s, r) => s + r.rating, 0) / Math.max(reviews.filter((r) => r.status === "APPROVED").length, 1)).toFixed(1) + " ★", color: "#F59E0B" },
        ].map(({ label, value, color }) => (
          <Card key={label} style={{ borderTop: `3px solid ${color}` }}>
            <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 26, fontWeight: 700, fontFamily: "monospace", color }}>{value}</div>
          </Card>
        ))}
      </div>

      {pending > 0 && (
        <Alert type="warning">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 16, height: 16, flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>有 <strong>{pending}</strong> 則評價等待審核</span>
        </Alert>
      )}

      <TableWrap style={{ marginTop: 16 }}>
        <TableToolbar>
          <SearchInput placeholder="搜尋商品、會員、內容..." value={search} onChange={setSearch} />
          <FilterSelect value={statusFilter} onChange={setStatusFilter}>
            <option value="">全部狀態</option>
            <option value="PENDING">待審核</option>
            <option value="APPROVED">已核准</option>
            <option value="REJECTED">已拒絕</option>
          </FilterSelect>
          <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--text3)" }}>共 {filtered.length} 則</span>
        </TableToolbar>

        {filtered.length === 0 && <EmptyState label="評價" />}

        <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
          {filtered.map((r) => (
            <div key={r.id} style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-l)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
                {/* Left: info */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                    <StarRating rating={r.rating} />
                    <span style={{ fontWeight: 700, fontSize: 13 }}>{r.title}</span>
                    {r.status === "PENDING"  && <Badge variant="warning">待審核</Badge>}
                    {r.status === "APPROVED" && <Badge variant="active">已核准</Badge>}
                    {r.status === "REJECTED" && <Badge variant="inactive">已拒絕</Badge>}
                    {r.isVerified && (
                      <span style={{ fontSize: 10, padding: "2px 7px", borderRadius: 10, background: "var(--success)15", color: "var(--success)", fontWeight: 600 }}>
                        ✓ 已驗證購買
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 13, color: "var(--text2)", lineHeight: 1.6, marginBottom: 8 }}>
                    {r.body}
                  </div>
                  <div style={{ display: "flex", gap: 12, fontSize: 11, color: "var(--text3)" }}>
                    <span>🛍️ {r.productName}</span>
                    <span>👤 {r.userName}</span>
                    <span>🕐 {fmtDateTime(r.createdAt)}</span>
                  </div>

                  {/* Reply area */}
                  {replyingTo === r.id && (
                    <div style={{ marginTop: 10 }}>
                      <Textarea value={replyText} onChange={(e) => setReplyText(e.target.value)}
                        placeholder="輸入回覆內容（將顯示在前台評價下方）..." style={{ minHeight: 70 }} />
                      <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                        <Button variant="primary" size="sm" onClick={() => { setReplyingTo(null); setReplyText(""); }}>發送回覆</Button>
                        <Button variant="outline" size="sm" onClick={() => setReplyingTo(null)}>取消</Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: actions */}
                <div style={{ display: "flex", flexDirection: "column", gap: 5, flexShrink: 0, alignItems: "flex-end" }}>
                  {r.status === "PENDING" && (
                    <>
                      <Button variant="success" size="xs" onClick={() => updateStatus(r.id, "APPROVED")}>
                        ✓ 核准
                      </Button>
                      <Button variant="danger" size="xs" onClick={() => updateStatus(r.id, "REJECTED")}>
                        ✕ 拒絕
                      </Button>
                    </>
                  )}
                  {r.status === "APPROVED" && (
                    <Button variant="outline" size="xs" onClick={() => setReplyingTo(r.id)}>
                      💬 回覆
                    </Button>
                  )}
                  {r.status !== "PENDING" && (
                    <Button variant="outline" size="xs" onClick={() => updateStatus(r.id, "PENDING")}>
                      重置審核
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </TableWrap>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// PAGE ENTRY
// ════════════════════════════════════════════════════════════════

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState<TabKey>("promotions");

  return (
    <AdminLayout
      title="行銷中心"
      subtitle="優惠活動、優惠券、自動化行銷、顧客評價管理"
    >
      <TabNav active={activeTab} onChange={setActiveTab} />

      {activeTab === "promotions" && <PromotionsTab />}
      {activeTab === "coupons"    && <CouponsTab />}
      {activeTab === "automation" && <AutomationTab />}
      {activeTab === "reviews"    && <ReviewsTab />}
    </AdminLayout>
  );
}
