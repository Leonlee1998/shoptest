import { BlogStatus, BannerPosition, type BlogPost } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  uniqueBlogPostSlug,
  uniquePageSlug,
  toSlug
} from "@/utils/slug";

// ── Custom error ──────────────────────────────────────────────────────────────

export class CmsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CmsError";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// BLOG POSTS
// ─────────────────────────────────────────────────────────────────────────────

export interface ListBlogPostsParams {
  page?: number;
  pageSize?: number;
  status?: BlogStatus;
  featured?: boolean;
  category?: string;
  tag?: string;
  search?: string;
}

export async function listBlogPosts(params: ListBlogPostsParams = {}) {
  const { page = 1, pageSize = 10, status, featured, category, tag, search } = params;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(status !== undefined ? { status } : {}),
    ...(featured !== undefined ? { featured } : {}),
    ...(category ? { category: { equals: category, mode: "insensitive" as const } } : {}),
    ...(tag ? { tags: { has: tag } } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { excerpt: { contains: search, mode: "insensitive" as const } },
            { authorName: { contains: search, mode: "insensitive" as const } }
          ]
        }
      : {})
  };

  const [posts, total] = await Promise.all([
    prisma.blogPost.findMany({
      where,
      orderBy: [{ featured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }],
      skip,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        coverImageUrl: true,
        authorName: true,
        category: true,
        tags: true,
        featured: true,
        viewCount: true,
        readTimeMinutes: true,
        status: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true
      }
    }),
    prisma.blogPost.count({ where })
  ]);

  return { posts, total, page, pageSize };
}

export async function getBlogPostById(id: string) {
  const post = await prisma.blogPost.findUnique({ where: { id } });
  if (!post) throw new CmsError("文章不存在。");
  return post;
}

/** Public: get a published post by slug + increment view count. */
export async function getPublishedBlogPost(slug: string) {
  const post = await prisma.blogPost.findUnique({ where: { slug } });
  if (!post || post.status !== BlogStatus.PUBLISHED) {
    throw new CmsError("文章不存在或尚未發布。");
  }
  // Increment view count asynchronously – don't await
  prisma.blogPost
    .update({ where: { id: post.id }, data: { viewCount: { increment: 1 } } })
    .catch(() => undefined);
  return post;
}

export interface CreateBlogPostData {
  title: string;
  slug?: string;
  excerpt?: string;
  content: string;
  coverImageUrl?: string;
  authorName?: string;
  category?: string;
  tags?: string[];
  featured?: boolean;
  readTimeMinutes?: number;
  status?: BlogStatus;
  metaTitle?: string;
  metaDescription?: string;
  publishedAt?: Date;
}

export async function createBlogPost(data: CreateBlogPostData) {
  const slug = data.slug
    ? toSlug(data.slug)
    : await uniqueBlogPostSlug(data.title, prisma);

  const conflict = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } });
  if (conflict) throw new CmsError(`文章網址 "${slug}" 已存在，請使用其他標題或手動指定網址。`);

  const status = data.status ?? BlogStatus.DRAFT;
  const publishedAt =
    status === BlogStatus.PUBLISHED ? (data.publishedAt ?? new Date()) : (data.publishedAt ?? null);

  return prisma.blogPost.create({
    data: {
      slug,
      title: data.title,
      excerpt: data.excerpt ?? null,
      content: data.content,
      coverImageUrl: data.coverImageUrl ?? null,
      authorName: data.authorName ?? null,
      category: data.category ?? null,
      tags: data.tags ?? [],
      featured: data.featured ?? false,
      readTimeMinutes: data.readTimeMinutes ?? null,
      status,
      metaTitle: data.metaTitle ?? null,
      metaDescription: data.metaDescription ?? null,
      publishedAt
    }
  });
}

export type UpdateBlogPostData = Partial<CreateBlogPostData>;

export async function updateBlogPost(id: string, data: UpdateBlogPostData) {
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) throw new CmsError("文章不存在。");

  let slug = existing.slug;
  if (data.slug !== undefined) {
    slug = toSlug(data.slug);
    if (slug !== existing.slug) {
      const conflict = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } });
      if (conflict && conflict.id !== id) {
        throw new CmsError(`文章網址 "${slug}" 已被其他文章使用。`);
      }
    }
  }

  // Auto-set publishedAt when publishing for the first time
  let publishedAt = existing.publishedAt;
  if (
    data.status === BlogStatus.PUBLISHED &&
    existing.status !== BlogStatus.PUBLISHED &&
    !data.publishedAt
  ) {
    publishedAt = new Date();
  } else if (data.publishedAt !== undefined) {
    publishedAt = data.publishedAt;
  }

  return prisma.blogPost.update({
    where: { id },
    data: {
      slug,
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.excerpt !== undefined ? { excerpt: data.excerpt } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.coverImageUrl !== undefined ? { coverImageUrl: data.coverImageUrl } : {}),
      ...(data.authorName !== undefined ? { authorName: data.authorName } : {}),
      ...(data.category !== undefined ? { category: data.category } : {}),
      ...(data.tags !== undefined ? { tags: data.tags } : {}),
      ...(data.featured !== undefined ? { featured: data.featured } : {}),
      ...(data.readTimeMinutes !== undefined ? { readTimeMinutes: data.readTimeMinutes } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.metaTitle !== undefined ? { metaTitle: data.metaTitle } : {}),
      ...(data.metaDescription !== undefined ? { metaDescription: data.metaDescription } : {}),
      publishedAt
    }
  });
}

export async function deleteBlogPost(id: string) {
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) throw new CmsError("文章不存在。");
  return prisma.blogPost.delete({ where: { id } });
}

/** Return all distinct categories used in published posts. */
export async function getBlogCategories() {
  const rows = await prisma.blogPost.findMany({
    where: { status: BlogStatus.PUBLISHED, category: { not: null } },
    select: { category: true },
    distinct: ["category"]
  });
  return rows.map((r) => r.category).filter(Boolean) as string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// BANNERS
// ─────────────────────────────────────────────────────────────────────────────

export interface ListBannersParams {
  page?: number;
  pageSize?: number;
  position?: BannerPosition;
  isActive?: boolean;
}

export async function listBanners(params: ListBannersParams = {}) {
  const { page = 1, pageSize = 50, position, isActive } = params;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(position !== undefined ? { position } : {}),
    ...(isActive !== undefined ? { isActive } : {})
  };

  const [banners, total] = await Promise.all([
    prisma.banner.findMany({
      where,
      orderBy: [{ position: "asc" }, { sortOrder: "asc" }],
      skip,
      take: pageSize
    }),
    prisma.banner.count({ where })
  ]);

  return { banners, total, page, pageSize };
}

/** Public: return all currently active banners, optionally filtered by position. */
export async function getActiveBanners(position?: BannerPosition) {
  const now = new Date();
  return prisma.banner.findMany({
    where: {
      isActive: true,
      ...(position ? { position } : {}),
      OR: [{ startsAt: null }, { startsAt: { lte: now } }],
      AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] }]
    },
    orderBy: [{ position: "asc" }, { sortOrder: "asc" }]
  });
}

export interface CreateBannerData {
  title: string;
  subtitle?: string;
  imageUrl: string;
  mobileImageUrl?: string;
  linkUrl?: string;
  altText?: string;
  position?: BannerPosition;
  isActive?: boolean;
  openInNewTab?: boolean;
  sortOrder?: number;
  startsAt?: Date;
  expiresAt?: Date;
}

export async function createBanner(data: CreateBannerData) {
  // Auto-assign next sortOrder for the position if not provided
  let sortOrder = data.sortOrder;
  if (sortOrder === undefined) {
    const last = await prisma.banner.findFirst({
      where: { position: data.position ?? BannerPosition.HOMEPAGE_HERO },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true }
    });
    sortOrder = (last?.sortOrder ?? -1) + 1;
  }

  return prisma.banner.create({
    data: {
      title: data.title,
      subtitle: data.subtitle ?? null,
      imageUrl: data.imageUrl,
      mobileImageUrl: data.mobileImageUrl ?? null,
      linkUrl: data.linkUrl ?? null,
      altText: data.altText ?? null,
      position: data.position ?? BannerPosition.HOMEPAGE_HERO,
      isActive: data.isActive ?? true,
      openInNewTab: data.openInNewTab ?? false,
      sortOrder,
      startsAt: data.startsAt ?? null,
      expiresAt: data.expiresAt ?? null
    }
  });
}

export type UpdateBannerData = Partial<CreateBannerData>;

export async function updateBanner(id: string, data: UpdateBannerData) {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) throw new CmsError("Banner 不存在。");

  return prisma.banner.update({
    where: { id },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.subtitle !== undefined ? { subtitle: data.subtitle } : {}),
      ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
      ...(data.mobileImageUrl !== undefined ? { mobileImageUrl: data.mobileImageUrl } : {}),
      ...(data.linkUrl !== undefined ? { linkUrl: data.linkUrl } : {}),
      ...(data.altText !== undefined ? { altText: data.altText } : {}),
      ...(data.position !== undefined ? { position: data.position } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      ...(data.openInNewTab !== undefined ? { openInNewTab: data.openInNewTab } : {}),
      ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
      ...(data.startsAt !== undefined ? { startsAt: data.startsAt } : {}),
      ...(data.expiresAt !== undefined ? { expiresAt: data.expiresAt } : {})
    }
  });
}

export async function deleteBanner(id: string) {
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) throw new CmsError("Banner 不存在。");
  return prisma.banner.delete({ where: { id } });
}

/**
 * Reorder banners by updating sortOrder in a single transaction.
 * `orderedIds` is an array of banner IDs in the desired order.
 */
export async function reorderBanners(orderedIds: string[]) {
  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.banner.update({ where: { id }, data: { sortOrder: index } })
    )
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGES (static pages)
// ─────────────────────────────────────────────────────────────────────────────

export interface ListPagesParams {
  page?: number;
  pageSize?: number;
  status?: BlogStatus;
  search?: string;
}

export async function listPages(params: ListPagesParams = {}) {
  const { page = 1, pageSize = 20, status, search } = params;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(status !== undefined ? { status } : {}),
    ...(search
      ? {
          OR: [
            { title: { contains: search, mode: "insensitive" as const } },
            { slug: { contains: search, mode: "insensitive" as const } }
          ]
        }
      : {})
  };

  const [pages, total] = await Promise.all([
    prisma.page.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        publishedAt: true,
        createdAt: true,
        updatedAt: true
      }
    }),
    prisma.page.count({ where })
  ]);

  return { pages, total, page, pageSize };
}

export async function getPageById(id: string) {
  const page = await prisma.page.findUnique({ where: { id } });
  if (!page) throw new CmsError("頁面不存在。");
  return page;
}

/** Public: get a published static page by slug. */
export async function getPublishedPage(slug: string) {
  const page = await prisma.page.findUnique({ where: { slug } });
  if (!page || page.status !== BlogStatus.PUBLISHED) {
    throw new CmsError("頁面不存在或尚未發布。");
  }
  return page;
}

export interface CreatePageData {
  title: string;
  slug?: string;
  content: string;
  status?: BlogStatus;
  metaTitle?: string;
  metaDescription?: string;
  publishedAt?: Date;
}

export async function createPage(data: CreatePageData) {
  const slug = data.slug
    ? toSlug(data.slug)
    : await uniquePageSlug(data.title, prisma);

  const conflict = await prisma.page.findUnique({ where: { slug }, select: { id: true } });
  if (conflict) throw new CmsError(`頁面網址 "${slug}" 已存在。`);

  const status = data.status ?? BlogStatus.DRAFT;
  const publishedAt =
    status === BlogStatus.PUBLISHED ? (data.publishedAt ?? new Date()) : (data.publishedAt ?? null);

  return prisma.page.create({
    data: {
      slug,
      title: data.title,
      content: data.content,
      status,
      metaTitle: data.metaTitle ?? null,
      metaDescription: data.metaDescription ?? null,
      publishedAt
    }
  });
}

export type UpdatePageData = Partial<CreatePageData>;

export async function updatePage(id: string, data: UpdatePageData) {
  const existing = await prisma.page.findUnique({ where: { id } });
  if (!existing) throw new CmsError("頁面不存在。");

  let slug = existing.slug;
  if (data.slug !== undefined) {
    slug = toSlug(data.slug);
    if (slug !== existing.slug) {
      const conflict = await prisma.page.findUnique({ where: { slug }, select: { id: true } });
      if (conflict && conflict.id !== id) {
        throw new CmsError(`頁面網址 "${slug}" 已被其他頁面使用。`);
      }
    }
  }

  let publishedAt = existing.publishedAt;
  if (
    data.status === BlogStatus.PUBLISHED &&
    existing.status !== BlogStatus.PUBLISHED &&
    !data.publishedAt
  ) {
    publishedAt = new Date();
  } else if (data.publishedAt !== undefined) {
    publishedAt = data.publishedAt;
  }

  return prisma.page.update({
    where: { id },
    data: {
      slug,
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...(data.content !== undefined ? { content: data.content } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.metaTitle !== undefined ? { metaTitle: data.metaTitle } : {}),
      ...(data.metaDescription !== undefined ? { metaDescription: data.metaDescription } : {}),
      publishedAt
    }
  });
}

export async function deletePage(id: string) {
  const existing = await prisma.page.findUnique({ where: { id } });
  if (!existing) throw new CmsError("頁面不存在。");
  return prisma.page.delete({ where: { id } });
}

// ── Re-export BlogPost type for routes ────────────────────────────────────────
export type { BlogPost };
