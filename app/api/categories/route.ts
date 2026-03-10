import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import type { Category } from "@prisma/client";

type CategoryRow = Category & { productCount: number };
type CategoryNode = CategoryRow & { children: CategoryNode[] };

// ── GET /api/categories ───────────────────────────────────────────────────────
//
//  Query params:
//    flat=true  → return flat array of all active categories
//    (default)  → return tree (root categories with nested children)
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const flat = request.nextUrl.searchParams.get("flat") === "true";

  const rows = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } }
  });

  const categories: CategoryRow[] = rows.map(({ _count, ...cat }) => ({
    ...cat,
    productCount: _count.products
  }));

  if (flat) {
    return NextResponse.json({ data: categories });
  }

  // Build tree in-memory (supports arbitrary depth)
  const nodeMap = new Map<string, CategoryNode>();
  for (const cat of categories) {
    nodeMap.set(cat.id, { ...cat, children: [] });
  }

  const roots: CategoryNode[] = [];
  for (const cat of categories) {
    const node = nodeMap.get(cat.id)!;
    if (cat.parentId && nodeMap.has(cat.parentId)) {
      nodeMap.get(cat.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return NextResponse.json({ data: roots });
}
