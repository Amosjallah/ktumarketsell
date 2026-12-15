import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductActions } from "./product-actions";
import { ReviewSection } from "./review-section";
import { ProductGallery } from "./product-gallery";
import { ProductPrice } from "./product-price";
import { ProductViewTracker } from "@/components/product-view-tracker";
import { RecentlyViewedStrip } from "@/components/recently-viewed-strip";
import { getApiBase, getPublicOrigin } from "@/lib/api";
import { fetchApiOk } from "@/lib/server-fetch";
import { formatPrice } from "@/lib/currency";
import { FomoTimer } from "@/components/fomo-timer";
import { RelatedProducts } from "./related-products";

import { BackNavigation } from "@/components/back-navigation";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ vendorSlug: string; productSlug: string }>;
}) {
  const { vendorSlug, productSlug } = await params;
  const api = getApiBase();
  let res = await fetchApiOk(`${api}/products/${vendorSlug}/${productSlug}`, { next: { revalidate: 30 } });
  if (!res?.ok) {
    res = await fetchApiOk(`${api}/products/by-id/${productSlug}`, { next: { revalidate: 30 } });
  }
  if (!res?.ok) notFound();
  let product: {
    _id: string;
    title: string;
    price: number;
    compareAtPrice?: number | null;
    description?: string;
    stock?: number;
    images?: string[];
    variants?: { id: string; name: string; value: string; price?: number | string; image?: string }[];
    vendor?: { _id?: string; slug?: string; storeName?: string };
    category?: { name?: string; slug?: string };
    averageRating?: number;
    reviewCount?: number;
  };
  try {
    product = await res.json();
  } catch {
    notFound();
  }
  if (!product?._id || !product.title || !product.vendor?._id) notFound();
  const img = product.images?.[0];
  const src = img 
    ? (img.startsWith("http") ? img : `${getPublicOrigin()}${img}`) 
    : "/placeholder-product.svg";

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 sm:py-5">
      {/* Top Back Navigation Bar & Breadcrumb Trail */}
      <BackNavigation
        category={product.category}
        vendor={product.vendor}
        productTitle={product.title}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <ProductGallery images={product.images || []} title={product.title} />
        <div>
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">
            <Link href={`/vendor/${product.vendor?.slug}`} className="hover:underline">
              {product.vendor?.storeName}
            </Link>
          </p>
          <h1 className="font-serif mt-1 text-2xl font-semibold text-zinc-900 dark:text-white sm:text-3xl">
            {product.title}
          </h1>

          {/* Social Proof Section */}
          <div className="mt-2 mb-3 flex items-center gap-2.5">
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const rating = product.averageRating || 0;
                const isFilled = star <= Math.round(rating);
                return (
                  <svg 
                    key={star} 
                    className={`h-3.5 w-3.5 ${isFilled ? "text-amber-400" : "text-zinc-200 dark:text-zinc-700"}`} 
                    fill="currentColor" 
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                );
              })}
            </div>
            <a href="#reviews" className="text-xs font-medium text-amber-700 hover:underline dark:text-amber-400">
              {product.averageRating?.toFixed(1) || "0.0"} ({product.reviewCount || 0} reviews)
            </a>
          </div>

          <ProductPrice basePrice={Number(product.price)} compareAtPrice={product.compareAtPrice ? Number(product.compareAtPrice) : null} />
          
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <div className="mt-2 mb-1">
              <FomoTimer />
            </div>
          )}

          <p className="mt-3 text-xs sm:text-sm leading-snug text-zinc-600 dark:text-zinc-300">
            {product.description}
          </p>
          <p className="mt-2 text-xs font-medium text-zinc-500">Stock: {product.stock} available</p>
          <div className="mt-5">
            <ProductActions
              productId={product._id}
              vendorId={product.vendor._id}
              stock={product.stock ?? 0}
              variants={product.variants || []}
              basePrice={Number(product.price)}
              categoryName={product.category?.name}
            />
          </div>
        </div>
      </div>
      <ProductViewTracker
        id={product._id}
        title={product.title}
        price={Number(product.price)}
        vendorSlug={vendorSlug}
        productSlug={productSlug}
        image={product.images?.[0]}
      />
      {product.category?.slug && (
        <RelatedProducts categorySlug={product.category.slug} currentProductId={product._id} />
      )}
      <RecentlyViewedStrip excludeProductId={product._id} />
      <div id="reviews">
        <ReviewSection productId={product._id} />
      </div>
    </div>
  );
}
