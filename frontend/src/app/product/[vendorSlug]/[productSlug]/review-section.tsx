"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import Image from "next/image";
import { STOCK_IMAGES } from "@/lib/stock-images";

type Review = {
  _id: string;
  rating: number;
  comment: string;
  user: { name: string; avatar?: string };
  createdAt: string;
};

// Helper component for Star SVGs
function StarIcon({ filled, onClick, onMouseEnter, onMouseLeave, size = 5 }: { filled: boolean; onClick?: () => void; onMouseEnter?: () => void; onMouseLeave?: () => void; size?: number }) {
  return (
    <svg 
      className={`h-${size} w-${size} ${filled ? "text-amber-400" : "text-zinc-300 dark:text-zinc-700"} ${onClick ? "cursor-pointer transition-transform hover:scale-110" : ""}`} 
      fill="currentColor" 
      viewBox="0 0 20 20" 
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

export function ReviewSection({ productId }: { productId: string }) {
  const { user, token } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(() => {
    apiFetch<Review[]>(`/reviews/product/${productId}`)
      .then(setReviews)
      .catch(() => {});
  }, [productId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    try {
      await apiFetch("/reviews", {
        method: "POST",
        body: JSON.stringify({ product: productId, rating, comment }),
        token,
      });
      toast.success("Review submitted!");
      setComment("");
      setRating(5);
      load();
      // Dispatch event so product page can refresh overall rating
      window.dispatchEvent(new Event("review-added"));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit review");
    } finally {
      setLoading(false);
    }
  };

  const avgRating = reviews.length > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) : "0.0";

  return (
    <section className="mt-16 border-t border-zinc-200 pt-10 dark:border-zinc-800">
      <div className="flex flex-col lg:flex-row gap-12">
        
        {/* Left Side: Summary & Form */}
        <div className="w-full lg:w-1/3 space-y-8">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white">Customer Reviews</h2>
            <div className="mt-3 flex items-center gap-4">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon key={star} filled={star <= Math.round(Number(avgRating))} />
                ))}
              </div>
              <p className="text-sm font-medium text-zinc-900 dark:text-white">{avgRating} out of 5</p>
            </div>
            <p className="mt-1 text-sm text-zinc-500">Based on {reviews.length} review{reviews.length !== 1 ? 's' : ''}</p>
          </div>

          {user ? (
            <form onSubmit={submit} className="rounded-2xl border border-zinc-200 bg-zinc-50/50 p-6 dark:border-zinc-800 dark:bg-zinc-900/30">
              <h3 className="font-semibold text-zinc-900 dark:text-white mb-4">Write a Review</h3>
              <div className="flex gap-1 mb-4">
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon 
                    key={star} 
                    filled={star <= (hoverRating || rating)} 
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    size={6}
                  />
                ))}
              </div>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                required
                placeholder="What did you like or dislike? What is this product used for?"
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm focus:border-amber-500 focus:ring-1 focus:ring-amber-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
              <button
                type="submit"
                disabled={loading}
                className="mt-4 w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-amber-600 dark:text-neutral-950 dark:hover:bg-amber-500"
              >
                {loading ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          ) : (
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/50 p-6 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
              <h3 className="font-semibold text-zinc-900 dark:text-white mb-2">Review this product</h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">Share your thoughts with other customers</p>
              <button
                type="button"
                onClick={() => window.location.href = "/?auth=login"}
                className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 shadow-sm hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
              >
                Sign in to write a review
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Review List */}
        <div className="w-full lg:w-2/3">
          <div className="space-y-6">
            {reviews.map((r) => (
              <div key={r._id} className="border-b border-zinc-100 pb-6 dark:border-zinc-800/50 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="relative h-10 w-10 overflow-hidden rounded-full border border-zinc-200 dark:border-zinc-700">
                    <Image
                      src={r.user?.avatar || "/placeholder-product.svg"}
                      alt={r.user?.name || "User"}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-zinc-900 dark:text-white">{r.user?.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="flex">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <StarIcon key={star} filled={star <= r.rating} size={3} />
                        ))}
                      </div>
                      <span className="text-xs text-zinc-500 font-medium bg-zinc-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">Verified Purchase</span>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">{r.comment}</p>
                <p className="mt-2 text-xs text-zinc-400">
                  Reviewed on {new Date(r.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                </p>
              </div>
            ))}
            {reviews.length === 0 && (
              <div className="text-center py-12 text-zinc-500">
                <svg className="mx-auto h-12 w-12 text-zinc-300 dark:text-zinc-700 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p>No reviews yet. Be the first to review this product!</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
