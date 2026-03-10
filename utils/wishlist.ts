export interface WishlistItem {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  imageUrl: string | null;
  addedAt: string;
}

const STORAGE_KEY = "storefront_wishlist_v1";

function safeRead(): WishlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WishlistItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(items: WishlistItem[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function listWishlistItems() {
  return safeRead().sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1));
}

export function isWishlisted(productId: string) {
  return safeRead().some((x) => x.productId === productId);
}

export function toggleWishlistItem(item: Omit<WishlistItem, "addedAt">) {
  const current = safeRead();
  const existed = current.find((x) => x.productId === item.productId);
  if (existed) {
    const next = current.filter((x) => x.productId !== item.productId);
    write(next);
    return { active: false, items: next };
  }
  const nextItem: WishlistItem = { ...item, addedAt: new Date().toISOString() };
  const next = [nextItem, ...current];
  write(next);
  return { active: true, items: next };
}

export function removeWishlistItem(productId: string) {
  const next = safeRead().filter((x) => x.productId !== productId);
  write(next);
  return next;
}
