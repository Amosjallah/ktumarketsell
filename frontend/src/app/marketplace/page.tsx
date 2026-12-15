import Link from "next/link";
import Image from "next/image";
import { ProductCard } from "@/components/product-card";
import { RecentlyViewedStrip } from "@/components/recently-viewed-strip";
import { MarketplaceFilters } from "@/components/marketplace-filters";
import { SITE_NAME_SHORT } from "@/lib/site";
import { getApiBase } from "@/lib/api";
import { fetchApiOk } from "@/lib/server-fetch";
import { STOCK_IMAGES } from "@/lib/stock-images";

type Category = { _id: string; name: string; slug: string };
type Pagination = { total: number; page: number; limit: number; pages: number };

function pickString(sp: Record<string, string | string[] | undefined>, key: string): string {
  const v = sp[key];
  return typeof v === "string" ? v : "";
}

function buildMarketplaceQuery(
  base: {
    q?: string;
    category?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
    featured?: string;
    page?: string;
  },
  overrides: Partial<typeof base> = {}
) {
  const m = { ...base, ...overrides };
  const qs = new URLSearchParams();
  if (m.q?.trim()) qs.set("q", m.q.trim());
  if (m.category?.trim()) qs.set("category", m.category.trim());
  if (m.sort?.trim()) qs.set("sort", m.sort.trim());
  if (m.minPrice?.trim()) qs.set("minPrice", m.minPrice.trim());
  if (m.maxPrice?.trim()) qs.set("maxPrice", m.maxPrice.trim());
  if (m.featured === "true") qs.set("featured", "true");
  if (m.page && m.page !== "1") qs.set("page", m.page);
  return qs.toString();
}

export default async function MarketplacePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const api = getApiBase();
  const sp = await searchParams;
  const q = pickString(sp, "q");
  const category = pickString(sp, "category");
  const sort = pickString(sp, "sort") || "newest";
  const minPrice = pickString(sp, "minPrice");
  const maxPrice = pickString(sp, "maxPrice");
  const featured = pickString(sp, "featured") === "true";
  const pageRaw = pickString(sp, "page");
  const page = Math.max(1, parseInt(pageRaw || "1", 10) || 1);

  const baseParams = { q, category, sort, minPrice, maxPrice, featured: featured ? "true" : "", page: String(page) };

  const qs = new URLSearchParams();
  if (q) qs.set("q", q);
  if (category) qs.set("category", category);
  qs.set("sort", sort);
  if (minPrice) qs.set("minPrice", minPrice);
  if (maxPrice) qs.set("maxPrice", maxPrice);
  if (featured) qs.set("featured", "true");
  qs.set("page", String(page));
  qs.set("limit", "1000");

  const [productsRes, catRes] = await Promise.all([
    fetchApiOk(`${api}/products?${qs.toString()}`, { next: { revalidate: 15 } }),
    fetchApiOk(`${api}/categories`, { next: { revalidate: 60 } }),
  ]);

  let products: never[] = [];
  let pagination: Pagination = { total: 0, page: 1, limit: 1000, pages: 0 };
  if (productsRes?.ok) {
    try {
      const data = (await productsRes.json()) as {
        products?: unknown;
        pagination?: Partial<Pagination>;
      };
      products = (Array.isArray(data.products) ? data.products : []) as never[];
      if (data.pagination && typeof data.pagination === "object") {
        pagination = {
          total: Number(data.pagination.total) || 0,
          page: Number(data.pagination.page) || page,
          limit: Number(data.pagination.limit) || 1000,
          pages: Number(data.pagination.pages) || 0,
        };
      }
    } catch {
      products = [];
    }
  }

  let categories: Category[] = [];
  if (catRes?.ok) {
    try {
      const raw = await catRes.json();
      categories = Array.isArray(raw) ? raw : [];
    } catch {
      categories = [];
    }
  }

  const sortLinks = [
    ["newest", "Newest"],
    ["price_asc", "Price: low to high"],
    ["price_desc", "Price: high to low"],
    ["rating", "Top rated"],
  ] as const;

  const filterPreserver = {
    q,
    category,
    minPrice,
    maxPrice,
    featured: featured ? "true" : "",
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:py-7">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 space-y-5 lg:w-56">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-white">Sort</p>
            <ul className="mt-2 space-y-1 text-xs">
              {sortLinks.map(([value, label]) => (
                <li key={value}>
                  <Link
                    className={
                      sort === value
                        ? "font-semibold text-amber-800 dark:text-amber-300"
                        : "text-zinc-600 hover:text-amber-700 hover:underline dark:text-zinc-400 dark:hover:text-amber-400"
                    }
                    href={`/marketplace?${buildMarketplaceQuery({ ...filterPreserver, sort: value, page: "" })}`}
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 mt-4 border-t border-zinc-200 dark:border-zinc-800">
            <MarketplaceFilters
              q={q}
              category={category}
              sort={sort}
              minPrice={minPrice}
              maxPrice={maxPrice}
              featured={featured}
              categories={categories}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white sm:text-3xl">Marketplace</h1>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            {q ? `Results for “${q}”` : `Browse products from approved vendors on ${SITE_NAME_SHORT}.`}{" "}
            <Link href="/shops" className="font-medium text-amber-700 hover:underline dark:text-amber-400">
              View all shops →
            </Link>
          </p>

          {pagination.total > 0 && (
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Showing {(pagination.page - 1) * pagination.limit + 1}–
              {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} products
            </p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
            {products.map((p: never) => (
              <ProductCard key={(p as { _id: string })._id} product={p as never} />
            ))}
          </div>

          {pagination.pages > 1 && (
            <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
              {pagination.page > 1 && (
                <Link
                  href={`/marketplace?${buildMarketplaceQuery({ ...baseParams, page: String(pagination.page - 1) })}`}
                  className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Previous
                </Link>
              )}
              <span className="px-3 text-sm text-zinc-500">
                Page {pagination.page} of {pagination.pages}
              </span>
              {pagination.page < pagination.pages && (
                <Link
                  href={`/marketplace?${buildMarketplaceQuery({ ...baseParams, page: String(pagination.page + 1) })}`}
                  className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  Next
                </Link>
              )}
            </nav>
          )}

          {products.length === 0 && (
            <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/80 p-8 text-center dark:border-zinc-700 dark:bg-zinc-900/40">
              <div className="relative h-40 w-full max-w-md overflow-hidden rounded-xl">
                <Image
                  src={STOCK_IMAGES.marketplaceEmpty}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width: 448px) 100vw, 448px"
                  unoptimized
                />
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">No products match your filters.</p>
              <Link href="/marketplace" className="text-sm font-semibold text-amber-700 hover:underline dark:text-amber-400">
                Clear filters
              </Link>
            </div>
          )}

          <RecentlyViewedStrip />
        </div>
      </div>
    </div>
  );
}
