import Link from "next/link";
import AddToCartButton from "@/components/storefront/AddToCartButton";
import { StarIcon } from "@/components/storefront/icons";

interface Product {
  id: string;
  name: string;
  slug: string;
  basePriceCents: number;
  imageUrls: string[];
  category?: { name: string } | null;
  variants?: Array<{ id: string; priceCents: number; stock: number }>;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

// Maps URL-facing sort names to the API's accepted values
const SORT_MAP: Record<string, string> = {
  newest:      "newest",
  oldest:      "oldest",
  "price-asc": "price-asc",
  "price-desc":"price-desc",
  "name-asc":  "name-asc",
  "name-desc": "name-desc",
  popular:     "newest"   // fallback
};

async function getProducts(params: {
  page?: number;
  search?: string;
  sort?: string;
}): Promise<{ products: Product[]; total: number }> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const apiSort = SORT_MAP[params.sort ?? "newest"] ?? "newest";
    const qs = new URLSearchParams({
      pageSize: "12",
      page: String(params.page ?? 1),
      sort: apiSort,
      ...(params.search ? { search: params.search } : {})
    });
    const res = await fetch(`${base}/api/products?${qs}`, { next: { revalidate: 120 } });
    if (!res.ok) return { products: [], total: 0 };
    const data = await res.json();
    return {
      products: data.data ?? [],
      total: data.pagination?.total ?? 0
    };
  } catch {
    return { products: [], total: 0 };
  }
}

async function getCategories(): Promise<Category[]> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${base}/api/categories?flat=true`, { next: { revalidate: 600 } });
    if (!res.ok) return [];
    const json = await res.json();
    return json.data ?? [];
  } catch {
    return [];
  }
}

const CARD_COLORS = ["", "c2", "c3", "c4"];

function Stars({ count = 88 }: { count?: number }) {
  return (
    <div className="product-rating">
      <div className="stars">
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon key={i} size={11} filled={i < 4} />
        ))}
      </div>
      <span className="rating-count">({count})</span>
    </div>
  );
}

function fmtPrice(cents: number) {
  return new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(cents);
}

export default async function ProductsPage({
  searchParams
}: {
  searchParams: { q?: string; search?: string; sort?: string; page?: string; category?: string };
}) {
  const page = parseInt(searchParams.page ?? "1") || 1;
  const searchQuery = searchParams.q ?? searchParams.search;
  const [{ products, total }, categories] = await Promise.all([
    getProducts({ page, search: searchQuery, sort: searchParams.sort }),
    getCategories()
  ]);

  return (
    <div className="listing-wrap">
      {/* Header */}
      <div className="listing-header">
        <h1 className="listing-title">
          {searchQuery ? `搜尋「${searchQuery}」` : "全部商品"}
        </h1>
        <span className="listing-count">
          共 {total} 件商品
        </span>
      </div>

      <div className="listing-layout">
        {/* Sidebar filters */}
        <aside className="listing-sidebar">
          <div className="filter-section">
            <div className="filter-title">商品分類</div>
            {[{ id: "all", name: "全部商品", slug: "" }, ...categories].map((c) => (
              <div key={c.id} className="filter-option">
                <div className="filter-checkbox" />
                <span className="filter-option-label">{c.name}</span>
              </div>
            ))}
          </div>

          <div className="filter-section">
            <div className="filter-title">價格範圍</div>
            {[
              "NT$0 - NT$1,000",
              "NT$1,000 - NT$3,000",
              "NT$3,000 - NT$5,000",
              "NT$5,000 以上"
            ].map((r) => (
              <div key={r} className="filter-option">
                <div className="filter-checkbox" />
                <span className="filter-option-label">{r}</span>
              </div>
            ))}
          </div>

          <div className="filter-section">
            <div className="filter-title">商品狀態</div>
            {["新品上架", "熱銷中", "特價優惠", "即將完售"].map((s) => (
              <div key={s} className="filter-option">
                <div className="filter-checkbox" />
                <span className="filter-option-label">{s}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Product main area */}
        <div className="listing-main">
          <div className="listing-sort">
            <span>排序：</span>
            <select
              className="sort-select"
              defaultValue={searchParams.sort ?? "newest"}
              onChange={undefined}
            >
              <option value="newest">最新上架</option>
              <option value="price-asc">價格低至高</option>
              <option value="price-desc">價格高至低</option>
              <option value="name-asc">名稱 A-Z</option>
            </select>
          </div>

          {products.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-title">找不到符合的商品</div>
              <div className="empty-state-sub">請嘗試不同的搜尋關鍵字或篩選條件</div>
              <Link href="/products">
                <button className="btn-primary" style={{ marginTop: 20, padding: "10px 28px" }} type="button">
                  查看全部商品
                </button>
              </Link>
            </div>
          ) : (
            <div className="listing-product-grid">
              {products.map((p, i) => {
                const firstVariant = p.variants?.[0];
                const priceCents = firstVariant?.priceCents ?? p.basePriceCents;
                const isOnSale = priceCents < p.basePriceCents;
                const colorClass = CARD_COLORS[i % 4];
                return (
                  <div key={p.id} className="product-card">
                    <Link href={`/products/${p.slug}`}>
                      <div className={`product-img-wrap ${colorClass}`}>
                        {p.imageUrls?.[0] ? (
                          <img src={p.imageUrls[0]} alt={p.name} />
                        ) : (
                          <div className="product-img-placeholder">P</div>
                        )}
                        {isOnSale && (
                          <span className="badge-sale">
                            -{Math.round(((p.basePriceCents - priceCents) / p.basePriceCents) * 100)}%
                          </span>
                        )}
                        {!isOnSale && i < 3 && <span className="badge-new">NEW</span>}
                      </div>
                    </Link>
                    <div className="product-info">
                      {p.category && <div className="product-brand">{p.category.name}</div>}
                      <Link href={`/products/${p.slug}`}>
                        <div className="product-name">{p.name}</div>
                      </Link>
                      <Stars />
                      <div className="product-price">
                        <span className="price-main">{fmtPrice(priceCents)}</span>
                        {isOnSale && (
                          <span className="price-orig">{fmtPrice(p.basePriceCents)}</span>
                        )}
                      </div>
                      <AddToCartButton
                        productId={p.id}
                        productName={p.name}
                        variantId={firstVariant?.id ?? p.id}
                        variantLabel="預設"
                        priceCents={priceCents}
                        imageUrl={p.imageUrls?.[0] ?? null}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {total > 12 && (() => {
            const totalPages = Math.ceil(total / 12);
            const buildHref = (p: number) => {
              const params = new URLSearchParams();
              params.set("page", String(p));
              if (searchQuery) params.set("q", searchQuery);
              if (searchParams.sort) params.set("sort", searchParams.sort);
              if (searchParams.category) params.set("category", searchParams.category);
              return `/products?${params}`;
            };
            return (
              <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 36, paddingBottom: 16 }}>
                {page > 1 && (
                  <Link href={buildHref(page - 1)}>
                    <button className="hero-arrow" type="button">‹</button>
                  </Link>
                )}
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map((p) => (
                  <Link key={p} href={buildHref(p)}>
                    <button
                      type="button"
                      style={{
                        width: 36, height: 36, border: "1px solid",
                        borderColor: p === page ? "var(--accent)" : "#DDD",
                        borderRadius: "var(--r)", background: p === page ? "var(--accent)" : "white",
                        color: p === page ? "white" : "var(--ink)", cursor: "pointer", fontSize: 13
                      }}
                    >
                      {p}
                    </button>
                  </Link>
                ))}
                {totalPages > page && (
                  <Link href={buildHref(page + 1)}>
                    <button className="hero-arrow" type="button">›</button>
                  </Link>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
