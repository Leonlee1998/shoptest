import type { PrismaClient } from "@prisma/client";

/** Convert an arbitrary string to a URL-safe slug. */
export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Generate a slug that is unique in the products table.
 * If the base slug is taken, appends -2, -3, ... until free.
 * Pass `excludeId` when updating an existing record.
 */
export async function uniqueProductSlug(
  name: string,
  prisma: PrismaClient,
  excludeId?: string
): Promise<string> {
  const base = toSlug(name);
  let slug = base;
  let n = 2;

  for (;;) {
    const hit = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${base}-${n++}`;
  }
}

/**
 * Generate a slug that is unique in the categories table.
 */
export async function uniqueCategorySlug(
  name: string,
  prisma: PrismaClient,
  excludeId?: string
): Promise<string> {
  const base = toSlug(name);
  let slug = base;
  let n = 2;

  for (;;) {
    const hit = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${base}-${n++}`;
  }
}

/**
 * Generate a slug that is unique in the blog_posts table.
 */
export async function uniqueBlogPostSlug(
  title: string,
  prisma: PrismaClient,
  excludeId?: string
): Promise<string> {
  const base = toSlug(title);
  let slug = base;
  let n = 2;

  for (;;) {
    const hit = await prisma.blogPost.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${base}-${n++}`;
  }
}

/**
 * Generate a slug that is unique in the pages table.
 */
export async function uniquePageSlug(
  title: string,
  prisma: PrismaClient,
  excludeId?: string
): Promise<string> {
  const base = toSlug(title);
  let slug = base;
  let n = 2;

  for (;;) {
    const hit = await prisma.page.findUnique({ where: { slug }, select: { id: true } });
    if (!hit || hit.id === excludeId) return slug;
    slug = `${base}-${n++}`;
  }
}
