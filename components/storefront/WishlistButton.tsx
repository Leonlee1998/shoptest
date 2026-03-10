"use client";

import { useEffect, useState } from "react";
import { HeartIcon } from "@/components/storefront/icons";
import { isWishlisted, toggleWishlistItem } from "@/utils/wishlist";

interface WishlistButtonProps {
  productId: string;
  slug: string;
  name: string;
  priceCents: number;
  imageUrl: string | null;
  className?: string;
}

export default function WishlistButton({
  productId,
  slug,
  name,
  priceCents,
  imageUrl,
  className = "btn-wishlist"
}: WishlistButtonProps) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    setActive(isWishlisted(productId));
  }, [productId]);

  return (
    <button
      className={`${className}${active ? " active" : ""}`}
      type="button"
      aria-label={active ? "從收藏移除" : "加入收藏"}
      onClick={() => {
        const result = toggleWishlistItem({
          productId,
          slug,
          name,
          priceCents,
          imageUrl
        });
        setActive(result.active);
      }}
    >
      <HeartIcon size={18} filled={active} />
    </button>
  );
}
