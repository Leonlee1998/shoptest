import Link from "next/link";
import { ArrowRightIcon, StarIcon } from "@/components/storefront/icons";
import AddToCartButton from "@/components/storefront/AddToCartButton";
import { MOCK_BLOG_POSTS } from "@/data/mockStorefrontContent";
import HeroBannerSlider from "@/components/storefront/HeroBannerSlider";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Product {
  id: string;
  name: string;
  slug: string;
  basePriceCents: number;
  imageUrls: string[];
  isFeatured: boolean;
  category?: { name: string } | null;
  variants?: Array<{ id: string; stock: number; priceCents: number }>;
}

// ── Data fetching ─────────────────────────────────────────────────────────────

async function getHeroBanners() {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${base}/api/cms/banners?position=HOMEPAGE_HERO`, {
      next: { revalidate: 60 }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.banners ?? [];
  } catch {
    return [];
  }
}

async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${base}/api/products?featured=true&pageSize=8`, {
      next: { revalidate: 300 }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.data ?? [];
  } catch {
    return [];
  }
}

// ── Star Rating ───────────────────────────────────────────────────────────────

function Stars({ rating = 5, count }: { rating?: number; count?: number }) {
  return (
    <div className="product-rating">
      <div className="stars">
        {Array.from({ length: 5 }, (_, i) => (
          <StarIcon key={i} size={12} filled={i < Math.round(rating)} />
        ))}
      </div>
      {count !== undefined && <span className="rating-count">({count})</span>}
    </div>
  );
}

// ── Product Card ──────────────────────────────────────────────────────────────

const CARD_COLORS = ["", "c2", "c3", "c4"];

function ProductCard({ product, index }: { product: Product; index: number }) {
  const colorClass = CARD_COLORS[index % 4];
  const firstVariant = product.variants?.[0];
  const priceCents = firstVariant?.priceCents ?? product.basePriceCents;
  const isOnSale = priceCents < product.basePriceCents;

  return (
    <div className="product-card">
      <Link href={`/products/${product.slug}`}>
        <div className={`product-img-wrap ${colorClass}`}>
          {product.imageUrls?.[0] ? (
            <img src={product.imageUrls[0]} alt={product.name} />
          ) : (
            <div className="product-img-placeholder">P</div>
          )}
          {isOnSale && (
            <span className="badge-sale">
              -{Math.round(((product.basePriceCents - priceCents) / product.basePriceCents) * 100)}%
            </span>
          )}
          {!isOnSale && index < 2 && <span className="badge-new">NEW</span>}
        </div>
      </Link>
      <div className="product-info">
        {product.category && (
          <div className="product-brand">{product.category.name}</div>
        )}
        <Link href={`/products/${product.slug}`}>
          <div className="product-name">{product.name}</div>
        </Link>
        <Stars rating={5} count={Math.floor(Math.random() * 200 + 30)} />
        <div className="product-price">
          <span className="price-main">
            {new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(priceCents)}
          </span>
          {isOnSale && (
            <span className="price-orig">
              {new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(product.basePriceCents)}
            </span>
          )}
        </div>
        <AddToCartButton
          productId={product.id}
          productName={product.name}
          variantId={firstVariant?.id ?? product.id}
          variantLabel="預設"
          priceCents={priceCents}
          imageUrl={product.imageUrls?.[0] ?? null}
        />
      </div>
    </div>
  );
}

// ── Category Bar ──────────────────────────────────────────────────────────────

const CATEGORIES = [
  { label: "全部商品", href: "/products" },
  { label: "新品上架", href: "/products?category=new", badge: "NEW" },
  { label: "熱銷排行", href: "/products?sort=popular" },
  { label: "女裝",     href: "/products?category=women" },
  { label: "男裝",     href: "/products?category=men" },
  { label: "外套",     href: "/products?category=outerwear" },
  { label: "配件",     href: "/products?category=accessories" },
  { label: "鞋履",     href: "/products?category=shoes" },
  { label: "美妝保養", href: "/products?category=beauty" },
  { label: "生活家居", href: "/products?category=lifestyle" },
  { label: "SALE",    href: "/products?category=sale" }
];

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  const [products, heroBanners] = await Promise.all([
    getFeaturedProducts(),
    getHeroBanners()
  ]);
  const featuredPost = MOCK_BLOG_POSTS[0] ?? {
    slug: "spring-essentials-2025",
    title: "春季風格提案",
    excerpt: "用更少單品完成更好看的日常搭配。",
    category: "穿搭指南",
    authorName: "Maison 編輯部",
    publishedAt: "2025-03-08",
    readTimeMinutes: 5
  };
  const otherPosts = MOCK_BLOG_POSTS.slice(1);
  const previewPosts = otherPosts.slice(0, 2);

  return (
    <>
      {/* Hero Banner — 由後台 CMS 控制 */}
      <HeroBannerSlider banners={heroBanners} />

      {/* Category Bar */}
      <nav className="cat-bar" aria-label="商品分類">
        {CATEGORIES.map((c) => (
          <Link key={c.href} href={c.href}>
            <div className="cat-item">
              {c.label}
              {c.badge && (
                <span style={{ background: "var(--accent2)", color: "white", fontSize: 9, padding: "1px 5px", borderRadius: 3, marginLeft: 5 }}>
                  {c.badge}
                </span>
              )}
            </div>
          </Link>
        ))}
      </nav>

      {/* Product Grid */}
      <section className="product-section">
        <div className="product-section-header">
          <div className="section-accent-bar" />
          <h2 className="section-title">精選熱銷商品</h2>
          <Link href="/products" className="section-more">
            查看全部 <ArrowRightIcon size={13} />
          </Link>
        </div>
        {products.length > 0 ? (
          <div className="product-grid">
            {products.slice(0, 4).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </div>
        ) : (
          <div className="product-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="product-card">
                <div className={`product-img-wrap ${CARD_COLORS[i]}`} />
                <div className="product-info">
                  <div className="skeleton" style={{ height: 10, width: "40%", marginBottom: 6 }} />
                  <div className="skeleton" style={{ height: 14, width: "80%", marginBottom: 8 }} />
                  <div className="skeleton" style={{ height: 10, width: "60%", marginBottom: 10 }} />
                  <div className="skeleton" style={{ height: 34 }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Second product row */}
      {products.length > 4 && (
        <section className="product-section" style={{ paddingTop: 0 }}>
          <div className="product-section-header">
            <div className="section-accent-bar" />
            <h2 className="section-title">本週新品上架</h2>
            <Link href="/products?sort=newest" className="section-more">
              查看全部 <ArrowRightIcon size={13} />
            </Link>
          </div>
          <div className="product-grid">
            {products.slice(4, 8).map((p, i) => (
              <ProductCard key={p.id} product={p} index={i + 4} />
            ))}
          </div>
        </section>
      )}

      {/* Promotional Banners */}
      <section className="promo-grid">
        <Link href="/products?category=summer">
          <div className="promo-card promo-main">
            <div className="promo-text">
              <div className="promo-tag">EXCLUSIVE COLLECTION</div>
              <div className="promo-title">夏日度假<br />穿搭提案</div>
              <div className="promo-cta">
                探索系列 <ArrowRightIcon size={12} />
              </div>
            </div>
          </div>
        </Link>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Link href="/account" style={{ flex: 1 }}>
            <div className="promo-card promo-secondary" style={{ flex: 1 }}>
              <div className="promo-text">
                <div className="promo-tag">LIMITED OFFER</div>
                <div className="promo-title sm">新會員禮</div>
                <div className="promo-cta sm">立即加入 <ArrowRightIcon size={11} /></div>
              </div>
            </div>
          </Link>
          <Link href="/account" style={{ flex: 1 }}>
            <div className="promo-card promo-gold" style={{ flex: 1 }}>
              <div className="promo-text">
                <div className="promo-tag">VIP ONLY</div>
                <div className="promo-title sm">金卡專屬<br />85 折</div>
                <div className="promo-cta sm">查看優惠 <ArrowRightIcon size={11} /></div>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Blog Preview */}
      <section className="product-section" style={{ background: "var(--cream)" }}>
        <div className="product-section-header">
          <div className="section-accent-bar" />
          <h2 className="section-title">品牌故事與風格指南</h2>
          <Link href="/blog" className="section-more">
            閱讀更多 <ArrowRightIcon size={13} />
          </Link>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 22 }}>
          <Link href={`/blog/${featuredPost.slug}`}>
            <div className="blog-main-card">
              <div className="blog-main-img" style={{ height: 200, background: "linear-gradient(135deg, #1A1A1A, #3D5A3E)", display: "flex", alignItems: "flex-end", padding: 20 }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "white" }}>STYLE GUIDE 2025</span>
              </div>
              <div className="blog-main-meta" style={{ padding: 18 }}>
                <div className="blog-category-tag">{featuredPost.category}</div>
                <div className="blog-card-title">{featuredPost.title}</div>
                <div className="blog-card-excerpt">{featuredPost.excerpt}</div>
                <div className="blog-meta-row">
                  <span>{featuredPost.authorName}</span>
                  <span>{featuredPost.publishedAt}</span>
                  <span>{featuredPost.readTimeMinutes} 分鐘閱讀</span>
                </div>
              </div>
            </div>
          </Link>
          <div className="blog-side-cards">
            {[
              ...previewPosts.map((post) => ({
                cat: post.category,
                title: post.title,
                author: post.authorName,
                time: `${post.readTimeMinutes} 分鐘`,
                href: `/blog/${post.slug}`
              })),
              {
                cat: "品牌簡介",
                title: "認識 MAISON：關於我們的理念、選品標準與品牌日常",
                author: "品牌團隊",
                time: "導覽頁",
                href: "/pages/about"
              }
            ].map((b) => (
              <Link key={b.title} href={b.href}>
                <div className="blog-side-card">
                  <div className="blog-side-img" />
                  <div>
                    <div className="blog-category-tag">{b.cat}</div>
                    <div className="blog-side-title">{b.title}</div>
                    <div className="blog-side-meta">{b.author} · {b.time}</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
