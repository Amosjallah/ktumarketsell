"use client";

import { useEffect, useState, useRef } from "react";
import { apiFetch } from "@/lib/api";
import { ProductCard } from "@/components/product-card";
import Link from "next/link";

type RelatedProduct = {
  _id: string;
  id?: string;
  title: string;
  price: number;
  compareAtPrice?: number | null;
  images?: string[];
  vendor?: { slug: string; storeName: string };
  category?: { slug: string; name: string };
  averageRating?: number;
  reviewCount?: number;
  slug?: string;
};

export function RelatedProducts({ categorySlug, currentProductId }: { categorySlug: string; currentProductId: string }) {
  const [products, setProducts] = useState<RelatedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      try {
        // Fetch up to 10 products so we have enough for a nice carousel
        const data = await apiFetch<{ products: RelatedProduct[] }>(`/products?category=${categorySlug}&limit=10`);
        const filtered = (data.products || [])
          .filter(p => (p._id || p.id) !== currentProductId)
          .slice(0, 8);
        setProducts(filtered);
      } catch (err) {
        console.error("Failed to load related products", err);
      } finally {
        setLoading(false);
      }
    }
    if (categorySlug) {
      load();
    }
  }, [categorySlug, currentProductId]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 300; // approx card width + gap
      scrollRef.current.scrollBy({ left: direction === 'left' ? -scrollAmount : scrollAmount, behavior: 'smooth' });
    }
  };

  if (loading || products.length === 0) return null;

  const categoryName = products[0]?.category?.name || "this category";

  return (
    <section 
      ref={sectionRef}
      className={`mt-16 border-t border-zinc-200 pt-12 dark:border-zinc-800 transition-all duration-1000 transform ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
        <div>
          <h2 className="font-serif text-2xl md:text-3xl font-semibold text-zinc-900 dark:text-white">You Might Also Like</h2>
          <p className="text-sm text-zinc-500 mt-1">Discover more premium picks from {categoryName}.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="hidden md:flex gap-2 mr-4">
            <button 
              onClick={() => scroll('left')} 
              className="p-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 hover:border-zinc-300 dark:hover:text-white dark:hover:border-zinc-600 transition-colors"
              aria-label="Scroll left"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
            </button>
            <button 
              onClick={() => scroll('right')} 
              className="p-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:text-zinc-900 hover:border-zinc-300 dark:hover:text-white dark:hover:border-zinc-600 transition-colors"
              aria-label="Scroll right"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          
          <Link 
            href={`/?category=${categorySlug}`} 
            className="text-sm font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 hover:underline flex items-center gap-1 group whitespace-nowrap bg-amber-50 dark:bg-amber-900/20 px-4 py-2 rounded-full"
          >
            View all
            <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
          </Link>
        </div>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex overflow-x-auto gap-6 pb-8 pt-2 snap-x snap-mandatory scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {products.map((p, index) => {
          const normalizedProduct = {
            ...p,
            _id: p._id || p.id || "",
            vendor: p.vendor || { slug: "", storeName: "" },
            slug: p.slug || ""
          };
          
          return (
            <div 
              key={normalizedProduct._id} 
              className={`min-w-[260px] max-w-[260px] sm:min-w-[280px] sm:max-w-[280px] flex-shrink-0 snap-start transition-all duration-700 transform ${
                isVisible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
              }`}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <ProductCard product={normalizedProduct as any} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
