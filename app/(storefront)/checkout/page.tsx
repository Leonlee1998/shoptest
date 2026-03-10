"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart, formatPrice } from "@/contexts/CartContext";
import { CheckIcon, LockIcon } from "@/components/storefront/icons";

const STEPS = ["確認商品", "填寫資料", "付款完成"];

const SHIPPING_OPTIONS = [
  { id: "home", name: "宅配到府（黑貓）", desc: "預估 1-3 個工作日送達", priceCents: 0 },
  { id: "cvs7", name: "超商取貨（7-11）", desc: "選擇門市後 2-4 日到店", priceCents: 6000 },
  { id: "cvsfm", name: "超商取貨（全家）", desc: "選擇門市後 2-4 日到店", priceCents: 6000 },
  { id: "store", name: "門市自取", desc: "台北信義旗艦店", priceCents: 0 }
];

const INVOICE_OPTIONS = [
  { id: "cloud", label: "雲端發票" },
  { id: "company", label: "三聯式發票" },
  { id: "donate", label: "捐贈發票" }
];

export default function CheckoutPage() {
  const { items, subtotalCents, discountCents, clearCart } = useCart();
  const [step, setStep] = useState(1);
  const [shipping, setShipping] = useState("home");
  const [invoice, setInvoice] = useState("cloud");
  const [form, setForm] = useState({
    name: "", phone: "", email: "", address: ""
  });

  const selectedShipping = SHIPPING_OPTIONS.find((o) => o.id === shipping)!;
  const shippingCents = subtotalCents >= 150000 ? 0 : selectedShipping.priceCents;
  const totalCents = Math.max(0, subtotalCents - discountCents) + shippingCents;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStep(3);
    clearCart();
  }

  if (items.length === 0 && step !== 3) {
    return (
      <div className="checkout-wrap">
        <div className="empty-state">
          <div className="empty-state-title">購物車是空的</div>
          <div className="empty-state-sub">請先加入商品再結帳</div>
          <Link href="/products">
            <button className="btn-primary" style={{ marginTop: 20, padding: "10px 32px" }} type="button">
              前往購物
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-wrap">
      {/* Steps */}
      <div className="checkout-steps">
        {STEPS.map((s, i) => {
          const idx = i + 1;
          const isDone = step > idx;
          const isActive = step === idx;
          return (
            <div key={s} style={{ display: "contents" }}>
              <div className={`checkout-step ${isDone ? "step-done" : isActive ? "step-active" : "step-pending"}`}>
                <div className="step-circle">
                  {isDone ? <CheckIcon size={12} strokeWidth={3} /> : idx}
                </div>
                <div className="step-label">{s}</div>
              </div>
              {i < STEPS.length - 1 && <div className="step-divider" />}
            </div>
          );
        })}
      </div>

      {/* Step 3 — Complete */}
      {step === 3 && (
        <div style={{ textAlign: "center", padding: "64px 24px" }}>
          <div style={{ width: 72, height: 72, background: "var(--accent2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 20px", color: "white" }}>
            <CheckIcon size={32} strokeWidth={2.5} />
          </div>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 26, fontWeight: 700, marginBottom: 10 }}>
            訂單已成立！
          </h2>
          <p style={{ fontSize: 15, color: "var(--muted)", marginBottom: 8 }}>
            感謝您的購買，訂單確認信已寄送至您的 Email。
          </p>
          <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--muted)", marginBottom: 32 }}>
            訂單編號：ORD-{Date.now().toString().slice(-8)}
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            <Link href="/account/orders">
              <button className="btn-primary" style={{ padding: "12px 32px" }} type="button">
                查看訂單
              </button>
            </Link>
            <Link href="/products">
              <button className="btn-outline" style={{ padding: "11px 32px", color: "var(--ink)", borderColor: "#DDD" }} type="button">
                繼續購物
              </button>
            </Link>
          </div>
        </div>
      )}

      {/* Step 1 & 2 */}
      {step < 3 && (
        <form onSubmit={handleSubmit}>
          <div className="checkout-grid">
            {/* Left: Form */}
            <div className="checkout-form">
              {step === 1 && (
                <>
                  <div className="form-section-title">確認商品</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    {items.map((item) => (
                      <div key={item.id} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                        <div style={{ width: 60, height: 60, borderRadius: 8, background: "linear-gradient(135deg, #F0EBE3, #DDD5C5)", overflow: "hidden", flexShrink: 0 }}>
                          {item.imageUrl && <img src={item.imageUrl} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 2 }}>{item.name}</div>
                          <div style={{ fontSize: 12, color: "var(--muted)" }}>{item.variantLabel} × {item.quantity}</div>
                        </div>
                        <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 14 }}>
                          {formatPrice(item.priceCents * item.quantity)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: "100%", padding: 14, fontSize: 15, marginTop: 28 }}
                    onClick={() => setStep(2)}
                  >
                    下一步：填寫資料
                  </button>
                </>
              )}

              {step === 2 && (
                <>
                  <div className="form-section-title">收件人資訊</div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">姓名</label>
                      <input className={`form-input${form.name ? " filled" : ""}`} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required placeholder="王小明" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">手機</label>
                      <input className={`form-input${form.phone ? " filled" : ""}`} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} required placeholder="0912-345-678" type="tel" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email</label>
                    <input className={`form-input${form.email ? " filled" : ""}`} value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required type="email" placeholder="your@email.com" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">收件地址</label>
                    <input className={`form-input${form.address ? " filled" : ""}`} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="台北市中正區..." />
                  </div>

                  <div className="form-section-title" style={{ marginTop: 24 }}>配送方式</div>
                  <div className="shipping-options">
                    {SHIPPING_OPTIONS.map((opt) => (
                      <div
                        key={opt.id}
                        className={`shipping-opt ${shipping === opt.id ? "selected" : ""}`}
                        onClick={() => setShipping(opt.id)}
                        role="radio"
                        aria-checked={shipping === opt.id}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setShipping(opt.id)}
                      >
                        <div className="radio-dot">
                          <div className="radio-inner" />
                        </div>
                        <div>
                          <div className="ship-opt-name">{opt.name}</div>
                          <div className="ship-opt-desc">{opt.desc}</div>
                        </div>
                        <div className="ship-opt-price">
                          {opt.priceCents === 0 ? "免費" : formatPrice(opt.priceCents)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="form-section-title" style={{ marginTop: 4 }}>發票開立</div>
                  <div style={{ display: "flex", gap: 10, marginBottom: 22 }}>
                    {INVOICE_OPTIONS.map((inv) => (
                      <div
                        key={inv.id}
                        className={`shipping-opt ${invoice === inv.id ? "selected" : ""}`}
                        style={{ flex: 1, padding: "10px 14px" }}
                        onClick={() => setInvoice(inv.id)}
                        role="radio"
                        aria-checked={invoice === inv.id}
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setInvoice(inv.id)}
                      >
                        <div className="radio-dot"><div className="radio-inner" /></div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{inv.label}</div>
                      </div>
                    ))}
                  </div>

                  <button type="submit" className="btn-primary" style={{ width: "100%", padding: 14, fontSize: 15 }}>
                    前往付款
                  </button>
                </>
              )}
            </div>

            {/* Right: Order summary */}
            <div className="checkout-order-summary">
              <div className="summary-title">訂單明細</div>
              <div className="checkout-item-list">
                {items.map((item) => (
                  <div key={item.id} className="checkout-item">
                    <div className="checkout-item-img">
                      <span className="checkout-item-qty">{item.quantity}</span>
                      {item.imageUrl && <img src={item.imageUrl} alt={item.name} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div className="checkout-item-name">{item.name}</div>
                      <div className="checkout-item-var">{item.variantLabel}</div>
                    </div>
                    <div className="checkout-item-price">
                      {formatPrice(item.priceCents * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
              <div className="summary-divider" />
              <div className="summary-row">
                <span>商品小計</span>
                <span>{formatPrice(subtotalCents)}</span>
              </div>
              {discountCents > 0 && (
                <div className="summary-row discount">
                  <span>優惠折扣</span>
                  <span>−{formatPrice(discountCents)}</span>
                </div>
              )}
              <div className="summary-row">
                <span>運費</span>
                <span style={{ color: shippingCents === 0 ? "var(--accent2)" : "inherit" }}>
                  {shippingCents === 0 ? "免費" : formatPrice(shippingCents)}
                </span>
              </div>
              <div className="summary-row total">
                <span>應付金額</span>
                <span style={{ color: "var(--accent)" }}>{formatPrice(totalCents)}</span>
              </div>
              <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--muted)", justifyContent: "center" }}>
                <LockIcon size={12} /> SSL 加密安全付款
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
