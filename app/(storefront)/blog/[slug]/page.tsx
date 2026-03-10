import Link from "next/link";
import { notFound } from "next/navigation";
import { MOCK_BLOG_POSTS } from "@/data/mockStorefrontContent";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  coverImageUrl: string | null;
  authorName: string | null;
  category: string | null;
  readTimeMinutes: number | null;
  publishedAt: string | null;
  viewCount: number;
}

async function getBlogPost(slug: string): Promise<BlogPost | null> {
  try {
    const base = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${base}/api/cms/blog-posts/${slug}`, {
      next: { revalidate: 180 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json.post ?? json.data ?? null) as BlogPost | null;
  } catch {
    return null;
  }
}

function fmtDate(dateStr: string | null) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleDateString("zh-TW", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const apiPost = await getBlogPost(slug);

  // Fallback to mock data
  const post =
    apiPost ??
    (MOCK_BLOG_POSTS.find((p) => p.slug === slug) as BlogPost | undefined) ??
    null;

  if (!post) notFound();

  return (
    <div style={{ maxWidth: 720, margin: "0 auto", padding: "40px 24px 80px" }}>
      {/* Breadcrumb */}
      <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 13, color: "var(--muted)", marginBottom: 28 }}>
        <Link href="/" style={{ color: "var(--muted)" }}>首頁</Link>
        <span>›</span>
        <Link href="/blog" style={{ color: "var(--muted)" }}>品牌故事</Link>
        <span>›</span>
        <span style={{ color: "var(--ink)" }}>{post.title}</span>
      </div>

      {/* Category Tag */}
      {post.category && (
        <div style={{
          display: "inline-block",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
          color: "var(--accent)",
          border: "1px solid var(--accent)",
          borderRadius: 4,
          padding: "3px 10px",
          marginBottom: 16,
        }}>
          {post.category}
        </div>
      )}

      {/* Title */}
      <h1 style={{
        fontFamily: "var(--font-display, serif)",
        fontSize: "clamp(24px, 4vw, 36px)",
        fontWeight: 800,
        lineHeight: 1.25,
        letterSpacing: "-0.5px",
        marginBottom: 16,
      }}>
        {post.title}
      </h1>

      {/* Meta */}
      <div style={{ display: "flex", gap: 16, fontSize: 13, color: "var(--muted)", marginBottom: 28, flexWrap: "wrap" }}>
        {post.authorName && <span>✍️ {post.authorName}</span>}
        {post.publishedAt && <span>📅 {fmtDate(post.publishedAt)}</span>}
        {post.readTimeMinutes && <span>⏱ {post.readTimeMinutes} 分鐘閱讀</span>}
        {post.viewCount > 0 && <span>👁 {post.viewCount.toLocaleString()} 次觀看</span>}
      </div>

      {/* Cover Image */}
      {post.coverImageUrl ? (
        <img
          src={post.coverImageUrl}
          alt={post.title}
          style={{
            width: "100%",
            height: 360,
            objectFit: "cover",
            borderRadius: 12,
            marginBottom: 36,
          }}
        />
      ) : (
        <div style={{
          width: "100%",
          height: 280,
          background: "linear-gradient(135deg, #1A1A1A, #3D5A3E)",
          borderRadius: 12,
          marginBottom: 36,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: 22, color: "white", opacity: 0.7 }}>
            {post.category ?? "STYLE"}
          </span>
        </div>
      )}

      {/* Excerpt */}
      {post.excerpt && (
        <p style={{
          fontSize: 16,
          lineHeight: 1.75,
          color: "var(--muted)",
          fontStyle: "italic",
          borderLeft: "3px solid var(--accent)",
          paddingLeft: 20,
          marginBottom: 32,
        }}>
          {post.excerpt}
        </p>
      )}

      {/* Content */}
      <div style={{ fontSize: 15, lineHeight: 1.85, color: "var(--ink)" }}>
        {post.content ? (
          <div dangerouslySetInnerHTML={{ __html: post.content }} />
        ) : (
          <p style={{ color: "var(--muted)" }}>（文章內容尚未提供）</p>
        )}
      </div>

      {/* Back to blog */}
      <div style={{ marginTop: 52, paddingTop: 28, borderTop: "1px solid #ECECEC" }}>
        <Link href="/blog">
          <button
            type="button"
            style={{
              background: "transparent",
              border: "1px solid #D0D0D0",
              borderRadius: 8,
              padding: "10px 24px",
              fontSize: 14,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            ← 返回品牌故事
          </button>
        </Link>
      </div>
    </div>
  );
}
