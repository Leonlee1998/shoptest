"use client";

import { useCart } from "@/contexts/CartContext";
import { useState } from "react";

interface Props {
  productId: string;
  productName: string;
  variantId: string;
  variantLabel: string;
  priceCents: number;
  imageUrl: string | null;
  className?: string;
  children?: React.ReactNode;
  buyNow?: boolean;
  quantity?: number;
}

export default function AddToCartButton({
  productId,
  productName,
  variantId,
  variantLabel,
  priceCents,
  imageUrl,
  className,
  children,
  buyNow = false,
  quantity = 1
}: Props) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  function handleClick() {
    addItem({ productId, name: productName, variantId, variantLabel, priceCents, imageUrl, quantity });
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  if (children) {
    return (
      <button type="button" onClick={handleClick} className={className}>
        {children}
      </button>
    );
  }

  if (buyNow) {
    return (
      <button type="button" onClick={handleClick} className={`btn-buy-now ${className ?? ""}`}>
        立即購買
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`add-cart-btn ${className ?? ""}`}
      disabled={added}
    >
      {added ? "已加入購物車" : "加入購物車"}
    </button>
  );
}
