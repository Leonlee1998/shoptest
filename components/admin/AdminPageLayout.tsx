"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useRef, useState } from "react";
import { clearSession } from "@/lib/api";

const I = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" style={{ width: 17, height: 17, flexShrink: 0 }}>
    <path d={d} />
  </svg>
);

const NAV = [
  {
    title: "Overview",
    items: [
      {
        key: "dashboard", label: "Dashboard", href: "/admin",
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 17, height: 17, flexShrink: 0 }}>
          <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      },
    ],
  },
  {
    title: "Management",
    items: [
      { key: "products", label: "商品管理", href: "/admin/products", icon: <I d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />, badge: 0, permission: "MANAGE_PRODUCTS" },
      { key: "categories", label: "商品分類", href: "/admin/categories", icon: <I d="M4 6h16M4 12h16M4 18h16" />, badge: 0, permission: "MANAGE_PRODUCTS" },
      { key: "orders", label: "訂單管理", href: "/admin/orders", icon: <I d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" />, badge: 0, permission: "MANAGE_ORDERS" },
      { key: "inventory", label: "庫存管理", href: "/admin/inventory", icon: <I d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />, badge: 0, permission: "MANAGE_PRODUCTS" },
      { key: "members", label: "會員管理", href: "/admin/members", icon: <I d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" />, badge: 0, permission: "MANAGE_MEMBERS" },
    ],
  },
  {
    title: "Shops",
    items: [
      {
        key: "shops", label: "多賣場管理", href: "/admin/shops",
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 17, height: 17, flexShrink: 0 }}>
          <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <path d="M9 22V12h6v10" />
          <path d="M9 3h6" />
        </svg>, badge: 0
      },
    ],
  },
  {
    title: "Marketing",
    items: [
      {
        key: "marketing", label: "行銷中心", href: "/admin/marketing",
        icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 17, height: 17, flexShrink: 0 }}>
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>, badge: 0, permission: "MANAGE_MARKETING"
      },
    ],
  },
  {
    title: "Content",
    items: [
      { key: "blog", label: "部落格文章", href: "/admin/blog", icon: <I d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8" />, badge: 0, permission: "MANAGE_CONTENT" },
      { key: "banners", label: "橫幅 Banner", href: "/admin/banners", icon: <I d="M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />, badge: 0, permission: "MANAGE_CONTENT" },
      { key: "pages", label: "靜態頁面", href: "/admin/pages", icon: <I d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M12 17H8" />, badge: 0, permission: "MANAGE_CONTENT" },
    ],
  },
  {
    title: "System",
    items: [
      { key: "staff", label: "權限管理", href: "/admin/settings/staff", icon: <I d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />, badge: 0, permission: "MANAGE_STAFF" },
    ],
  },
];

type AdminRole = "ADMIN" | "EDITOR" | "VIEWER";

interface StoredAdminUser {
  name?: string;
  role?: AdminRole;
  permissions?: string[];
}

const ROLE_LABEL: Record<AdminRole, string> = {
  ADMIN: "超級管理員",
  EDITOR: "內容編輯",
  VIEWER: "檢視人員",
};

const ROLE_PERMISSION: Record<AdminRole, string> = {
  ADMIN: "完整權限：商品、訂單、行銷、內容與設定",
  EDITOR: "內容權限：可管理文章、橫幅與靜態頁面",
  VIEWER: "檢視權限：僅可檢視資料，不可異動",
};

function Sidebar({ pendingOrders }: { pendingOrders?: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState("Admin");
  const [userRole, setUserRole] = useState<AdminRole>("ADMIN");
  const [userPermissions, setUserPermissions] = useState<string[]>([]);

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("admin_user") ?? "{}") as StoredAdminUser;
      setUserName(user.name ?? "Admin");
      setUserPermissions(user.permissions || []);
      if (user.role === "ADMIN" || user.role === "EDITOR" || user.role === "VIEWER") {
        setUserRole(user.role);
      }
    }
    catch { /* ignore */ }
  }, []);

  const hasPermission = (permission?: string) => {
    if (!permission) return true;
    if (userRole === "ADMIN" && (!userPermissions || userPermissions.length === 0)) return true; // Legacy fallback
    return userPermissions.includes(permission);
  };

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const handleLogout = () => {
    clearSession();
    fetch("/api/admin/auth/set-cookie", { method: "DELETE" }).finally(() =>
      router.replace("/admin/login")
    );
  };

  return (
    <aside className="sidebar">
      <div className="sb-logo">
        <div className="sb-logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} style={{ width: 18, height: 18 }}>
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <div>
          <div className="sb-logo-text">ShopAdmin</div>
          <div className="sb-logo-sub">商店後台管理</div>
        </div>
      </div>

      <div className="sb-body">
        {NAV.map((group) => (
          <div key={group.title}>
            <div className="sb-group">{group.title}</div>
            {group.items.map((item: any) => {
              if (!hasPermission(item.permission)) return null;
              const active = isActive(item.href);
              const badge = item.key === "orders" && pendingOrders ? pendingOrders : undefined;
              return (
                <Link key={item.key} href={item.href} className={`sb-item${active ? " active" : ""}`}>
                  {item.icon}
                  {item.label}
                  {badge ? <span className="sb-badge">{badge}</span> : null}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <div className="sb-footer">
        <div className="sb-avatar">{userName[0]?.toUpperCase()}</div>
        <div style={{ flex: 1 }}>
          <div className="sb-uname">{userName}</div>
          <div className="sb-urole">{ROLE_LABEL[userRole]}</div>
        </div>
        <button onClick={handleLogout} className="btn btn-outline btn-sm" style={{ padding: "5px 8px", minWidth: 0 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>
      </div>
    </aside>
  );
}

function Topbar() {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userName, setUserName] = useState("Admin");
  const [userRole, setUserRole] = useState<AdminRole>("ADMIN");

  useEffect(() => {
    try {
      const user = JSON.parse(localStorage.getItem("admin_user") ?? "{}") as StoredAdminUser;
      setUserName(user.name ?? "Admin");
      if (user.role === "ADMIN" || user.role === "EDITOR" || user.role === "VIEWER") {
        setUserRole(user.role);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    const onDocClick = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const handleLogout = () => {
    clearSession();
    fetch("/api/admin/auth/set-cookie", { method: "DELETE" }).finally(() =>
      router.replace("/admin/login")
    );
  };

  return (
    <header className="topbar">
      <div className="topbar-trial">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
        方案剩餘 <b>29 天</b> · 前往續約
      </div>
      <div className="topbar-divider" />
      <Link href="/" className="topbar-btn">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
        前往商店
      </Link>
      <div className="topbar-right">
        <div className="topbar-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 15, height: 15 }}>
            <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <div className="topbar-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 15, height: 15 }}>
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span className="notif-dot" />
        </div>
        <div className="topbar-user-wrap" ref={menuRef}>
          <button className="topbar-user" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
            </svg>
            {userName}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 11, height: 11 }}>
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>
          {menuOpen && (
            <div className="topbar-menu">
              <div className="topbar-menu-head">
                <div className="name">{userName}</div>
                <div className="role">{ROLE_LABEL[userRole]}</div>
              </div>
              <div className="topbar-menu-perm">{ROLE_PERMISSION[userRole]}</div>
              <button className="topbar-menu-btn danger" onClick={handleLogout}>
                登出
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  breadcrumb?: { label: string; href?: string }[];
  actions?: ReactNode;
  pendingOrders?: number;
}

export default function AdminLayout({ children, title, subtitle, breadcrumb, actions, pendingOrders }: AdminLayoutProps) {
  return (
    <div className="admin-layout">
      <Sidebar pendingOrders={pendingOrders} />
      <div className="main-area">
        <Topbar />
        <main className="content">
          <div className="page-header">
            <div>
              {breadcrumb && (
                <div className="breadcrumb">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 12, height: 12 }}>
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  {breadcrumb.map((bc, i) => (
                    <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {i > 0 && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 12, height: 12 }}><polyline points="9 18 15 12 9 6" /></svg>}
                      {bc.href
                        ? <Link href={bc.href} style={{ color: "var(--text3)", textDecoration: "none" }}>{bc.label}</Link>
                        : <span className="cur">{bc.label}</span>}
                    </span>
                  ))}
                </div>
              )}
              <h1 className="page-title">{title}</h1>
              {subtitle && <p className="page-sub">{subtitle}</p>}
            </div>
            {actions && <div style={{ display: "flex", gap: 8, flexShrink: 0, flexWrap: "wrap" }}>{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
