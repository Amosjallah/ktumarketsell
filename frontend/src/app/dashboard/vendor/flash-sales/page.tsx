"use client";

import { useAuth } from "@/context/auth-context";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function FlashSalesPage() {
  const { token } = useAuth();
  const [discount, setDiscount] = useState<string>("20");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const launchSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    
    const pct = Number(discount);
    if (isNaN(pct) || pct <= 0 || pct >= 100) {
      toast.error("Enter a valid percentage between 1 and 99");
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{ message: string; updatedCount: number }>("/vendors/flash-sale", {
        method: "POST",
        body: JSON.stringify({ discountPercentage: pct }),
        token,
      });
      toast.success(res.message);
      router.push("/dashboard/vendor");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to launch sale");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-semibold text-zinc-900 dark:text-white flex items-center gap-3">
          <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          Flash Sale Engine
        </h1>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
          Instantly trigger store-wide discounts to drive traffic and capitalize on FOMO (Fear Of Missing Out). 
          The algorithm will safely preserve your original prices while dropping the active price by your chosen percentage.
        </p>
      </div>

      <div className="rounded-3xl border border-red-200 bg-white shadow-xl shadow-red-500/5 dark:border-red-900/30 dark:bg-[#0a0a0a] overflow-hidden">
        <div className="bg-gradient-to-r from-red-600 to-orange-500 px-8 py-6 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-20"></div>
          <h2 className="text-xl font-black tracking-tight relative z-10">Launchpad</h2>
          <p className="text-sm font-medium text-red-100 relative z-10">Execute a store-wide algorithmic price drop.</p>
        </div>
        
        <form onSubmit={launchSale} className="p-8">
          <div className="mb-8">
             <label className="block text-sm font-bold text-zinc-900 dark:text-white mb-2">Discount Percentage (%)</label>
             <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
               How much do you want to slash prices by? Example: Entering '25' will reduce a $100 product to $75.
             </p>
             <div className="relative max-w-xs">
                <input
                  type="number"
                  min="1"
                  max="99"
                  value={discount}
                  onChange={(e) => setDiscount(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white pl-4 pr-12 py-4 text-2xl font-black focus:border-red-500 focus:ring-2 focus:ring-red-500/20 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white transition-all shadow-inner"
                  required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xl font-bold text-zinc-400">%</span>
             </div>
          </div>

          <div className="rounded-xl bg-amber-50 dark:bg-amber-950/20 p-5 mb-8 border border-amber-200 dark:border-amber-900/50">
            <h3 className="font-bold text-amber-900 dark:text-amber-400 flex items-center gap-2 mb-2">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              What happens next?
            </h3>
            <ul className="text-sm text-amber-800 dark:text-amber-300/80 space-y-2 list-disc pl-5">
              <li>Every active product in your catalog will be updated immediately.</li>
              <li>A massive red "FLASH SALE" badge will automatically appear on your products.</li>
              <li>A ticking 24-hour countdown timer will be injected into your product pages to create intense urgency.</li>
              <li>Your original prices will be saved safely so you can revert them later.</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-red-600 to-orange-600 py-5 text-lg font-black text-white shadow-lg shadow-red-500/30 transition-all hover:scale-[1.02] hover:shadow-red-500/50 disabled:opacity-50 disabled:hover:scale-100"
          >
            {loading ? (
              "Executing Algorithm..."
            ) : (
              <>
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.381z" clipRule="evenodd" />
                </svg>
                LAUNCH STORE-WIDE FLASH SALE
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
