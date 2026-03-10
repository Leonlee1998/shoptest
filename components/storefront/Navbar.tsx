"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { SearchIcon, CartIcon, UserIcon, ChevronRightIcon, MenuIcon, CloseIcon } from "./icons";

// ── Nav link definitions ───────────────────────────────────────────────────

const NAV_LINKS = [
  { label: "首頁",     href: "/" },
  { label: "品牌簡介", href: "/pages/about" },
  { label: "商店",     href: "/products" },
  {
    label: "部落格",
    href: "/blog",
    children: [
      { label: "穿搭指南", href: "/blog?category=穿搭指南" },
      { label: "品牌故事", href: "/blog?category=品牌故事" },
      { label: "護膚保養", href: "/blog?category=護膚保養" },
      { label: "搭配示範", href: "/blog?category=搭配示範" }
    ]
  }
];

// ── Chevron-down icon ──────────────────────────────────────────────────────

function ChevronDown({ size = 12 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

// ── Component ──────────────────────────────────────────────────────────────

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, openCart } = useCart();

  const [scrolled, setScrolled]           = useState(false);
  const [searchVal, setSearchVal]         = useState("");
  const [blogOpen, setBlogOpen]           = useState(false);
  const [mobileOpen, setMobileOpen]       = useState(false);
  const [searchOpen, setSearchOpen]       = useState(false);

  const searchRef   = useRef<HTMLInputElement>(null);
  const blogRef     = useRef<HTMLLIElement>(null);

  // Sticky shadow on scroll
  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  // Close blog dropdown on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (blogRef.current && !blogRef.current.contains(e.target as Node)) {
        setBlogOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileOpen(false);
    setBlogOpen(false);
  }, [pathname]);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchVal.trim()) {
      router.push(`/products?q=${encodeURIComponent(searchVal.trim())}`);
      setSearchVal("");
      searchRef.current?.blur();
      setSearchOpen(false);
    }
  }

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  return (
    <header>
      <nav className={`site-navbar${scrolled ? " scrolled" : ""}`}>

        {/* ── Logo ───────────────────────────────────────────── */}
        <Link href="/" className="nav-logo">
          MAISON<em>.</em>
        </Link>

        {/* ── Desktop nav links ───────────────────────────────── */}
        <ul className="nav-links">
          {NAV_LINKS.map((link) =>
            link.children ? (
              // Blog with dropdown
              <li key={link.href} ref={blogRef} style={{ position: "relative" }}>
                <div className={`nav-dropdown-btn${isActive(link.href) ? " active" : ""}`} style={{ display: "inline-flex", alignItems: "center" }}>
                  <Link
                    href={link.href}
                    style={{ display: "inline-flex", alignItems: "center" }}
                    onClick={() => setBlogOpen(false)}
                  >
                    {link.label}
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBlogOpen((v) => !v)}
                    aria-expanded={blogOpen}
                    aria-haspopup="true"
                    aria-label="展開部落格分類"
                    style={{ marginLeft: 4, display: "inline-flex", alignItems: "center", background: "transparent", border: "none", padding: 0, cursor: "pointer", color: "inherit" }}
                  >
                    <span style={{ display: "inline-flex", alignItems: "center", transition: "transform .2s", transform: blogOpen ? "rotate(180deg)" : "rotate(0)" }}>
                      <ChevronDown size={11} />
                    </span>
                  </button>
                </div>

                {/* Dropdown menu */}
                {blogOpen && (
                  <div className="nav-dropdown">
                    {link.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className="nav-dropdown-item"
                        onClick={() => setBlogOpen(false)}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            ) : (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={isActive(link.href) ? "active" : ""}
                >
                  {link.label}
                </Link>
              </li>
            )
          )}
        </ul>

        {/* ── Search form ─────────────────────────────────────── */}
        <form className="nav-search" onSubmit={handleSearch}>
          <SearchIcon size={15} style={{ flexShrink: 0 }} />
          <input
            ref={searchRef}
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="搜尋商品..."
            aria-label="搜尋"
          />
        </form>

        {/* ── Right actions ───────────────────────────────────── */}
        <div className="nav-actions">
          {/* Account */}
          <Link href="/account" className="nav-text-btn" aria-label="我的帳號">
            <UserIcon size={16} />
            <span>我的帳號</span>
          </Link>

          {/* Cart */}
          <button
            className="nav-cart-btn"
            type="button"
            aria-label={`購物車 (${itemCount})`}
            onClick={openCart}
          >
            <CartIcon size={18} />
            {itemCount > 0 && (
              <span className="nav-cart-badge">{itemCount > 9 ? "9+" : itemCount}</span>
            )}
          </button>

          {/* Mobile hamburger */}
          <button
            className="nav-icon-btn nav-mobile-only"
            type="button"
            aria-label="開啟選單"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </div>
      </nav>

      {/* ── Mobile menu ─────────────────────────────────────────── */}
      {mobileOpen && (
        <>
          <div
            className="mobile-overlay"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="mobile-menu">
            {NAV_LINKS.map((link) => (
              <div key={link.href}>
                <Link
                  href={link.href}
                  className={`mobile-menu-item${isActive(link.href) ? " active" : ""}`}
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                  {link.children && <ChevronRightIcon size={14} />}
                </Link>
                {link.children && (
                  <div style={{ paddingLeft: 16 }}>
                    {link.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className="mobile-menu-item mobile-menu-sub"
                        onClick={() => setMobileOpen(false)}
                      >
                        {child.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <div style={{ borderTop: "1px solid #ECECEC", marginTop: 8, paddingTop: 8 }}>
              <Link href="/account" className="mobile-menu-item" onClick={() => setMobileOpen(false)}>
                我的帳號
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  );
}
