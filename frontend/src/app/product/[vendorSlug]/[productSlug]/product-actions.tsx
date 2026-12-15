"use client";

import { useAuth } from "@/context/auth-context";
import { apiFetch, getPublicOrigin } from "@/lib/api";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import { formatImageUrl, productImageUnoptimized } from "@/lib/image-url";
import { formatPrice } from "@/lib/currency";

export function ProductActions({
  productId,
  vendorId,
  stock,
  variants,
  basePrice,
  categoryName,
}: {
  productId: string;
  vendorId: string;
  stock: number;
  variants?: { id: string; name: string; value: string; price?: number | string; image?: string; colorCode?: string }[];
  basePrice: number;
  categoryName?: string;
}) {
  const { user, token } = useAuth();
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>(() => {
    if (!variants) return {};
    const initial: Record<string, string> = {};
    const groups = Array.from(new Set(variants.map(v => v.name)));
    groups.forEach(g => {
      const first = variants.find(v => v.name === g);
      if (first) initial[g] = first.id;
    });
    return initial;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (variants && Object.keys(selectedVariants).length > 0) {
      let totalAddition = 0;
      Object.values(selectedVariants).forEach(id => {
        const variant = variants.find(x => x.id === id);
        if (variant) totalAddition += (Number(variant.price) || 0);
      });
      // Small delay to ensure ProductPrice component has mounted and attached its listener
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("variant-price", { detail: totalAddition }));
      }, 50);
    }
  }, [variants]);

  const addCart = async () => {
    const requiredGroups = variants ? Array.from(new Set(variants.map(v => v.name))) : [];
    if (requiredGroups.length > 0 && Object.keys(selectedVariants).length < requiredGroups.length) {
      toast.error("Please select all variant options");
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, variantId: Object.values(selectedVariants).join(',') || undefined, quantity: qty }),
        token,
      });
      toast.success("Added to cart");
      window.dispatchEvent(new Event("cart-updated"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add");
    } finally {
      setLoading(false);
    }
  };

  const addWishlist = async () => {
    if (!user) {
      router.push("/?auth=login");
      return;
    }
    try {
      await apiFetch(`/wishlist/${productId}`, { method: "POST", token });
      toast.success("Saved to wishlist");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  const isApparel = categoryName && (categoryName.toLowerCase().includes("clothing") || categoryName.toLowerCase().includes("apparel") || categoryName.toLowerCase().includes("fashion") || categoryName.toLowerCase().includes("shoes"));

  return (
    <div className="flex flex-col gap-6">
      {isApparel && (
        <div className="flex justify-end -mb-4 relative z-10">
          <button 
            type="button" 
            onClick={() => setShowSizeGuide(true)}
            className="flex items-center gap-1.5 text-sm font-medium text-amber-600 hover:text-amber-700 dark:text-amber-400 hover:underline transition-all"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Size Guide
          </button>
        </div>
      )}
      
      {variants && variants.length > 0 && (
        <div className="flex flex-col gap-5">
          {Array.from(new Set(variants.map(v => v.name))).map((variantName) => (
            <div key={variantName}>
              <label className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-2 block">{variantName}:</label>
              <div className="flex flex-wrap gap-3">
                {variants.filter(v => v.name === variantName).map((v) => {
                  const isSelected = selectedVariants[variantName] === v.id;
                  const hasImage = !!v.image;
                  const hasColor = !!v.colorCode;

                  let currentOtherAddition = 0;
                  Object.keys(selectedVariants).forEach(key => {
                    if (key !== variantName) {
                      const selectedId = selectedVariants[key];
                      const variantItem = variants?.find(x => x.id === selectedId);
                      if (variantItem) currentOtherAddition += (Number(variantItem.price) || 0);
                    }
                  });
                  const optionTotal = basePrice + currentOtherAddition + (Number(v.price) || 0);

                  return (
                    <button
                      key={v.id}
                      onClick={() => {
                        const newSelected = { ...selectedVariants, [variantName]: v.id };
                        setSelectedVariants(newSelected);
                        
                        let totalAddition = 0;
                        Object.values(newSelected).forEach(id => {
                          const variant = variants?.find(x => x.id === id);
                          if (variant) {
                            totalAddition += (Number(variant.price) || 0);
                          }
                        });

                        if (v.image) {
                          window.dispatchEvent(new CustomEvent("variant-image", { detail: v.image }));
                        }
                        window.dispatchEvent(new CustomEvent("variant-price", { detail: totalAddition }));
                      }}
                      title={`${v.value} - ${formatPrice(optionTotal)}`}
                      className={`relative flex items-center justify-center transition-all overflow-hidden ${
                        hasImage 
                          ? `h-14 w-14 rounded-md border-2 ${isSelected ? "border-amber-600 ring-2 ring-amber-600/30 scale-105" : "border-zinc-200 dark:border-zinc-700 hover:border-amber-400"}`
                          : hasColor
                          ? `h-8 w-8 rounded-full border-2 ${isSelected ? "border-amber-600 ring-2 ring-amber-600/30 scale-110" : "border-transparent ring-1 ring-zinc-200 dark:ring-zinc-700 hover:scale-105"}`
                          : `rounded-lg border px-4 py-2 text-sm font-medium ${isSelected ? "border-amber-600 bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-100" : "border-zinc-200 text-zinc-700 hover:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600"}`
                      }`}
                      style={hasColor ? { backgroundColor: v.colorCode } : {}}
                    >
                      {hasImage && (
                        <Image
                          src={formatImageUrl(v.image!)}
                          alt={v.value}
                          fill
                          className="object-cover"
                          unoptimized={productImageUnoptimized(v.image!)}
                        />
                      )}
                      {!hasImage && !hasColor && (
                        <div className="flex flex-col items-center leading-tight">
                          <span>{v.value}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div>
          <label className="text-xs font-medium text-zinc-500 mb-1 block">Quantity</label>
          <input
            type="number"
            min={1}
            max={Math.max(1, stock)}
            value={qty}
            onChange={(e) => {
              const newQty = Math.max(1, Math.min(stock, Number(e.target.value)));
              setQty(newQty);
              window.dispatchEvent(new CustomEvent("quantity-changed", { detail: newQty }));
            }}
            className="w-24 rounded-lg border border-zinc-200 px-3 py-2.5 text-sm dark:border-zinc-700 dark:bg-zinc-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>
        <div className="flex flex-1 flex-wrap gap-3">
          <button
            type="button"
            disabled={loading || stock < 1}
            onClick={addCart}
            className="flex-1 rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-md disabled:opacity-50 dark:bg-amber-600 dark:text-neutral-950 hover:bg-orange-600 transition-colors"
          >
            {loading ? "Adding..." : stock < 1 ? "Out of stock" : "-31% now! Add to cart!"}
          </button>
          <button
            type="button"
            onClick={addWishlist}
            className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
          >
            Wishlist
          </button>
          <button
            type="button"
            onClick={() => router.push(`/dashboard/messages?vendor=${vendorId}`)}
            className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm dark:bg-zinc-100 dark:text-zinc-900 hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Chat
          </button>
        </div>
      </div>
      
      <div className="flex flex-col gap-2 mt-2 pt-4 border-t border-zinc-100 dark:border-zinc-800 text-xs text-zinc-500">
        <div className="flex items-center gap-1.5 text-green-600 dark:text-green-500 font-medium">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
          Free shipping on all orders
        </div>
        <div className="flex items-center gap-1.5 font-medium mt-1">
          <svg className="w-4 h-4 text-green-600 dark:text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"></path></svg>
          Why choose KTU E-Market?
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2 ml-1 text-zinc-400">
           <span className="flex items-center gap-1"><svg className="w-3 h-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg> Safe payments</span>
           <span className="flex items-center gap-1"><svg className="w-3 h-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg> Delivery guarantee</span>
           <span className="flex items-center gap-1"><svg className="w-3 h-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg> Return if damaged</span>
        </div>
      </div>

      {showSizeGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowSizeGuide(false)} />
          <div className="relative w-full max-w-4xl rounded-2xl bg-white p-6 sm:p-8 shadow-2xl dark:bg-zinc-900 overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <button 
              onClick={() => setShowSizeGuide(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors z-10"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
            
            <div className="mb-6">
              <h3 className="font-serif text-2xl font-semibold text-zinc-900 dark:text-white mb-2">Detailed Size Guide</h3>
              <p className="text-sm text-zinc-500">Find your perfect fit. Compare international sizing and body measurements below.</p>
            </div>
            
            <div className="flex flex-col md:flex-row gap-8 overflow-y-auto pr-2 custom-scrollbar">
              {/* Image Column */}
              <div className="w-full md:w-1/3 flex-shrink-0">
                <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                  <Image 
                    src="/images/size_chart.png" 
                    alt="How to measure size chart" 
                    fill 
                    className="object-cover"
                    unoptimized
                  />
                </div>
                <div className="mt-4 text-xs text-zinc-500 dark:text-zinc-400 space-y-2">
                  <p><strong className="text-zinc-700 dark:text-zinc-300">Chest:</strong> Measure around the fullest part of your chest, keeping the tape horizontal.</p>
                  <p><strong className="text-zinc-700 dark:text-zinc-300">Waist:</strong> Measure around the narrowest part (typically where your body bends side to side).</p>
                  <p><strong className="text-zinc-700 dark:text-zinc-300">Hips:</strong> Measure around the fullest part of your hips.</p>
                </div>
              </div>

              {/* Table Column */}
              <div className="flex-1 overflow-x-auto">
                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden mb-6">
                  <div className="bg-amber-50 dark:bg-amber-900/20 px-4 py-2 border-b border-zinc-200 dark:border-zinc-800">
                    <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-500">Tops & Outerwear (Inches)</h4>
                  </div>
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300">
                      <tr>
                        <th className="px-4 py-3 font-medium">Size</th>
                        <th className="px-4 py-3 font-medium">US/UK</th>
                        <th className="px-4 py-3 font-medium">EU</th>
                        <th className="px-4 py-3 font-medium">Chest</th>
                        <th className="px-4 py-3 font-medium">Waist</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-600 dark:text-zinc-400">
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">XS</td><td className="px-4 py-3">34</td><td className="px-4 py-3">44</td><td className="px-4 py-3">34-36&quot;</td><td className="px-4 py-3">28-30&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">S</td><td className="px-4 py-3">36</td><td className="px-4 py-3">46</td><td className="px-4 py-3">36-38&quot;</td><td className="px-4 py-3">30-32&quot;</td></tr>
                      <tr className="bg-zinc-50/50 dark:bg-zinc-800/20"><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">M</td><td className="px-4 py-3">38</td><td className="px-4 py-3">48</td><td className="px-4 py-3">38-40&quot;</td><td className="px-4 py-3">32-34&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">L</td><td className="px-4 py-3">40</td><td className="px-4 py-3">50</td><td className="px-4 py-3">40-42&quot;</td><td className="px-4 py-3">34-36&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">XL</td><td className="px-4 py-3">42</td><td className="px-4 py-3">52</td><td className="px-4 py-3">42-44&quot;</td><td className="px-4 py-3">36-38&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">XXL</td><td className="px-4 py-3">44</td><td className="px-4 py-3">54</td><td className="px-4 py-3">44-46&quot;</td><td className="px-4 py-3">38-40&quot;</td></tr>
                    </tbody>
                  </table>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                  <div className="bg-amber-50 dark:bg-amber-900/20 px-4 py-2 border-b border-zinc-200 dark:border-zinc-800">
                    <h4 className="text-sm font-semibold text-amber-900 dark:text-amber-500">Bottoms & Pants (Inches)</h4>
                  </div>
                  <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead className="bg-zinc-50 dark:bg-zinc-800/50 text-zinc-700 dark:text-zinc-300">
                      <tr>
                        <th className="px-4 py-3 font-medium">Waist Size</th>
                        <th className="px-4 py-3 font-medium">US</th>
                        <th className="px-4 py-3 font-medium">EU</th>
                        <th className="px-4 py-3 font-medium">Hip</th>
                        <th className="px-4 py-3 font-medium">Inseam (Regular)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800 text-zinc-600 dark:text-zinc-400">
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">28</td><td className="px-4 py-3">28</td><td className="px-4 py-3">44</td><td className="px-4 py-3">34&quot;</td><td className="px-4 py-3">30-32&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">30</td><td className="px-4 py-3">30</td><td className="px-4 py-3">46</td><td className="px-4 py-3">36&quot;</td><td className="px-4 py-3">30-32&quot;</td></tr>
                      <tr className="bg-zinc-50/50 dark:bg-zinc-800/20"><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">32</td><td className="px-4 py-3">32</td><td className="px-4 py-3">48</td><td className="px-4 py-3">38&quot;</td><td className="px-4 py-3">32-34&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">34</td><td className="px-4 py-3">34</td><td className="px-4 py-3">50</td><td className="px-4 py-3">40&quot;</td><td className="px-4 py-3">32-34&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">36</td><td className="px-4 py-3">36</td><td className="px-4 py-3">52</td><td className="px-4 py-3">42&quot;</td><td className="px-4 py-3">34&quot;</td></tr>
                      <tr><td className="px-4 py-3 font-medium text-zinc-900 dark:text-white">38</td><td className="px-4 py-3">38</td><td className="px-4 py-3">54</td><td className="px-4 py-3">44&quot;</td><td className="px-4 py-3">34&quot;</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            
          </div>
        </div>
      )}

    </div>
  );
}
