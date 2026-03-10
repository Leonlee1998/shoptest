import Link from "next/link";
import { MOCK_BLOG_POSTS } from "@/data/mockStorefrontContent";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  authorName: string | null;
  category: string | null;
  readTimeMinutes: number | null;
  publishedAt: string | null;
  viewCount: number;
}

async function getBlogPosts(): Promise<BlogPost[]> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(
      `${base}/api/cms/blog-posts?pageSize=9&status=PUBLISHED`,
      { next: { revalidate: 180 } }
    );
    if (!res.ok) return [];
    const json = await res.json();
    // API returns { posts, total, page, pageSize }
    return (json.posts ?? []) as BlogPost[];
  } catch {
    return [];
  }
}

const CATEGORIES = ["全部", "穿搭指南", "護膚保養", "品牌故事", "搭配示範"];
const CARD_GRADIENTS = [
  "linear-gradient(135deg, #1A1A1A, #3D5A3E)",
  "linear-gradient(135deg, #C8522A, #8A3418)",
  "linear-gradient(135deg, #2D2D2D, #4A3A2A)",
  "linear-gradient(135deg, #2D5A3D, #1A4030)",
  "linear-gradient(135deg, #3A2A1A, #2D1A0A)",
  "linear-gradient(135deg, #1A2D4A, #0A1A2D)"
];

function fmtDate(dateStr: string | null) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tag?: string }>;
}) {
  const { category, tag } = await searchParams;
  const apiBlogPosts = await getBlogPosts();
  const sourcePosts = apiBlogPosts.length > 0 ? apiBlogPosts : MOCK_BLOG_POSTS;
  const posts = sourcePosts.filter((post) => {
    if (category && category !== "全部" && post.category !== category) return false;
    if (tag) {
      const normalizedTags = "tags" in post && Array.isArray((post as { tags?: unknown }).tags)
        ? ((post as { tags?: string[] }).tags ?? [])
        : [];
      return normalizedTags.includes(tag);
    }
    return true;
  });

  const displayPosts = posts.length > 0 ? posts : sourcePosts;

  const [featured, ...rest] = displayPosts;

  return (
    <div className="blog-wrap">
      {/* Header */}
      <div className="blog-page-header">
        <h1 className="blog-page-title">品牌故事與風格指南</h1>
        <p className="blog-page-sub">穿搭靈感・生活美學・品牌背後的故事</p>
      </div>

      {/* Category filter */}
      <div className="blog-categories">
        {CATEGORIES.map((c) => (
          <Link
            key={c}
            className={`blog-cat-btn ${(category ? c === category : c === "全部") ? "active" : "inactive"}`}
            href={c === "全部" ? "/blog" : `/blog?category=${encodeURIComponent(c)}`}
          >
            {c}
          </Link>
        ))}
      </div>

      {/* Featured + side */}
      {displayPosts.length > 0 && (
        <div className="blog-featured-grid">
          <Link href={`/blog/${featured.slug}`}>
            <div className="blog-main-card">
              <div
                className="blog-main-img"
                style={{ background: CARD_GRADIENTS[0], display: "flex", alignItems: "flex-end", padding: 20 }}
              >
                {featured.coverImageUrl ? (
                  <img src={featured.coverImageUrl} alt={featured.title} style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }} />
                ) : (
                  <span style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "white", position: "relative", zIndex: 1 }}>
                    STYLE GUIDE 2025
                  </span>
                )}
              </div>
              <div className="blog-main-meta">
                {featured.category && (
                  <div className="blog-category-tag">{featured.category}</div>
                )}
                <div className="blog-card-title">{featured.title}</div>
                {featured.excerpt && (
                  <div className="blog-card-excerpt">{featured.excerpt}</div>
                )}
                <div className="blog-meta-row">
                  {featured.authorName && <span>{featured.authorName}</span>}
                  {featured.publishedAt && <span>{fmtDate(featured.publishedAt)}</span>}
                  {featured.readTimeMinutes && <span>{featured.readTimeMinutes} 分鐘閱讀</span>}
                </div>
              </div>
            </div>
          </Link>

          <div className="blog-side-cards">
            {rest.slice(0, 3).map((post, i) => (
              <Link key={post.id} href={`/blog/${post.slug}`}>
                <div className="blog-side-card">
                  <div
                    className="blog-side-img"
                    style={{ background: CARD_GRADIENTS[(i + 1) % CARD_GRADIENTS.length] }}
                  >
                    {post.coverImageUrl && (
                      <img src={post.coverImageUrl} alt={post.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    )}
                  </div>
                  <div>
                    {post.category && (
                      <div className="blog-category-tag">{post.category}</div>
                    )}
                    <div className="blog-side-title">{post.title}</div>
                    <div className="blog-side-meta">
                      {post.authorName && `${post.authorName} · `}
                      {post.readTimeMinutes ? `${post.readTimeMinutes} 分鐘` : ""}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* All posts grid */}
      {rest.length > 3 && (
        <>
          <h2 style={{ fontFamily: "var(--font-serif)", fontSize: 20, fontWeight: 700, marginBottom: 20 }}>
            更多文章
          </h2>
          <div className="blog-grid">
            {rest.slice(3).map((post, i) => (
              <Link key={post.id} href={`/blog/${post.slug}`}>
                <div className="blog-card">
                  <div
                    className="blog-card-img"
                    style={{ background: CARD_GRADIENTS[(i + 4) % CARD_GRADIENTS.length] }}
                  >
                    {post.coverImageUrl && (
                      <img src={post.coverImageUrl} alt={post.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    )}
                  </div>
                  <div className="blog-card-body">
                    {post.category && (
                      <div className="blog-category-tag">{post.category}</div>
                    )}
                    <div className="blog-card-title">{post.title}</div>
                    {post.excerpt && (
                      <div className="blog-card-excerpt" style={{ fontSize: 12, WebkitLineClamp: 2, display: "-webkit-box", WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {post.excerpt}
                      </div>
                    )}
                    <div className="blog-card-read">
                      {post.readTimeMinutes ? `${post.readTimeMinutes} 分鐘閱讀` : ""}{" "}
                      {post.viewCount > 0 && `· ${post.viewCount.toLocaleString()} 次觀看`}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
