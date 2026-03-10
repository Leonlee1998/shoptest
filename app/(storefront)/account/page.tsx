"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PackageIcon, HeartIcon, MapPinIcon, UserIcon, LockIcon } from "@/components/storefront/icons";
import { storefrontAuthHeaders } from "@/utils/storefrontAuth";
import { listWishlistItems, removeWishlistItem, type WishlistItem } from "@/utils/wishlist";

interface AccountOrder {
  id: string;
  orderNumber: string;
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED";
  totalCents: number;
  createdAt: string;
  _count?: { items: number };
}

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  phone: string | null;
  avatarUrl: string | null;
}

interface UserAddress {
  id: string;
  type: "SHIPPING" | "BILLING";
  firstName: string;
  lastName: string;
  company: string | null;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
}

const MENU_ITEMS = [
  { id: "orders", label: "訂單查詢", icon: <PackageIcon size={16} /> },
  { id: "wishlist", label: "收藏清單", icon: <HeartIcon size={16} /> },
  { id: "addresses", label: "地址管理", icon: <MapPinIcon size={16} /> },
  { id: "profile", label: "個人資料", icon: <UserIcon size={16} /> },
  { id: "security", label: "帳號安全", icon: <LockIcon size={16} /> }
];

function fmtPrice(cents: number) {
  return new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(cents);
}

export default function AccountPage() {
  const [activeTab, setActiveTab] = useState("orders");
  const [orderFilter, setOrderFilter] = useState("all");
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);

  const [profileForm, setProfileForm] = useState({ name: "", phone: "" });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });
  const [addressForm, setAddressForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    city: "",
    postalCode: "",
    addressLine1: "",
    addressLine2: "",
    isDefault: false
  });

  const statusText = useMemo(
    () => ({
      PENDING: "待付款",
      CONFIRMED: "已確認",
      PROCESSING: "備貨中",
      SHIPPED: "配送中",
      DELIVERED: "已完成",
      CANCELLED: "已取消",
      REFUNDED: "已退款"
    }),
    []
  );

  const filteredOrders = orders.filter((o) => {
    if (orderFilter === "all") return true;
    if (orderFilter === "pending") return ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"].includes(o.status);
    if (orderFilter === "done") return o.status === "DELIVERED";
    return true;
  });

  async function fetchAccountData() {
    const headers = storefrontAuthHeaders();
    if (!headers.Authorization) {
      setAuthReady(false);
      setWishlist(listWishlistItems());
      return;
    }
    setLoading(true);
    setNotice(null);
    try {
      const [ordersRes, profileRes, addressRes] = await Promise.all([
        fetch("/api/orders?pageSize=20", { headers }),
        fetch("/api/account/profile", { headers }),
        fetch("/api/account/addresses", { headers })
      ]);
      if (!ordersRes.ok || !profileRes.ok || !addressRes.ok) {
        throw new Error("讀取會員資料失敗，請重新登入");
      }
      const [ordersJson, profileJson, addressJson] = await Promise.all([
        ordersRes.json(),
        profileRes.json(),
        addressRes.json()
      ]);
      const nextProfile = (profileJson.data ?? null) as UserProfile | null;
      setOrders((ordersJson.data ?? []) as AccountOrder[]);
      setProfile(nextProfile);
      setProfileForm({
        name: nextProfile?.name ?? "",
        phone: nextProfile?.phone ?? ""
      });
      setAddresses((addressJson.data ?? []) as UserAddress[]);
      setWishlist(listWishlistItems());
      setAuthReady(true);
    } catch (err) {
      setAuthReady(false);
      setNotice(err instanceof Error ? err.message : "讀取失敗");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchAccountData();
  }, []);

  async function saveProfile() {
    setNotice(null);
    const authHeaders = storefrontAuthHeaders();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (authHeaders.Authorization) {
      headers.Authorization = authHeaders.Authorization;
    }
    const res = await fetch("/api/account/profile", {
      method: "PUT",
      headers,
      body: JSON.stringify(profileForm)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice(data.error ?? "更新個人資料失敗");
      return;
    }
    setProfile(data.data);
    setNotice("個人資料已更新");
  }

  async function updatePassword() {
    setNotice(null);
    const authHeaders = storefrontAuthHeaders();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (authHeaders.Authorization) {
      headers.Authorization = authHeaders.Authorization;
    }
    const res = await fetch("/api/account/security/password", {
      method: "PUT",
      headers,
      body: JSON.stringify(passwordForm)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice(data.error ?? "更新密碼失敗");
      return;
    }
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    setNotice("密碼已更新");
  }

  async function createAddress() {
    setNotice(null);
    const authHeaders = storefrontAuthHeaders();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (authHeaders.Authorization) {
      headers.Authorization = authHeaders.Authorization;
    }
    const res = await fetch("/api/account/addresses", {
      method: "POST",
      headers,
      body: JSON.stringify({
        type: "SHIPPING",
        firstName: addressForm.firstName,
        lastName: addressForm.lastName,
        phone: addressForm.phone || null,
        city: addressForm.city,
        postalCode: addressForm.postalCode,
        addressLine1: addressForm.addressLine1,
        addressLine2: addressForm.addressLine2 || null,
        country: "TW",
        isDefault: addressForm.isDefault
      })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice(data.error ?? "新增地址失敗");
      return;
    }
    setAddresses((prev) => [data.data as UserAddress, ...prev.filter((x) => !(addressForm.isDefault && x.isDefault))]);
    setAddressForm({
      firstName: "",
      lastName: "",
      phone: "",
      city: "",
      postalCode: "",
      addressLine1: "",
      addressLine2: "",
      isDefault: false
    });
    setNotice("地址已新增");
  }

  async function deleteAddress(id: string) {
    const authHeaders = storefrontAuthHeaders();
    const headers: Record<string, string> = {};
    if (authHeaders.Authorization) {
      headers.Authorization = authHeaders.Authorization;
    }
    const res = await fetch(`/api/account/addresses/${id}`, { method: "DELETE", headers });
    if (!res.ok) {
      setNotice("刪除地址失敗");
      return;
    }
    setAddresses((prev) => prev.filter((x) => x.id !== id));
  }

  if (!authReady) {
    return (
      <div className="member-wrap">
        <div className="member-layout" style={{ gridTemplateColumns: "1fr" }}>
          <div className="member-content">
            <div className="member-content-header">會員登入</div>
            <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 20 }}>
              請先登入，才能管理收藏、地址、個人資料與帳號安全。
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <Link href="/login?next=/account">
                <button className="btn-primary" style={{ padding: "10px 32px", marginTop: 8 }} type="button">
                  前往登入
                </button>
              </Link>
              <Link href="/register">
                <button className="btn-outline" style={{ padding: "10px 24px", marginTop: 8 }} type="button">
                  註冊新帳號
                </button>
              </Link>
              <Link href="/products">
                <button className="btn-outline" style={{ padding: "10px 24px", marginTop: 8 }} type="button">
                  先去逛逛
                </button>
              </Link>
            </div>
            {notice && <p style={{ color: "#C8522A", marginTop: 12, fontSize: 13 }}>{notice}</p>}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="member-wrap">
      <div className="member-layout">
        {/* Sidebar */}
        <aside className="member-sidebar">
          <div className="member-profile-box">
            <div className="member-avatar">
              <UserIcon size={24} style={{ color: "white" }} />
            </div>
            <div className="member-name">{profile?.name ?? "會員"}</div>
            <div className="member-level">GOLD 金卡</div>
            <div className="member-points">
              累積點數 <strong>1,280 P</strong>
            </div>
          </div>
          <ul className="member-menu">
            {MENU_ITEMS.map((m) => (
              <li
                key={m.id}
                className={activeTab === m.id ? "active" : ""}
                onClick={() => setActiveTab(m.id)}
              >
                {m.icon}
                {m.label}
              </li>
            ))}
          </ul>
        </aside>

        {/* Content */}
        <div className="member-content">
          {activeTab === "orders" && (
            <>
              <div className="member-content-header">
                我的訂單
                <div className="order-filter-btns">
                  {[
                    { id: "all", label: "全部" },
                    { id: "pending", label: "待出貨" },
                    { id: "done", label: "已完成" }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={`order-filter-btn ${orderFilter === f.id ? "active" : "inactive"}`}
                      onClick={() => setOrderFilter(f.id)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="order-cards">
                {loading && <div style={{ fontSize: 13, color: "var(--muted)" }}>讀取中...</div>}
                {filteredOrders.map((order) => (
                  <div key={order.id} className="order-card">
                    <div className="order-card-header">
                      <div className="order-number">{order.orderNumber}</div>
                      <div className="order-date">{new Date(order.createdAt).toLocaleDateString("zh-TW")}</div>
                      <div className="order-status">
                        {statusText[order.status]}
                      </div>
                    </div>
                    <div className="order-card-body">
                      <div style={{ display: "flex", gap: 8 }}>
                        {Array.from({ length: Math.min(order._count?.items ?? 1, 3) }).map((_, i) => (
                          <div key={i} className="order-thumb" />
                        ))}
                      </div>
                      <div style={{ fontSize: 12, color: "var(--muted)", marginLeft: 8 }}>
                        共 {order._count?.items ?? 0} 件商品
                      </div>
                      <div className="order-total-box">
                        <div className="order-total-label">訂單金額</div>
                        <div className="order-total-price">{fmtPrice(order.totalCents)}</div>
                      </div>
                      <div className="order-action-btns">
                        <Link href={`/orders/${order.id}`}>
                          <button className="order-btn outline" type="button">查看詳情</button>
                        </Link>
                        <Link href={`/orders/${order.id}`}>
                          <button className="order-btn fill" type="button">
                            {order.status === "DELIVERED" ? "撰寫評價" : "追蹤訂單"}
                          </button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredOrders.length === 0 && (
                  <div className="empty-state" style={{ padding: "40px 0" }}>
                    <div className="empty-state-title">尚無訂單記錄</div>
                    <div className="empty-state-sub">去逛逛我們的精選商品吧</div>
                    <Link href="/products">
                      <button className="btn-primary" style={{ marginTop: 16, padding: "10px 28px" }} type="button">
                        前往購物
                      </button>
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === "wishlist" && (
            <div>
              <div className="member-content-header">收藏清單</div>
              {wishlist.length === 0 ? (
                <div className="empty-state" style={{ padding: "40px 0" }}>
                  <div className="empty-state-title">收藏清單是空的</div>
                  <div className="empty-state-sub">快去把喜歡的商品加入收藏吧</div>
                  <Link href="/products">
                    <button className="btn-primary" style={{ marginTop: 16, padding: "10px 28px" }} type="button">探索商品</button>
                  </Link>
                </div>
              ) : (
                <div className="order-cards">
                  {wishlist.map((item) => (
                    <div key={item.productId} className="order-card">
                      <div className="order-card-body" style={{ alignItems: "center" }}>
                        <div className="order-thumb" style={{ width: 64, height: 64, backgroundSize: "cover", backgroundPosition: "center", backgroundImage: item.imageUrl ? `url(${item.imageUrl})` : undefined }} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 700, marginBottom: 4 }}>{item.name}</div>
                          <div style={{ fontSize: 12, color: "var(--muted)" }}>{fmtPrice(item.priceCents)}</div>
                        </div>
                        <Link href={`/products/${item.slug}`}>
                          <button className="order-btn outline" type="button">查看商品</button>
                        </Link>
                        <button className="order-btn fill" type="button" onClick={() => setWishlist(removeWishlistItem(item.productId))}>
                          移除收藏
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "profile" && (
            <div>
              <div className="member-content-header">個人資料</div>
              <div style={{ maxWidth: 480 }}>
                <div className="form-group">
                  <label className="form-label">姓名</label>
                  <input className="form-input filled" value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="form-input filled" value={profile?.email ?? ""} type="email" readOnly />
                </div>
                <div className="form-group">
                  <label className="form-label">手機</label>
                  <input className="form-input" value={profileForm.phone} onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))} type="tel" />
                </div>
                <button className="btn-primary" style={{ padding: "10px 32px", marginTop: 8 }} type="button" onClick={saveProfile}>
                  儲存變更
                </button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div>
              <div className="member-content-header">帳號安全</div>
              <div style={{ maxWidth: 480 }}>
                <div className="form-group">
                  <label className="form-label">目前密碼</label>
                  <input className="form-input" type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">新密碼</label>
                  <input className="form-input" type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">確認新密碼</label>
                  <input className="form-input" type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))} />
                </div>
                <button className="btn-primary" style={{ padding: "10px 32px", marginTop: 8 }} type="button" onClick={updatePassword}>
                  更新密碼
                </button>
              </div>
            </div>
          )}

          {["addresses"].includes(activeTab) && (
            <div>
              <div className="member-content-header">
                {MENU_ITEMS.find((m) => m.id === activeTab)?.label}
              </div>
              <div style={{ maxWidth: 640 }}>
                <div className="form-group">
                  <label className="form-label">姓</label>
                  <input className="form-input" value={addressForm.lastName} onChange={(e) => setAddressForm((f) => ({ ...f, lastName: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">名</label>
                  <input className="form-input" value={addressForm.firstName} onChange={(e) => setAddressForm((f) => ({ ...f, firstName: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">手機</label>
                  <input className="form-input" value={addressForm.phone} onChange={(e) => setAddressForm((f) => ({ ...f, phone: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">城市</label>
                  <input className="form-input" value={addressForm.city} onChange={(e) => setAddressForm((f) => ({ ...f, city: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">郵遞區號</label>
                  <input className="form-input" value={addressForm.postalCode} onChange={(e) => setAddressForm((f) => ({ ...f, postalCode: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">地址</label>
                  <input className="form-input" value={addressForm.addressLine1} onChange={(e) => setAddressForm((f) => ({ ...f, addressLine1: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">地址補充</label>
                  <input className="form-input" value={addressForm.addressLine2} onChange={(e) => setAddressForm((f) => ({ ...f, addressLine2: e.target.value }))} />
                </div>
                <label style={{ fontSize: 13, display: "flex", alignItems: "center", gap: 6 }}>
                  <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm((f) => ({ ...f, isDefault: e.target.checked }))} />
                  設為預設地址
                </label>
                <button className="btn-primary" style={{ padding: "10px 32px", marginTop: 12 }} type="button" onClick={createAddress}>
                  新增地址
                </button>
              </div>
              <div className="order-cards" style={{ marginTop: 18 }}>
                {addresses.length === 0 && (
                  <div className="empty-state" style={{ padding: "24px 0" }}>
                    <div className="empty-state-title">尚無地址記錄</div>
                  </div>
                )}
                {addresses.map((a) => (
                  <div key={a.id} className="order-card">
                    <div className="order-card-body" style={{ alignItems: "center" }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 700 }}>
                          {a.lastName}{a.firstName} {a.isDefault ? "（預設）" : ""}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                          {a.postalCode} {a.city} {a.addressLine1} {a.addressLine2 ?? ""}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 4 }}>
                          {a.phone ?? ""}
                        </div>
                      </div>
                      <button className="order-btn fill" type="button" onClick={() => deleteAddress(a.id)}>
                        刪除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {notice && (
            <div style={{ marginTop: 14, fontSize: 13, color: "var(--accent)" }}>{notice}</div>
          )}
        </div>
      </div>
    </div>
  );
}
