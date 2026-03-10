import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

// ── Query-string schema ───────────────────────────────────────────────────────

const querySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),        // category slug
  minPrice: z.coerce.number().int().min(0).optional(),  // cents
  maxPrice: z.coerce.number().int().min(0).optional(),  // cents
  inStock: z.coerce.boolean().optional(),
  featured: z.coerce.boolean().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  sort: z
    .enum(["newest", "oldest", "price-asc", "price-desc", "name-asc", "name-desc"])
    .default("newest")
});

// ── Sort map ─────────────────────────────────────────────────────────────────

const sortMap: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
  "price-asc": [{ basePriceCents: "asc" }],
  "price-desc": [{ basePriceCents: "desc" }],
  "name-asc": [{ name: "asc" }],
  "name-desc": [{ name: "desc" }]
};

// ── GET /api/products ────────────────────────────────────────────────────────
//
//  Query params:
//    search     – keyword search across name + description
//    category   – filter by category slug
//    minPrice   – minimum basePriceCents
//    maxPrice   – maximum basePriceCents
//    inStock    – true → only products with at least one variant in stock
//    featured   – true → only featured products
//    page       – default 1
//    pageSize   – default 20, max 100
//    sort       – newest | oldest | price-asc | price-desc | name-asc | name-desc
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const raw = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = querySchema.safeParse(raw);

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten().fieldErrors },
      { status: 422 }
    );
  }

  const { search, category, minPrice, maxPrice, inStock, featured, page, pageSize, sort } =
    parsed.data;

  // Build where clause
  const andFilters: Prisma.ProductWhereInput[] = [{ isActive: true }];

  if (search) {
    andFilters.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { shortDesc: { contains: search, mode: "insensitive" } }
      ]
    });
  }

  if (category) {
    andFilters.push({ category: { slug: category } });
  }

  if (minPrice !== undefined) {
    andFilters.push({ basePriceCents: { gte: minPrice } });
  }

  if (maxPrice !== undefined) {
    andFilters.push({ basePriceCents: { lte: maxPrice } });
  }

  if (inStock) {
    andFilters.push({ variants: { some: { stock: { gt: 0 }, isActive: true } } });
  }

  if (featured) {
    andFilters.push({ isFeatured: true });
  }

  const where: Prisma.ProductWhereInput = { AND: andFilters };

  const [total, products] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: sortMap[sort],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        name: true,
        shortDesc: true,
        basePriceCents: true,
        currency: true,
        imageUrls: true,
        isFeatured: true,
        createdAt: true,
        category: {
          select: { id: true, slug: true, name: true }
        },
        variants: {
          where: { isActive: true },
          select: {
            id: true,
            sku: true,
            name: true,
            options: true,
            priceCents: true,
            stock: true,
            imageUrl: true,
            sortOrder: true
          },
          orderBy: { sortOrder: "asc" }
        },
        _count: { select: { reviews: true } }
      }
    })
  ]);

  return NextResponse.json({
    data: products,
    pagination: {
      total,
      page,
      pageSize,
      pageCount: Math.ceil(total / pageSize)
    }
  });
}
