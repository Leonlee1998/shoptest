import Typesense from "typesense";
import { env } from "@/utils/env";

// ── Typesense client ──────────────────────────────────────────────────────────

export class SearchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SearchError";
  }
}

function isConfigured() {
  return Boolean(env.TYPESENSE_HOST && env.TYPESENSE_API_KEY);
}

function getClient() {
  if (!isConfigured()) {
    throw new SearchError(
      "Typesense is not configured. Set TYPESENSE_HOST and TYPESENSE_API_KEY."
    );
  }
  return new Typesense.Client({
    nodes: [
      {
        host: env.TYPESENSE_HOST!,
        port: parseInt(env.TYPESENSE_PORT ?? "443", 10),
        protocol: env.TYPESENSE_PROTOCOL ?? "https"
      }
    ],
    apiKey: env.TYPESENSE_API_KEY!,
    connectionTimeoutSeconds: 5
  });
}

// ── Collection schemas ────────────────────────────────────────────────────────

const PRODUCTS_SCHEMA = {
  name: "products",
  fields: [
    { name: "id", type: "string" as const },
    { name: "name", type: "string" as const },
    { name: "slug", type: "string" as const },
    { name: "description", type: "string" as const, optional: true },
    { name: "categoryName", type: "string" as const, optional: true },
    { name: "basePriceCents", type: "int32" as const },
    { name: "currency", type: "string" as const },
    { name: "imageUrl", type: "string" as const, optional: true },
    { name: "isActive", type: "bool" as const },
    { name: "isFeatured", type: "bool" as const },
    { name: "tags", type: "string[]" as const, optional: true }
  ],
  default_sorting_field: "basePriceCents"
};

const BLOG_POSTS_SCHEMA = {
  name: "blog_posts",
  fields: [
    { name: "id", type: "string" as const },
    { name: "slug", type: "string" as const },
    { name: "title", type: "string" as const },
    { name: "excerpt", type: "string" as const, optional: true },
    { name: "authorName", type: "string" as const, optional: true },
    { name: "category", type: "string" as const, optional: true },
    { name: "tags", type: "string[]" as const, optional: true },
    { name: "publishedAt", type: "int64" as const, optional: true }
  ]
};

// ── Collection initialisation ─────────────────────────────────────────────────

/**
 * Create Typesense collections if they don't already exist.
 * Call once on startup or via an admin endpoint.
 */
export async function initCollections() {
  if (!isConfigured()) return;
  const client = getClient();

  for (const schema of [PRODUCTS_SCHEMA, BLOG_POSTS_SCHEMA]) {
    try {
      await client.collections(schema.name).retrieve();
    } catch {
      await client.collections().create(schema as any);
    }
  }
}

// ── Product indexing ──────────────────────────────────────────────────────────

interface ProductDoc {
  id: string;
  name: string;
  slug: string;
  description?: string;
  categoryName?: string;
  basePriceCents: number;
  currency: string;
  imageUrl?: string;
  isActive: boolean;
  isFeatured: boolean;
  tags?: string[];
}

export async function indexProduct(product: ProductDoc) {
  if (!isConfigured()) return;
  const client = getClient();
  await client.collections("products").documents().upsert(product);
}

export async function deleteProductFromIndex(id: string) {
  if (!isConfigured()) return;
  const client = getClient();
  try {
    await client.collections("products").documents(id).delete();
  } catch {
    // ignore if not found
  }
}

// ── Blog post indexing ────────────────────────────────────────────────────────

interface BlogPostDoc {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  authorName?: string;
  category?: string;
  tags?: string[];
  publishedAt?: number; // Unix timestamp
}

export async function indexBlogPost(post: BlogPostDoc) {
  if (!isConfigured()) return;
  const client = getClient();
  await client.collections("blog_posts").documents().upsert(post);
}

export async function deleteBlogPostFromIndex(id: string) {
  if (!isConfigured()) return;
  const client = getClient();
  try {
    await client.collections("blog_posts").documents(id).delete();
  } catch {
    // ignore if not found
  }
}

// ── Bulk reindex ──────────────────────────────────────────────────────────────

import { prisma } from "@/lib/prisma";

export async function reindexAllProducts() {
  if (!isConfigured()) return;
  const client = getClient();

  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: { category: { select: { name: true } } }
  });

  const docs: ProductDoc[] = products.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description ?? undefined,
    categoryName: p.category?.name ?? undefined,
    basePriceCents: p.basePriceCents,
    currency: p.currency,
    imageUrl: p.imageUrls[0] ?? undefined,
    isActive: p.isActive,
    isFeatured: p.isFeatured
  }));

  if (docs.length > 0) {
    await client
      .collections("products")
      .documents()
      .import(docs, { action: "upsert" });
  }
  return docs.length;
}

export async function reindexAllBlogPosts() {
  if (!isConfigured()) return;
  const client = getClient();

  const posts = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED" }
  });

  const docs: BlogPostDoc[] = posts.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt ?? undefined,
    authorName: p.authorName ?? undefined,
    category: p.category ?? undefined,
    tags: p.tags.length > 0 ? p.tags : undefined,
    publishedAt: p.publishedAt ? Math.floor(p.publishedAt.getTime() / 1000) : undefined
  }));

  if (docs.length > 0) {
    await client
      .collections("blog_posts")
      .documents()
      .import(docs, { action: "upsert" });
  }
  return docs.length;
}

// ── Search ────────────────────────────────────────────────────────────────────

export interface SearchParams {
  q: string;
  collections?: ("products" | "blog_posts")[];
  page?: number;
  perPage?: number;
  filterBy?: string;
}

export async function search(params: SearchParams) {
  if (!isConfigured()) {
    throw new SearchError("Typesense is not configured.");
  }
  const client = getClient();

  const { q, collections = ["products"], page = 1, perPage = 10, filterBy } = params;

  const searches = collections.map((collection) => ({
    collection,
    q,
    query_by: collection === "products" ? "name,description,categoryName" : "title,excerpt,authorName",
    page,
    per_page: perPage,
    ...(filterBy ? { filter_by: filterBy } : {})
  }));

  const results = await client.multiSearch.perform({ searches });

  return (results.results as any[]).map((r, i) => ({
    collection: collections[i],
    found: r.found,
    hits: r.hits?.map((h: any) => ({ document: h.document, highlights: h.highlights })) ?? []
  }));
}

export { isConfigured as isSearchConfigured };
