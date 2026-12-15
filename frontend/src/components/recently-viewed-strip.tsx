"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getRecentProducts, type RecentProduct } from "@/lib/recently-viewed";
import { getPublicOrigin } from "@/lib/api";
import { productImageUnoptimized } from "@/lib/image-url";
import { formatPrice } from "@/lib/currency";

export function RecentlyViewedStrip({ excludeProductId }: { excludeProductId?: string }) {
  const [items, setItems] = useState<RecentProduct[]>([]);

  useEffect(() => {
    const list = getRecentProducts().filter((p) => p.id !== excludeProductId);
    setItems(list);
  }, [excludeProductId]);

  if (items.length === 0) return null;

  const origin = getPublicOrigin();

  return (
    <section className="mt-12 border-t border-zinc-200 pt-10 dark:border-zinc-800">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="font-serif text-lg font-semibold text-zinc-900 dark:text-white">Recently viewed</h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Picks from this device — handy when comparing items.</p>
        </div>
      </div>
      <ul className="flex gap-4 overflow-x-auto pb-2 pt-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((p) => {
          const href = `/product/${encodeURIComponent(p.vendorSlug)}/${encodeURIComponent(p.productSlug)}`;
          const src = p.image
            ? p.image.startsWith("http")
              ? p.image
              : `${origin}${p.image}`
            : "/placeholder-product.svg";
          return (
            <li key={p.id} className="w-36 shrink-0">
              <Link href={href} className="group block rounded-xl border border-zinc-200 bg-white shadow-sm transition hover:border-amber-500/40 dark:border-zinc-800 dark:bg-zinc-900">
                <div className="relative aspect-square overflow-hidden rounded-t-xl bg-zinc-100 dark:bg-zinc-800">
                  <Image
                    src={src}
                    alt=""
                    fill
                    className="object-cover transition group-hover:scale-[1.03]"
                    sizes="144px"
                    unoptimized={productImageUnoptimized(src)}
                  />
                </div>
                <div className="p-2">
                  <p className="line-clamp-2 text-xs font-medium text-zinc-900 dark:text-white">{p.title}</p>
                  <p className="mt-1 text-xs font-semibold text-amber-800 dark:text-amber-400">{formatPrice(Number(p.price))}</p>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
