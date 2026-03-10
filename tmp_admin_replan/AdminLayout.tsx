"use client";

/**
 * components/admin/AdminLayout.tsx
 *
 * Root layout for all admin pages.
 * Renders: Sidebar | (Topbar + page content)
 *
 * Usage (in every page):
 *   <AdminLayout title="商品管理" subtitle="管理所有商品">
 *     ...page content
 *   </AdminLayout>
 */

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";
import { clearSession } from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: ReactNode;
  badge?: number;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

interface AdminLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode; // buttons rendered top-right of page header
}

// ─── Icons (inline SVG) ───────────────────────────────────────────────────────

const Icon = ({ d, size = 17 }: { d: string; size?: number }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ width: size, height: size, flexShrink: 0 }}
  >
    <path d={d} />
  </svg>
);

// ─── Nav definition ───────────────────────────────────────────────────────────

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/admin",
        icon: (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 17, height: 17, flexShrink: 0 }}>
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
          </svg>
        ),
      },
    ],
  },
  {
    title: "Management",
    items: [
      {
        key: "products",
        label: "商品管理",
        href: "/admin/products",
        icon: <Icon d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />,
      },
      {
        key: "orders",
        label: "訂單管理",
        href: "/admin/orders",
        icon: <Icon d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" />,
        badge: 0, // fill from API: pendingShipments count
      },
      {
        key: "inventory",
        label: "庫存管理",
        href: "/admin/inventory",
        icon: <Icon d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />,
      },
    ],
  },
  {
    title: "Marketing",
    items: [
      {
        key: "coupons",
        label: "優惠碼",
        href: "/admin/coupons",
        icon: <Icon d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82zM7 7h.01" />,
      },
      {
        key: "promotions",
        label: "促銷活動",
        href: "/admin/promotions",
        icon: <Icon d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />,
      },
    ],
  },
  {
    title: "Content",
    items: [
      {
        key: "blog",
        label: "部落格文章",
        href: "/admin/blog",
        icon: <Icon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M16 17H8" />,
      },
      {
        key: "banners",
        label: "橫幅 Banner",
        href: "/admin/banners",
        icon: <Icon d="M3 3h18a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8.5 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 15l-5-5L5 21" />,
      },
      {
        key: "pages",
        label: "靜態頁面",
        href: "/admin/pages",
        icon: <Icon d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M16 13H8M12 17H8" />,
      },
    ],
  },
];

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar() {
  const pathname = usePathname();

  // Active detection: exact for dashboard, prefix for others
  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  return (
    <aside style={styles.sidebar}>
      {/* Logo */}
      <div style={styles.sbLogo}>
        <div style={styles.sbLogoIcon}>
          <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} style={{ width: 18, height: 18 }}>
            <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <path d="M16 10a4 4 0 0 1-8 0" />
          </svg>
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text)" }}>ShopAdmin</div>
          <div style={{ fontSize: 11, color: "var(--text3)" }}>商店後台</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "10px 0", overflowY: "auto" }}>
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div style={styles.sbGroup}>{group.title}</div>
            {group.items.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  style={{
                    ...styles.sbItem,
                    ...(active ? styles.sbItemActive : {}),
                  }}
                >
                  <span style={{ opacity: active ? 1 : 0.7 }}>{item.icon}</span>
                  {item.label}
                  {item.badge ? (
                    <span style={styles.sbBadge}>{item.badge}</span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <SidebarFooter />
    </aside>
  );
}

function SidebarFooter() {
  const router = useRouter();

  function handleLogout() {
    clearSession();
    // also clear the httpOnly cookie via API route
    fetch("/api/admin/auth/clear-cookie", { method: "POST" }).finally(() => {
      router.replace("/admin/login");
    });
  }

  // Read from localStorage (set during login)
  const userName =
    typeof window !== "undefined"
      ? (() => {
          try {
            return JSON.parse(localStorage.getItem("admin_user") ?? "{}").name ?? "Admin";
          } catch {
            return "Admin";
          }
        })()
      : "Admin";

  return (
    <div style={styles.sbFooter}>
      <div style={styles.sbAvatar}>{userName[0]?.toUpperCase()}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{userName}</div>
        <div style={{ fontSize: 11, color: "var(--text3)" }}>超級管理員</div>
      </div>
      <button onClick={handleLogout} style={styles.logoutBtn} title="登出">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 15, height: 15 }}>
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
      </button>
    </div>
  );
}

// ─── Topbar ───────────────────────────────────────────────────────────────────

function Topbar() {
  return (
    <header style={styles.topbar}>
      <div style={styles.topbarTrial}>
        <b>方案剩餘 29 天</b>&nbsp;·&nbsp;前往續約
      </div>
      <div style={styles.topbarDivider} />
      <button style={styles.topbarBtn}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 14, height: 14 }}>
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
        </svg>
        前往商店
      </button>
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
        {/* Notification bell */}
        <div style={styles.topbarIcon}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 15, height: 15 }}>
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span style={styles.notifDot} />
        </div>
        {/* User chip */}
        <div style={styles.topbarUser}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 13, height: 13 }}>
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          Admin
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{ width: 11, height: 11 }}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </div>
    </header>
  );
}

// ─── AdminLayout ──────────────────────────────────────────────────────────────

export default function AdminLayout({ children, title, subtitle, actions }: AdminLayoutProps) {
  return (
    <div style={styles.layout}>
      <Sidebar />
      <div style={styles.mainArea}>
        <Topbar />
        <main style={styles.content}>
          {/* Page header */}
          <div style={styles.pageHeader}>
            <div>
              <h1 style={styles.pageTitle}>{title}</h1>
              {subtitle && <p style={styles.pageSub}>{subtitle}</p>}
            </div>
            {actions && <div style={{ display: "flex", gap: 8, flexShrink: 0 }}>{actions}</div>}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
// Using plain style objects so there are zero external dependencies.
// Swap to CSS Modules or Tailwind at any time.

const styles: Record<string, React.CSSProperties> = {
  layout: {
    display: "grid",
    gridTemplateColumns: "220px 1fr",
    minHeight: "100vh",
    background: "var(--bg, #F1F3F8)",
  },
  // Sidebar
  sidebar: {
    background: "var(--sidebar, #F8F9FC)",
    borderRight: "1px solid var(--border, #E4E7EF)",
    display: "flex",
    flexDirection: "column",
    position: "sticky",
    top: 0,
    height: "100vh",
    overflowY: "auto",
  },
  sbLogo: {
    padding: "16px 18px",
    borderBottom: "1px solid var(--border, #E4E7EF)",
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  sbLogoIcon: {
    width: 34,
    height: 34,
    background: "var(--primary, #4A6CF7)",
    borderRadius: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  sbGroup: {
    padding: "14px 18px 4px",
    fontSize: 10,
    fontWeight: 700,
    color: "var(--text3, #8A93B2)",
    textTransform: "uppercase",
    letterSpacing: "1.2px",
  },
  sbItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "9px 18px",
    margin: "1px 8px",
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 500,
    color: "var(--text2, #4A5270)",
    textDecoration: "none",
    position: "relative",
    transition: "all .15s",
  },
  sbItemActive: {
    background: "var(--primary-bg, #EEF2FF)",
    color: "var(--primary, #4A6CF7)",
    fontWeight: 700,
  },
  sbBadge: {
    marginLeft: "auto",
    fontSize: 10,
    fontWeight: 700,
    padding: "2px 7px",
    borderRadius: 10,
    background: "var(--danger, #EF4444)",
    color: "#fff",
  },
  sbFooter: {
    padding: "12px 18px",
    borderTop: "1px solid var(--border, #E4E7EF)",
    display: "flex",
    alignItems: "center",
    gap: 10,
  },
  sbAvatar: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    background: "linear-gradient(135deg, #4A6CF7, #8B5CF6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 13,
    fontWeight: 700,
    color: "#fff",
    flexShrink: 0,
  },
  logoutBtn: {
    background: "transparent",
    border: "1px solid var(--border, #E4E7EF)",
    borderRadius: 6,
    padding: 5,
    cursor: "pointer",
    color: "var(--text3, #8A93B2)",
    display: "flex",
    alignItems: "center",
  },
  // Topbar
  mainArea: {
    display: "flex",
    flexDirection: "column",
    minHeight: "100vh",
    overflow: "hidden",
  },
  topbar: {
    height: 52,
    background: "#fff",
    borderBottom: "1px solid var(--border, #E4E7EF)",
    display: "flex",
    alignItems: "center",
    padding: "0 24px",
    gap: 12,
    position: "sticky",
    top: 0,
    zIndex: 100,
    boxShadow: "0 1px 4px rgba(74,108,247,.06)",
  },
  topbarTrial: {
    background: "linear-gradient(90deg, #4A6CF7, #6C8BFA)",
    color: "#fff",
    fontSize: 12,
    fontWeight: 500,
    padding: "5px 14px",
    borderRadius: 20,
    cursor: "pointer",
    whiteSpace: "nowrap",
  },
  topbarDivider: { width: 1, height: 20, background: "var(--border, #E4E7EF)" },
  topbarBtn: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "6px 14px",
    borderRadius: 6,
    fontSize: 12,
    fontWeight: 500,
    color: "var(--text2, #4A5270)",
    background: "#fff",
    border: "1px solid var(--border, #E4E7EF)",
    cursor: "pointer",
    fontFamily: "inherit",
    whiteSpace: "nowrap",
  },
  topbarIcon: {
    width: 32,
    height: 32,
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid var(--border, #E4E7EF)",
    background: "#fff",
    cursor: "pointer",
    position: "relative",
  },
  notifDot: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 7,
    height: 7,
    background: "var(--danger, #EF4444)",
    borderRadius: "50%",
    border: "2px solid #fff",
  },
  topbarUser: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "4px 10px",
    borderRadius: 20,
    border: "1px solid var(--border, #E4E7EF)",
    background: "#fff",
    cursor: "pointer",
    fontSize: 12,
    fontWeight: 600,
    color: "var(--text, #1A2035)",
  },
  // Content
  content: { flex: 1, padding: 24 },
  pageHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: 20,
    flexWrap: "wrap",
    gap: 12,
  },
  pageTitle: { fontSize: 20, fontWeight: 700, color: "var(--text, #1A2035)", margin: 0 },
  pageSub: { fontSize: 13, color: "var(--text3, #8A93B2)", marginTop: 3, marginBottom: 0 },
};
