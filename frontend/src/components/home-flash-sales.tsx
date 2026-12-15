"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ProductCard } from "./product-card";

export function HomeFlashSales({ products }: { products: any[] }) {
  const [flashProducts, setFlashProducts] = useState<any[]>([]);
  const [timeLeft, setTimeLeft] = useState("00h : 00m : 00s");

  useEffect(() => {
    if (!products || products.length === 0) return;
    
    // Pick 5 random products on client mount to avoid hydration mismatch
    const shuffled = [...products].sort(() => 0.5 - Math.random()).slice(0, 6);
    // Ensure they have discounts and stock for the flash sale look
    const enhanced = shuffled.map(p => ({
      ...p,
      // Create a fake discount (20% to 70%) if there isn't a higher compareAtPrice
      compareAtPrice: p.compareAtPrice > p.price ? p.compareAtPrice : Math.round(p.price * (1 + (Math.random() * 0.5 + 0.2))),
      // Fake stock if missing or 0
      stock: p.stock || Math.floor(Math.random() * 15) + 2
    }));
    setFlashProducts(enhanced);

    // Countdown logic (e.g., end of current day)
    const updateTimer = () => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      const diff = endOfDay.getTime() - now.getTime();
      
      if (diff <= 0) {
        setTimeLeft("00h : 00m : 00s");
        return;
      }
      
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24).toString().padStart(2, '0');
      const m = Math.floor((diff / 1000 / 60) % 60).toString().padStart(2, '0');
      const s = Math.floor((diff / 1000) % 60).toString().padStart(2, '0');
      setTimeLeft(`${h}h : ${m}m : ${s}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [products]);

  if (!flashProducts.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-6">
      <div className="bg-zinc-900 dark:bg-black text-white flex flex-col sm:flex-row justify-between items-center px-4 sm:px-6 py-3 rounded-t-lg shadow-sm border border-zinc-800">
        <div className="flex items-center gap-2 mb-2 sm:mb-0">
          <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
          </svg>
          <h2 className="font-bold text-lg sm:text-xl text-white">Limited Time Deal</h2>
        </div>
        <div className="font-semibold tracking-wide text-sm sm:text-base">
          Time Left: <span className="font-mono text-orange-400">{timeLeft}</span>
        </div>
        <Link href="/marketplace" className="text-sm font-medium hover:text-orange-300 transition-colors mt-2 sm:mt-0 hidden sm:block">
          See All &gt;
        </Link>
      </div>
      <div className="bg-white dark:bg-zinc-900 p-4 sm:p-5 rounded-b-lg border border-zinc-200 dark:border-zinc-800 shadow-sm border-t-0">
        <div className="flex gap-4 overflow-x-auto snap-x pb-2 scrollbar-thin scrollbar-thumb-zinc-200 dark:scrollbar-thumb-zinc-700">
          {flashProducts.map(p => (
            <div key={p._id} className="snap-start shrink-0 w-[140px] sm:w-48 lg:w-56">
              <ProductCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
