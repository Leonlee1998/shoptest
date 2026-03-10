"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useCart, formatPrice } from "@/contexts/CartContext";
import { CloseIcon, LockIcon, TruckIcon } from "./icons";

export default function CartDrawer() {
  const {
    isOpen, closeCart,
    items, removeItem, updateQty,
    subtotalCents, totalCents, discountCents, couponCode,
    freeShippingThresholdCents, remainingForFreeShippingCents,
    itemCount
  } = useCart();

  const firstFocusRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isOpen) {
      firstFocusRef.current?.focus();
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") closeCart(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [closeCart]);

  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalCents / freeShippingThresholdCents) * 100)
  );
  const hasFreeShipping = remainingForFreeShippingCents === 0;

  return (
    <>
      {/* Overlay */}
      <div
        className={`cart-overlay${isOpen ? " open" : ""}`}
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside className={`cart-drawer${isOpen ? " open" : ""}`} role="dialog" aria-modal aria-label="購物車">
        {/* Header */}
        <div className="cart-drawer-header">
          <div>
            <span className="cart-drawer-title">購物車</span>
            <span className="cart-drawer-count">（{itemCount} 件）</span>
          </div>
          <button
            ref={firstFocusRef}
            className="cart-close-btn"
            onClick={closeCart}
            aria-label="關閉購物車"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Items */}
        <div className="cart-items">
          {items.length === 0 ? (
            <div className="empty-state" style={{ paddingTop: 48 }}>
              <div style={{ marginBottom: 12, opacity: 0.3 }}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
              </div>
              <div className="empty-state-title">購物車是空的</div>
              <div className="empty-state-sub" style={{ marginBottom: 20 }}>去挑選你喜歡的商品吧</div>
              <button
                className="btn-primary"
                onClick={closeCart}
                style={{ padding: "10px 28px" }}
              >
                繼續購物
              </button>
            </div>
          ) : (
            <>
              {items.map((item) => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-img">
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt={item.name} />
                    ) : (
                      <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg, #F0EBE3, #DDD5C5)" }} />
                    )}
                  </div>
                  <div className="cart-item-info">
                    <div className="cart-item-name">{item.name}</div>
                    <div className="cart-item-variant">{item.variantLabel}</div>
                    <div className="cart-item-row">
                      <div className="qty-ctrl">
                        <button
                          className="qty-btn"
                          onClick={() => updateQty(item.id, item.quantity - 1)}
                          aria-label="減少數量"
                        >
                          −
                        </button>
                        <input
                          className="qty-num"
                          value={item.quantity}
                          readOnly
                          aria-label="數量"
                        />
                        <button
                          className="qty-btn"
                          onClick={() => updateQty(item.id, item.quantity + 1)}
                          aria-label="增加數量"
                        >
                          +
                        </button>
                      </div>
                      <span className="cart-item-price">
                        {formatPrice(item.priceCents * item.quantity)}
                      </span>
                      <button
                        className="cart-remove-btn"
                        onClick={() => removeItem(item.id)}
                        aria-label={`移除 ${item.name}`}
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {/* Free shipping progress */}
              <div className="free-ship-bar">
                {hasFreeShipping ? (
                  <div className="free-ship-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <TruckIcon size={13} />
                    恭喜！您已達免運資格
                  </div>
                ) : (
                  <div className="free-ship-text" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <TruckIcon size={13} />
                    再加購 {formatPrice(remainingForFreeShippingCents)} 即可享免運費！
                  </div>
                )}
                <div className="free-ship-track">
                  <div className="free-ship-fill" style={{ width: `${freeShippingProgress}%` }} />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Coupon */}
        {items.length > 0 && (
          <div className="cart-coupon-row">
            <input
              className="coupon-input"
              placeholder="輸入優惠碼（如 WELCOME10）"
              aria-label="優惠碼"
            />
            <button className="coupon-apply-btn" type="button">套用</button>
          </div>
        )}

        {/* Summary */}
        {items.length > 0 && (
          <div className="cart-summary">
            <div className="cart-row">
              <span>商品小計</span>
              <span>{formatPrice(subtotalCents)}</span>
            </div>
            {discountCents > 0 && (
              <div className="cart-row discount">
                <span>優惠碼 {couponCode}</span>
                <span>−{formatPrice(discountCents)}</span>
              </div>
            )}
            <div className="cart-row">
              <span>運費</span>
              <span style={{ color: hasFreeShipping ? "#2D6A4F" : "inherit" }}>
                {hasFreeShipping ? "免運" : formatPrice(6000)}
              </span>
            </div>
            <div className="cart-row total">
              <span>總計</span>
              <span style={{ color: "#C8522A" }}>
                {formatPrice(hasFreeShipping ? totalCents : totalCents + 6000)}
              </span>
            </div>
            <Link href="/checkout" onClick={closeCart}>
              <button className="cart-checkout-btn" type="button">
                前往結帳
              </button>
            </Link>
            <div className="cart-secure">
              <LockIcon size={11} />
              SSL 加密安全付款
            </div>
          </div>
        )}
      </aside>
    </>
  );
}
