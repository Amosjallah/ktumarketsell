"use client";

import { useState } from "react";
import Image from "next/image";
import { formatImageUrl, productImageUnoptimized } from "@/lib/image-url";

export type VariantItem = {
  id: string;
  name: string;        // e.g. "Color", "Size", "Flavor", "Material", "Storage"
  value: string;       // e.g. "Crimson Red", "XL", "Vanilla", "256GB"
  price?: number | string; // Price offset e.g. 15
  colorCode?: string;  // Hex color e.g. "#EF4444"
  image?: string;      // Image URL or upload path attached to this variant option
  stock?: number | string;
};

interface VendorVariantManagerProps {
  variants: VariantItem[];
  onChange: (updated: VariantItem[]) => void;
  availableProductImages?: string[];
}

export function VendorVariantManager({
  variants,
  onChange,
  availableProductImages = [],
}: VendorVariantManagerProps) {
  const [activeImagePickerId, setActiveImagePickerId] = useState<string | null>(null);
  const [tempUrl, setTempUrl] = useState("");

  const addVariant = (presetName: string = "") => {
    const newVar: VariantItem = {
      id: Math.random().toString(36).slice(2, 10),
      name: presetName,
      value: "",
      price: "",
      colorCode: presetName === "Color" ? "#3B82F6" : undefined,
      image: "",
    };
    onChange([...variants, newVar]);
  };

  const updateVariant = (id: string, fields: Partial<VariantItem>) => {
    onChange(
      variants.map((v) => (v.id === id ? { ...v, ...fields } : v))
    );
  };

  const removeVariant = (id: string) => {
    onChange(variants.filter((v) => v.id !== id));
  };

  const handleVariantFileUpload = (id: string, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      updateVariant(id, { image: dataUrl });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/50 p-4 sm:p-5 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-200/80 pb-3 dark:border-zinc-800">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <span>Product Options & Variant Images</span>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
              {variants.length} {variants.length === 1 ? "Option" : "Options"}
            </span>
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Attach specific images to colors, sizes, or styles. When a customer picks an option, the main product view switches to that image.
          </p>
        </div>

        {/* Quick Add Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => addVariant("Color")}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <span className="h-2 w-2 rounded-full bg-gradient-to-r from-red-500 via-amber-500 to-blue-500" />
            + Color Variant
          </button>
          <button
            type="button"
            onClick={() => addVariant("Size")}
            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            + Size Variant
          </button>
          <button
            type="button"
            onClick={() => addVariant("")}
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-zinc-800 transition dark:bg-amber-600 dark:text-zinc-950"
          >
            + Custom Variant
          </button>
        </div>
      </div>

      {/* Variants List */}
      {variants.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300/80 p-6 text-center dark:border-zinc-800">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            No variants added yet. Click an option above (e.g. Color or Size) to add options with custom images.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {variants.map((v, index) => {
            const isColor = v.name.toLowerCase() === "color" || !!v.colorCode;
            const hasImage = !!v.image;

            return (
              <div
                key={v.id}
                className="group relative flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 shadow-sm transition hover:border-amber-400/80 dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Variant Index */}
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-100 text-[10px] font-bold text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                    #{index + 1}
                  </span>

                  {/* Option Group Name */}
                  <div className="w-32">
                    <label className="text-[10px] font-semibold text-zinc-400 block mb-0.5">Option Name</label>
                    <input
                      type="text"
                      placeholder="e.g. Color, Size"
                      value={v.name}
                      onChange={(e) => updateVariant(v.id, { name: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    />
                  </div>

                  {/* Option Value */}
                  <div className="flex-1 min-w-[120px]">
                    <label className="text-[10px] font-semibold text-zinc-400 block mb-0.5">Value / Choice</label>
                    <input
                      type="text"
                      placeholder="e.g. Ocean Blue, XL"
                      value={v.value}
                      onChange={(e) => updateVariant(v.id, { value: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                    />
                  </div>

                  {/* Optional Color Picker Swatch */}
                  {isColor && (
                    <div className="w-20">
                      <label className="text-[10px] font-semibold text-zinc-400 block mb-0.5">Color Code</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={v.colorCode || "#000000"}
                          onChange={(e) => updateVariant(v.id, { colorCode: e.target.value })}
                          className="h-7 w-7 rounded border-0 cursor-pointer p-0 bg-transparent"
                          title="Choose Color Swatch"
                        />
                        <span className="text-[10px] font-mono text-zinc-500 truncate">{v.colorCode || "Hex"}</span>
                      </div>
                    </div>
                  )}

                  {/* Price Override */}
                  <div className="w-28">
                    <label className="text-[10px] font-semibold text-zinc-400 block mb-0.5">Price Add (+GHS)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={v.price || ""}
                      onChange={(e) => updateVariant(v.id, { price: e.target.value })}
                      className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-bold text-amber-700 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-amber-400"
                    />
                  </div>

                  {/* Remove Button */}
                  <div className="flex items-end pb-0.5">
                    <button
                      type="button"
                      onClick={() => removeVariant(v.id)}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 transition dark:hover:bg-red-950/50"
                      title="Remove variant"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* ── Variant Image Attachment Row ── */}
                <div className="flex flex-wrap items-center gap-3 border-t border-zinc-100 pt-2.5 dark:border-zinc-800/70 text-xs">
                  <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                    Variant Image:
                  </span>

                  {/* Image Preview Thumbnail */}
                  {hasImage ? (
                    <div className="relative flex items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-zinc-900">
                      <div className="relative h-9 w-9 overflow-hidden rounded-md bg-zinc-200 dark:bg-zinc-800">
                        <Image
                          src={formatImageUrl(v.image!)}
                          alt={v.value || "Variant"}
                          fill
                          className="object-cover"
                          unoptimized={productImageUnoptimized(v.image!)}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 max-w-[140px] truncate">
                        Attached Image
                      </span>
                      <button
                        type="button"
                        onClick={() => updateVariant(v.id, { image: "" })}
                        className="rounded-full bg-zinc-200 p-1 text-zinc-600 hover:bg-red-100 hover:text-red-700 dark:bg-zinc-800 dark:text-zinc-300"
                        title="Remove attached image"
                      >
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Upload Dedicated File */}
                      <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-100 transition dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        <svg className="h-3.5 w-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <span>Upload File</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleVariantFileUpload(v.id, f);
                          }}
                        />
                      </label>

                      {/* Or paste URL toggle */}
                      <button
                        type="button"
                        onClick={() => {
                          if (activeImagePickerId === v.id) {
                            setActiveImagePickerId(null);
                          } else {
                            setActiveImagePickerId(v.id);
                            setTempUrl("");
                          }
                        }}
                        className="text-[11px] text-amber-700 hover:underline dark:text-amber-400 font-semibold"
                      >
                        {activeImagePickerId === v.id ? "Close Picker" : "+ URL or Pick Gallery"}
                      </button>
                    </div>
                  )}

                  {/* Pick Gallery / Paste URL Drawer */}
                  {activeImagePickerId === v.id && !hasImage && (
                    <div className="w-full mt-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3 dark:border-amber-900/60 dark:bg-amber-950/40">
                      <p className="text-[11px] font-bold text-amber-900 dark:text-amber-300 mb-2">
                        Select Variant Image
                      </p>

                      {/* Pick from product main gallery */}
                      {availableProductImages.length > 0 && (
                        <div className="mb-3">
                          <span className="text-[10px] text-zinc-500 block mb-1">Pick from Product Main Images:</span>
                          <div className="flex flex-wrap gap-2">
                            {availableProductImages.map((imgSrc, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => {
                                  updateVariant(v.id, { image: imgSrc });
                                  setActiveImagePickerId(null);
                                }}
                                className="group relative h-12 w-12 overflow-hidden rounded-lg border-2 border-zinc-200 hover:border-amber-500 transition dark:border-zinc-700"
                              >
                                <Image
                                  src={formatImageUrl(imgSrc)}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  unoptimized={productImageUnoptimized(imgSrc)}
                                />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Paste custom web image URL */}
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="Paste image URL (https://...)"
                          value={tempUrl}
                          onChange={(e) => setTempUrl(e.target.value)}
                          className="flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (tempUrl.trim()) {
                              updateVariant(v.id, { image: tempUrl.trim() });
                              setActiveImagePickerId(null);
                              setTempUrl("");
                            }
                          }}
                          className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white hover:bg-amber-500"
                        >
                          Attach URL
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
