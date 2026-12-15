"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";

export function BackNavigation({
  category,
  vendor,
  productTitle,
}: {
  category?: { name?: string; slug?: string };
  vendor?: { storeName?: string; slug?: string };
  productTitle?: string;
}) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/marketplace");
    }
  };

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 pb-4 dark:border-zinc-800">
      {/* Smart Back Button */}
      <button
        type="button"
        onClick={handleBack}
        className="group inline-flex items-center gap-2 rounded-xl border border-zinc-200/90 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 shadow-sm transition hover:border-amber-500/50 hover:bg-amber-50/60 hover:text-amber-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-amber-500/30 dark:hover:bg-amber-950/30 dark:hover:text-amber-300"
      >
        <svg
          className="h-4 w-4 transition-transform group-hover:-translate-x-1 text-amber-600 dark:text-amber-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2.5"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        <span>← Back to browsing</span>
      </button>

      {/* Interactive Breadcrumb Trail */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 overflow-x-auto max-w-full">
        <Link href="/" className="hover:text-amber-600 dark:hover:text-amber-400 transition whitespace-nowrap">
          Home
        </Link>
        <span className="text-zinc-300 dark:text-zinc-700">/</span>
        <Link href="/marketplace" className="hover:text-amber-600 dark:hover:text-amber-400 transition whitespace-nowrap">
          Marketplace
        </Link>
        {category?.name && (
          <>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <Link
              href={`/marketplace?category=${encodeURIComponent(category.slug || "")}`}
              className="hover:text-amber-600 dark:hover:text-amber-400 transition whitespace-nowrap"
            >
              {category.name}
            </Link>
          </>
        )}
        {vendor?.storeName && (
          <>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <Link
              href={`/vendor/${vendor.slug || ""}`}
              className="hover:text-amber-600 dark:hover:text-amber-400 transition whitespace-nowrap"
            >
              {vendor.storeName}
            </Link>
          </>
        )}
        {productTitle && (
          <>
            <span className="text-zinc-300 dark:text-zinc-700">/</span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-200 truncate max-w-[180px] sm:max-w-[240px]">
              {productTitle}
            </span>
          </>
        )}
      </nav>
    </div>
  );
}
