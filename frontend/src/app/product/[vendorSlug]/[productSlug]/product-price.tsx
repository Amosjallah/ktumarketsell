"use client";

import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/currency";

export function ProductPrice({
  basePrice,
  compareAtPrice,
}: {
  basePrice: number;
  compareAtPrice?: number | null;
}) {
  const [addition, setAddition] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    const handleVariantPrice = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      setAddition(customEvent.detail || 0);
    };

    const handleQtyChanged = (e: Event) => {
      const customEvent = e as CustomEvent<number>;
      setQty(customEvent.detail || 1);
    };

    window.addEventListener("variant-price", handleVariantPrice);
    window.addEventListener("quantity-changed", handleQtyChanged);
    
    return () => {
      window.removeEventListener("variant-price", handleVariantPrice);
      window.removeEventListener("quantity-changed", handleQtyChanged);
    };
  }, []);

  const unitPrice = basePrice + addition;
  const currentPrice = unitPrice * qty;
  const originalUnitPrice = compareAtPrice != null ? compareAtPrice + addition : null;
  const originalPrice = originalUnitPrice != null ? originalUnitPrice * qty : null;

  return (
    <div className="mt-4 flex flex-col gap-1 transition-all duration-300">
      <div className="flex items-baseline gap-3">
        <span className="text-2xl font-semibold">{formatPrice(currentPrice)}</span>
        {originalPrice != null && originalPrice > currentPrice && (
          <span className="text-lg text-zinc-400 line-through">
            {formatPrice(originalPrice)}
          </span>
        )}
      </div>
      {qty > 1 && (
        <span className="text-sm text-zinc-500">
          ({formatPrice(unitPrice)} each x {qty})
        </span>
      )}
    </div>
  );
}
