import { notFound } from "next/navigation";
import Link from "next/link";
import AddToCartButton from "@/components/storefront/AddToCartButton";
import ProductGallery from "@/components/storefront/ProductGallery";
import WishlistButton from "@/components/storefront/WishlistButton";
import { StarIcon, TruckIcon, RefreshIcon, LockIcon } from "@/components/storefront/icons";

interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  options: Record<string, string>;
  priceCents: number;
  stock: number;
  imageUrl: string | null;
  isActive: boolean;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  shortDesc: string | null;
  basePriceCents: number;
  currency: string;
  imageUrls: string[];
  sku: string | null;
  isFeatured: boolean;
  category?: { id: string; name: string; slug: string } | null;
  variants: ProductVariant[];
  reviewSummary?: { avgRating: number | null; count: number };
}

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${base}/api/products/${slug}`, { next: { revalidate: 300 } });
    if (res.status === 404) return null;
    if (!res.ok) return null;
    const json = await res.json();
    return json.data ?? null;
  } catch {
    return null;
  }
}

function fmtPrice(cents: number) {
  return new Intl.NumberFormat("zh-TW", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(cents);
}

export default async function ProductDetailPage({
  params
}: {
  params: { slug: string };
}) {
  const product = await getProduct(params.slug);
  if (!product) notFound();

  const firstVariant = product.variants?.[0];
  const priceCents = firstVariant?.priceCents ?? product.basePriceCents;
  const isOnSale = priceCents < product.basePriceCents;
  const images = product.imageUrls?.length > 0 ? product.imageUrls : [];
  const totalStock = product.variants?.reduce((s, v) => s + v.stock, 0) ?? 0;

  return (
    <div>
      {/* Breadcrumb */}
      <div className="pdp-breadcrumb">
        <Link href="/">首頁</Link>
        <span className="sep">›</span>
        {product.category && (
          <>
            <Link href={`/products?category=${product.category.slug}`}>{product.category.name}</Link>
            <span className="sep">›</span>
          </>
        )}
        <span style={{ color: "var(--ink)" }}>{product.name}</span>
      </div>

      <div className="pdp-layout">
        {/* Gallery */}
        <div className="pdp-gallery">
          <ProductGallery images={images} productName={product.name} />
        </div>

        {/* Info panel */}
        <div className="pdp-info">
          {product.category && (
            <div className="pdp-brand">{product.category.name}</div>
          )}
          <h1 className="pdp-title">{product.name}</h1>

          {/* Rating */}
          {(product.reviewSummary?.count ?? 0) > 0 && (
            <div className="pdp-rating">
              <div className="stars">
                {Array.from({ length: 5 }, (_, i) => (
                  <StarIcon key={i} size={15} filled={i < Math.round(product.reviewSummary?.avgRating ?? 0)} />
                ))}
              </div>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{product.reviewSummary?.avgRating}</span>
              <span className="pdp-review-count">（{product.reviewSummary?.count} 則評價）</span>
            </div>
          )}

          {/* Price */}
          <div className="pdp-price-row">
            <span className="pdp-price">{fmtPrice(priceCents)}</span>
            {isOnSale && (
              <>
                <span className="pdp-orig">{fmtPrice(product.basePriceCents)}</span>
                <span className="pdp-save">
                  省 {fmtPrice(product.basePriceCents - priceCents)}
                </span>
              </>
            )}
          </div>

          {/* Variants */}
          {product.variants && product.variants.length > 0 && (
            <>
              {/* Color options if available */}
              {product.variants.some((v) => v.options?.color) && (
                <div style={{ marginBottom: 18 }}>
                  <div className="sku-label">
                    顏色 <span>：{product.variants[0].options.color}</span>
                  </div>
                  <div className="color-swatches">
                    {[...new Map(product.variants.map((v) => [v.options.color, v])).values()].map((v, i) => (
                      <div
                        key={v.id}
                        className={`color-swatch ${i === 0 ? "active" : ""}`}
                        style={{ background: "#F5F0E8" }}
                        title={v.options.color}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Size options if available */}
              {product.variants.some((v) => v.options?.size) && (
                <div style={{ marginBottom: 18 }}>
                  <div className="sku-label">
                    尺寸 <span>：{product.variants[0].options.size}</span>
                    <a href="#" style={{ fontSize: 11, color: "var(--accent)", marginLeft: 8 }}>尺寸參考</a>
                  </div>
                  <div className="size-btns">
                    {product.variants.map((v, i) => (
                      <button
                        key={v.id}
                        type="button"
                        className={`size-btn ${i === 0 ? "active" : ""} ${v.stock === 0 ? "sold-out" : ""}`}
                      >
                        {v.options.size ?? v.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Stock warning */}
          {totalStock > 0 && totalStock <= 5 && (
            <div className="stock-info">
              僅剩 {totalStock} 件，把握機會！
            </div>
          )}

          {/* Add to cart */}
          <div className="qty-add-row">
            <div className="qty-ctrl-lg">
              <button className="qty-btn-lg" type="button">−</button>
              <input className="qty-num-lg" defaultValue="1" readOnly />
              <button className="qty-btn-lg" type="button">+</button>
            </div>
            <AddToCartButton
              productId={product.id}
              productName={product.name}
              variantId={firstVariant?.id ?? product.id}
              variantLabel={firstVariant?.name ?? "預設"}
              priceCents={priceCents}
              imageUrl={images[0] ?? null}
              className="btn-add-cart"
            >
              加入購物車
            </AddToCartButton>
            <WishlistButton
              productId={product.id}
              slug={product.slug}
              name={product.name}
              priceCents={priceCents}
              imageUrl={images[0] ?? null}
            />
          </div>

          {/* Buy now */}
          <Link href="/checkout">
            <button className="btn-buy-now" type="button">立即購買</button>
          </Link>

          {/* Perks */}
          <div className="pdp-perks">
            <div className="pdp-perk">
              <TruckIcon size={14} />
              <span>滿 NT$1,500 免運</span>
            </div>
            <div className="pdp-perk">
              <RefreshIcon size={14} />
              <span>7 天鑑賞期</span>
            </div>
            <div className="pdp-perk">
              <LockIcon size={14} />
              <span>安全付款</span>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div style={{ marginTop: 24, paddingTop: 24, borderTop: "1px solid #ECECEC" }}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>商品說明</div>
              <div style={{ fontSize: 14, lineHeight: 1.8, color: "var(--muted)", whiteSpace: "pre-line" }}>
                {product.description}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
