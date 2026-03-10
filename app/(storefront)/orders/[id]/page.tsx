"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { storefrontAuthHeaders } from "@/utils/storefrontAuth";
import { PackageIcon } from "@/components/storefront/icons";

function fmtPrice(cents: number) {
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0
  }).format(cents);
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: "待付款",
  CONFIRMED: "已確認",
  PROCESSING: "備貨中",
  SHIPPED: "配送中",
  DELIVERED: "已完成",
  CANCELLED: "已取消",
  REFUNDED: "已退款"
};

const STATUS_STEPS = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

interface OrderItem {
  id: string;
  productName: string;
  variantName: string | null;
  sku: string | null;
  quantity: number;
  unitCents: number;
  totalCents: number;
  imageUrl: string | null;
}

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
  createdAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  notes: string | null;
  items: OrderItem[];
  address: {
    firstName: string;
    lastName: string;
    company: string | null;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    postalCode: string;
    phone: string | null;
  } | null;
  coupon: {
    code: string;
    description: string | null;
    discountType: string;
    discountValue: number;
  } | null;
}

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const headers = storefrontAuthHeaders();
    if (!headers.Authorization) {
      router.replace(`/login?next=/orders/${id}`);
      return;
    }
    fetch(`/api/orders/${id}`, { headers })
      .then((r) => {
        if (!r.ok) throw new Error("訂單不存在或無權限查看");
        return r.json();
      })
      .then((d) => setOrder(d.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, router]);

  if (loading) {
    return (
      <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: 14, color: "var(--muted)" }}>讀取訂單中...</div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{ minHeight: "60vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>找不到訂單</div>
        <div style={{ fontSize: 13, color: "var(--muted)" }}>{error}</div>
        <Link href="/account">
          <button className="btn-primary" style={{ padding: "10px 28px" }} type="button">返回帳戶</button>
        </Link>
      </div>
    );
  }

  const currentStepIdx = STATUS_STEPS.indexOf(order.status);

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 24px 80px" }}>
      {/* Back */}
      <Link href="/account" style={{ fontSize: 13, color: "var(--muted)", display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 24 }}>
        ← 返回帳戶
      </Link>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 32, flexWrap: "wrap", gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontFamily: "var(--font-mono)", color: "var(--muted)", marginBottom: 4 }}>訂單編號</div>
          <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: "-0.5px" }}>{order.orderNumber}</div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
            {new Date(order.createdAt).toLocaleString("zh-TW")}
          </div>
        </div>
        <div style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          background: order.status === "DELIVERED" ? "#ECFDF5" : order.status === "CANCELLED" ? "#FEF2F2" : "#FFF7ED",
          color: order.status === "DELIVERED" ? "#065F46" : order.status === "CANCELLED" ? "#991B1B" : "#9A3412",
          border: `1px solid ${order.status === "DELIVERED" ? "#A7F3D0" : order.status === "CANCELLED" ? "#FECACA" : "#FDBA74"}`,
          borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 700
        }}>
          <PackageIcon size={14} />
          {STATUS_LABEL[order.status] ?? order.status}
        </div>
      </div>

      {/* Progress bar */}
      {!["CANCELLED", "REFUNDED", "PENDING"].includes(order.status) && (
        <div style={{ background: "white", borderRadius: 12, padding: "24px 28px", marginBottom: 20, border: "1px solid #ECECEC" }}>
          <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 16 }}>訂單進度</div>
          <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
            {STATUS_STEPS.map((step, i) => (
              <div key={step} style={{ display: "flex", alignItems: "center", flex: i < STATUS_STEPS.length - 1 ? 1 : "none" }}>
                <div style={{ textAlign: "center", minWidth: 70 }}>
                  <div style={{
                    width: 28, height: 28, borderRadius: "50%", margin: "0 auto 6px",
                    background: i <= currentStepIdx ? "var(--accent)" : "#E5E7EB",
                    color: i <= currentStepIdx ? "white" : "#9CA3AF",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 13, fontWeight: 700
                  }}>
                    {i < currentStepIdx ? "✓" : i + 1}
                  </div>
                  <div style={{ fontSize: 11, color: i <= currentStepIdx ? "var(--ink)" : "var(--muted)" }}>
                    {STATUS_LABEL[step]}
                  </div>
                </div>
                {i < STATUS_STEPS.length - 1 && (
                  <div style={{ flex: 1, height: 2, background: i < currentStepIdx ? "var(--accent)" : "#E5E7EB", margin: "0 4px 20px" }} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Items */}
      <div style={{ background: "white", borderRadius: 12, border: "1px solid #ECECEC", marginBottom: 20 }}>
        <div style={{ padding: "18px 24px", borderBottom: "1px solid #F0F0F0", fontWeight: 700, fontSize: 14 }}>
          訂購商品（{order.items.length} 件）
        </div>
        {order.items.map((item) => (
          <div key={item.id} style={{ display: "flex", gap: 14, padding: "16px 24px", borderBottom: "1px solid #F5F5F5", alignItems: "center" }}>
            <div style={{
              width: 60, height: 60, borderRadius: 8, flexShrink: 0,
              background: item.imageUrl ? `url(${item.imageUrl}) center/cover` : "linear-gradient(135deg, #F0EBE3, #D4C4B0)"
            }} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 3 }}>{item.productName}</div>
              {item.variantName && (
                <div style={{ fontSize: 12, color: "var(--muted)" }}>{item.variantName}</div>
              )}
              {item.sku && (
                <div style={{ fontSize: 11, color: "var(--muted)", fontFamily: "var(--font-mono)" }}>SKU: {item.sku}</div>
              )}
            </div>
            <div style={{ textAlign: "right", flexShrink: 0 }}>
              <div style={{ fontSize: 13, color: "var(--muted)", marginBottom: 3 }}>× {item.quantity}</div>
              <div style={{ fontWeight: 700, color: "var(--accent)" }}>{fmtPrice(item.totalCents)}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Summary + Address */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        {/* Price summary */}
        <div style={{ background: "white", borderRadius: 12, border: "1px solid #ECECEC", padding: "20px 24px" }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>金額明細</div>
          {[
            { label: "小計", value: fmtPrice(order.subtotalCents) },
            { label: "折扣", value: order.discountCents > 0 ? `-${fmtPrice(order.discountCents)}` : "—", color: "#059669" },
            { label: "運費", value: order.shippingCents > 0 ? fmtPrice(order.shippingCents) : "免費" },
            { label: "稅金", value: order.taxCents > 0 ? fmtPrice(order.taxCents) : "—" }
          ].map(({ label, value, color }) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8, color: "var(--muted)" }}>
              <span>{label}</span>
              <span style={{ color: color ?? "inherit" }}>{value}</span>
            </div>
          ))}
          {order.coupon && (
            <div style={{ fontSize: 12, color: "#059669", background: "#ECFDF5", borderRadius: 6, padding: "4px 10px", marginBottom: 10 }}>
              優惠碼：{order.coupon.code}
            </div>
          )}
          <div style={{ height: 1, background: "#ECECEC", margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 16 }}>
            <span>總計</span>
            <span style={{ color: "var(--accent)" }}>{fmtPrice(order.totalCents)}</span>
          </div>
        </div>

        {/* Shipping address */}
        <div style={{ background: "white", borderRadius: 12, border: "1px solid #ECECEC", padding: "20px 24px" }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>收件資訊</div>
          {order.address ? (
            <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.8 }}>
              <div style={{ fontWeight: 600, color: "var(--ink)" }}>
                {order.address.lastName}{order.address.firstName}
              </div>
              <div>{order.address.postalCode} {order.address.city}</div>
              <div>{order.address.addressLine1}</div>
              {order.address.addressLine2 && <div>{order.address.addressLine2}</div>}
              {order.address.phone && <div>{order.address.phone}</div>}
            </div>
          ) : (
            <div style={{ fontSize: 13, color: "var(--muted)" }}>無收件地址</div>
          )}
          {order.notes && (
            <>
              <div style={{ height: 1, background: "#ECECEC", margin: "12px 0" }} />
              <div style={{ fontSize: 12, color: "var(--muted)" }}>備註：{order.notes}</div>
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        <Link href="/products">
          <button className="btn-outline" style={{ padding: "10px 24px" }} type="button">繼續購物</button>
        </Link>
        <Link href="/account">
          <button className="btn-primary" style={{ padding: "10px 28px" }} type="button">返回帳戶</button>
        </Link>
      </div>
    </div>
  );
}
