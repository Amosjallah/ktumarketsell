"use client";
import Link from "next/link";
import { FormEvent } from "react";

export function MarketplaceFilters({
  q,
  category,
  sort,
  minPrice,
  maxPrice,
  featured,
  categories,
}: {
  q: string;
  category: string;
  sort: string;
  minPrice: string;
  maxPrice: string;
  featured: boolean;
  categories: any[];
}) {
  const handleAutoSubmit = (e: FormEvent<HTMLSelectElement | HTMLInputElement>) => {
    e.currentTarget.form?.requestSubmit();
  };

  return (
    <form
      method="get"
      action="/marketplace"
      className="flex flex-col gap-8 w-full"
    >
      <input type="hidden" name="sort" value={sort} />
      
      <div>
        <label htmlFor="m-q" className="text-sm font-semibold text-zinc-900 dark:text-white mb-3 block">
          Search
        </label>
        <div className="relative">
          <input
            id="m-q"
            name="q"
            defaultValue={q}
            placeholder="Keywords..."
            className="w-full rounded-lg border border-zinc-200 bg-white pl-9 pr-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white focus:ring-1 focus:ring-amber-500 focus:border-amber-500"
          />
          <svg className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <div className="mt-4">
          <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2 block dark:text-zinc-400">Popular Tags</label>
          <div className="flex flex-wrap gap-2">
            {["Premium", "Organic", "Slim Fit", "Vintage", "Wireless", "Luxury"].map(tag => {
              const isActive = q?.toLowerCase().includes(tag.toLowerCase());
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    const input = document.getElementById("m-q") as HTMLInputElement;
                    if (input) {
                      // Toggle logic: if already active, clear it. If not, set it.
                      input.value = isActive ? "" : tag;
                      input.form?.requestSubmit();
                    }
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                    isActive
                      ? "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800"
                      : "bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900 dark:bg-zinc-800/50 dark:text-zinc-400 dark:border-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {categories.length > 0 && (
        <div>
          <label className="text-sm font-semibold text-zinc-900 dark:text-white mb-3 block">
            Category
          </label>
          <div className="flex flex-col gap-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar">
            <label className="flex items-center gap-3 cursor-pointer text-sm">
              <input
                type="radio"
                name="category"
                value=""
                defaultChecked={!category}
                onChange={handleAutoSubmit}
                className="rounded-full text-amber-600 focus:ring-amber-500 bg-white border-zinc-300 dark:border-zinc-600 dark:bg-zinc-800"
              />
              <span className={!category ? "text-amber-800 dark:text-amber-300 font-medium" : "text-zinc-600 dark:text-zinc-400"}>All Categories</span>
            </label>
            {categories.map((c) => {
              const isSelected = category === c.slug;
              return (
                <label key={c._id} className="flex items-center gap-3 cursor-pointer text-sm transition-colors hover:text-amber-700 dark:hover:text-amber-400">
                  <input
                    type="radio"
                    name="category"
                    value={c.slug}
                    defaultChecked={isSelected}
                    onChange={handleAutoSubmit}
                    className="rounded-full text-amber-600 focus:ring-amber-500 bg-white border-zinc-300 dark:border-zinc-600 dark:bg-zinc-800"
                  />
                  <span className={isSelected ? "text-amber-800 dark:text-amber-300 font-medium" : "text-zinc-600 dark:text-zinc-400"}>{c.name}</span>
                </label>
              )
            })}
          </div>
        </div>
      )}

      <div>
        <label className="text-sm font-semibold text-zinc-900 dark:text-white mb-3 block">
          Price Range
        </label>
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-2 text-xs text-zinc-400">$</span>
            <input
              name="minPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={minPrice}
              placeholder="Min"
              className="w-full rounded-lg border border-zinc-200 bg-white pl-6 pr-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white focus:ring-1 focus:ring-amber-500 focus:border-amber-500"
            />
          </div>
          <span className="text-zinc-400">-</span>
          <div className="relative flex-1">
            <span className="absolute left-3 top-2 text-xs text-zinc-400">$</span>
            <input
              name="maxPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={maxPrice}
              placeholder="Max"
              className="w-full rounded-lg border border-zinc-200 bg-white pl-6 pr-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 dark:text-white focus:ring-1 focus:ring-amber-500 focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="text-sm font-semibold text-zinc-900 dark:text-white mb-3 block">
          Filters
        </label>
        <label className="flex items-center gap-3 cursor-pointer text-sm">
          <div className="relative flex items-center">
            <input
              type="checkbox"
              name="featured"
              value="true"
              defaultChecked={featured}
              onChange={handleAutoSubmit}
              className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-zinc-300 bg-white transition-all checked:border-amber-600 checked:bg-amber-600 dark:border-zinc-600 dark:bg-zinc-800 dark:checked:border-amber-500 dark:checked:bg-amber-500"
            />
            <svg className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
          <span className={featured ? "text-amber-800 dark:text-amber-300 font-medium" : "text-zinc-600 dark:text-zinc-400"}>Featured Only</span>
        </label>
      </div>
      
      {/* Hidden apply button for non-JS / manual submission of text inputs */}
      <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
        <button type="submit" className="w-full rounded-lg bg-zinc-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white">
          Apply Filters
        </button>
        <Link
          href="/marketplace"
          className="mt-2 block w-full text-center rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          Reset All
        </Link>
      </div>
    </form>
  );
}
