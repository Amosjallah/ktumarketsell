"use client";

import Image from "next/image";
import Link from "next/link";
import { productImageUnoptimized, formatImageUrl } from "@/lib/image-url";
import { formatPrice } from "@/lib/currency";
import { useAuth } from "@/context/auth-context";
import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { FomoTimer } from "@/components/fomo-timer";

export type ProductCardProps = {
  product: {
    _id: string;
    title: string;
    slug: string;
    price: number;
    compareAtPrice?: number;
    images?: string[];
    averageRating?: number;
    reviewCount?: number;
    vendor?: { slug?: string; storeName?: string };
    stock?: number;
    variants?: { id: string; name: string; value: string; price?: number | string; image?: string }[];
  };
};

export function ProductCard({ product }: ProductCardProps) {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [userSelectedImage, setUserSelectedImage] = useState<string | null>(null);

  const hasVariants = product.variants && product.variants.length > 0;
  const variantGroups = hasVariants ? Array.from(new Set(product.variants!.map((v) => v.name))) : [];

  // Build full image pool combining product gallery and variant images
  const baseImages = product.images || [];
  const variantImages = (product.variants || [])
    .map((v) => v.image)
    .filter((img): img is string => Boolean(img));
  const rawImagePool = Array.from(new Set([...baseImages, ...variantImages]));
  const allImages = rawImagePool.length > 0 ? rawImagePool : [product.images?.[0] || ""];

  // Auto-flashing variant slideshow timer
  useEffect(() => {
    if (allImages.length <= 1 || isHovered || userSelectedImage) return;

    const interval = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % allImages.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [allImages.length, isHovered, userSelectedImage]);

  // Reliable product detail page URL — never fallback to "#"
  const vSlug = product.vendor?.slug || "store";
  const pSlug = product.slug || product._id;
  const href = `/product/${vSlug}/${pSlug}`;

  const currentRawImage = userSelectedImage || allImages[activeImageIndex] || product.images?.[0];
  const src = formatImageUrl(currentRawImage);

  const handleVariantSelect = (groupName: string, valueId: string) => {
    const updated = { ...selectedVariants, [groupName]: valueId };
    setSelectedVariants(updated);

    const matchVar = product.variants?.find((v) => v.id === valueId);
    if (matchVar?.image) {
      setUserSelectedImage(matchVar.image);
    }
  };

  const addCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (hasVariants && Object.keys(selectedVariants).length < variantGroups.length) {
      toast.error("Please select all options first");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/cart/items", {
        method: "POST",
        body: JSON.stringify({
          productId: product._id,
          variantId: Object.values(selectedVariants).join(",") || undefined,
          quantity: 1,
        }),
        token,
      });
      toast.success(`Added ${product.title} to cart`);
      window.dispatchEvent(new Event("cart-updated"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add");
    } finally {
      setLoading(false);
    }
  };

  const isOutOfStock = (product.stock || 0) === 0;

  let displayPrice = product.price;
  let displayCompareAt = product.compareAtPrice;

  Object.values(selectedVariants).forEach((id) => {
    const variant = product.variants?.find((v) => v.id === id);
    if (variant && variant.price) {
      const extra = Number(variant.price);
      displayPrice += extra;
      if (displayCompareAt) displayCompareAt += extra;
    }
  });

  const discountPercent =
    displayCompareAt && displayCompareAt > displayPrice
      ? Math.round(((displayCompareAt - displayPrice) / displayCompareAt) * 100)
      : 0;

  return (
    <div
      className="group relative flex flex-col overflow-hidden bg-white transition hover:-translate-y-0.5 hover:shadow-lg dark:bg-zinc-900 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-800 rounded-xl cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ── Invisible Overlay Link making the ENTIRE card clickable ── */}
      <Link href={href} className="absolute inset-0 z-10" aria-label={`View ${product.title} details`} />

      {/* ── Product Media Preview Header ── */}
      <div className="relative aspect-square bg-zinc-50 dark:bg-zinc-800 block overflow-hidden">
        <Image
          key={src}
          src={src}
          alt={product.title}
          fill
          className="object-cover transition-all duration-500 ease-in-out group-hover:scale-[1.03]"
          sizes="(max-width:768px) 100vw, 25vw"
          unoptimized={productImageUnoptimized(src)}
        />

        {/* Flashing Variant Indicator Dots */}
        {allImages.length > 1 && (
          <div className="absolute bottom-2 left-2 z-10 flex items-center gap-1 bg-black/40 backdrop-blur-sm px-1.5 py-0.5 rounded-full pointer-events-none transition-opacity duration-300">
            {allImages.map((img, idx) => {
              const isActive = userSelectedImage ? userSelectedImage === img : idx === activeImageIndex;
              return (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    isActive ? "w-3 bg-orange-400 dark:bg-amber-400" : "w-1.5 bg-white/60"
                  }`}
                />
              );
            })}
          </div>
        )}

        {discountPercent > 0 && (
          <div className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1.5 pointer-events-none">
            <div className="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] font-black tracking-tight text-orange-500 shadow-sm border border-orange-200 dark:border-orange-900/30">
              {discountPercent}% OFF
            </div>
            {discountPercent >= 5 && <FomoTimer compact />}
          </div>
        )}

        {/* Quick Add To Cart & Options Overlay */}
        <div
          className="absolute bottom-0 left-0 right-0 translate-y-full transition-transform duration-300 group-hover:translate-y-0 z-20 flex flex-col bg-white dark:bg-zinc-900 shadow-[-10px_-10px_30px_rgba(0,0,0,0.1)]"
          onClick={(e) => e.stopPropagation()}
        >
          {hasVariants && (
            <div className="flex flex-col gap-1.5 px-2 py-1.5 bg-zinc-50 dark:bg-zinc-800 border-t border-zinc-200 dark:border-zinc-700">
              {variantGroups.map((groupName) => (
                <select
                  key={groupName}
                  value={selectedVariants[groupName] || ""}
                  onChange={(e) => {
                    e.stopPropagation();
                    handleVariantSelect(groupName, e.target.value);
                  }}
                  className="w-full text-[11px] p-1 rounded border border-zinc-300 dark:border-zinc-600 bg-white dark:bg-zinc-900 outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer text-zinc-900 dark:text-zinc-100"
                >
                  <option value="" disabled>
                    Select {groupName}
                  </option>
                  {product.variants!
                    .filter((v) => v.name === groupName)
                    .map((v) => {
                      let otherAdditions = 0;
                      Object.keys(selectedVariants).forEach((key) => {
                        if (key !== groupName) {
                          const sId = selectedVariants[key];
                          const sVar = product.variants!.find((x) => x.id === sId);
                          if (sVar && sVar.price) otherAdditions += Number(sVar.price);
                        }
                      });
                      const optionTotal = product.price + otherAdditions + (Number(v.price) || 0);
                      return (
                        <option key={v.id} value={v.id}>
                          {v.value} - {formatPrice(optionTotal)}
                        </option>
                      );
                    })}
                </select>
              ))}
            </div>
          )}
          <button
            type="button"
            disabled={loading || isOutOfStock}
            onClick={addCart}
            className="w-full bg-orange-500 py-1.5 sm:py-2.5 text-[11px] sm:text-sm font-bold text-white transition-colors disabled:opacity-70 dark:bg-amber-600 dark:text-neutral-950 flex justify-center items-center gap-1 sm:gap-2 shadow-lg hover:bg-orange-600 dark:hover:bg-amber-500"
          >
            {loading
              ? "Adding..."
              : isOutOfStock
              ? "Out of stock"
              : hasVariants && Object.keys(selectedVariants).length < variantGroups.length
              ? "CHOOSE OPTIONS"
              : "ADD TO CART"}
          </button>
        </div>
      </div>

      {/* ── Product Card Content Details ── */}
      <div className="flex flex-1 flex-col gap-1 p-2 pt-3">
        <h3
          className="line-clamp-2 text-[13px] font-medium text-zinc-800 group-hover:text-amber-700 dark:text-zinc-200 dark:group-hover:text-amber-400 transition-colors"
          title={product.title}
        >
          {product.title}
        </h3>

        {/* Rating Stars */}
        <div className="flex items-center gap-1 mt-0.5">
          <svg className="h-3 w-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
          <span className="text-[10px] font-medium text-zinc-500">
            {product.averageRating?.toFixed(1) || "0.0"} ({product.reviewCount || 0})
          </span>
        </div>

        {/* Price & Discount */}
        <div className="mt-1 flex flex-col">
          <span className="text-[15px] font-bold text-zinc-900 dark:text-white leading-tight transition-colors">
            {formatPrice(displayPrice)}
          </span>
          {displayCompareAt && displayCompareAt > displayPrice && (
            <span className="text-[11px] text-zinc-400 line-through transition-colors">
              {formatPrice(displayCompareAt)}
            </span>
          )}
        </div>

        {/* Stock Progress Bar */}
        <div className="mt-auto pt-2">
          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mb-1">{product.stock || 50} items left</p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
            <div
              className="h-full bg-orange-400 dark:bg-orange-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, (((product.stock || 50) / 100) * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
