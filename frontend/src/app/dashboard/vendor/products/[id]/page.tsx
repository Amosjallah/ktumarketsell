"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, apiForm, getPublicOrigin } from "@/lib/api";
import { formatImageUrl, productImageUnoptimized } from "@/lib/image-url";
import { toast } from "sonner";
import { VendorVariantManager, VariantItem } from "@/components/vendor-variant-manager";

type Product = {
  _id: string;
  title: string;
  price: number;
  stock: number;
  active: boolean;
  description: string;
  images?: string[];
  variants?: VariantItem[];
  category?: { _id: string; name?: string };
};

export default function VendorEditProductPage() {
  const params = useParams();
  const id = String(params.id || "");
  const { token } = useAuth();
  const router = useRouter();
  const base = getPublicOrigin();

  const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [active, setActive] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [variants, setVariants] = useState<VariantItem[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    if (!token || !id) return;
    apiFetch<Product>(`/products/by-id/${encodeURIComponent(id)}`, { token })
      .then((p) => {
        setTitle(p.title);
        setPrice(String(p.price));
        setStock(String(p.stock));
        setCategory(p.category?._id || "");
        setDescription(p.description || "");
        setActive(!!p.active);
        setImages(p.images || []);
        setVariants(p.variants || []);
      })
      .catch(() => toast.error("Could not load product details"));
  }, [token, id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ _id: string; name: string }[]>("/categories", { token }).then(setCategories).catch(() => {});
  }, [token]);

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmitting(true);
    try {
      await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: title.trim(),
          price: Number(price),
          stock: Number(stock),
          category,
          description,
          active,
          variants,
        }),
        token,
      });
      toast.success("Product & options updated successfully");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update product");
    } finally {
      setSubmitting(false);
    }
  };

  const uploadNewImages = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !files.length) {
      toast.error("Please select at least one image file");
      return;
    }
    const fd = new FormData();
    files.forEach((f) => fd.append("images", f));
    try {
      await apiForm(`/products/${encodeURIComponent(id)}`, fd, token, { method: "PATCH" });
      toast.success("New images added to gallery");
      setFiles([]);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload images");
    }
  };

  const [newImageUrl, setNewImageUrl] = useState("");

  const removeGalleryImage = async (indexToRemove: number) => {
    if (!token) return;
    const updatedImages = images.filter((_, i) => i !== indexToRemove);
    setImages(updatedImages);
    try {
      await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ images: updatedImages }),
        token,
      });
      toast.success("Photo removed from gallery");
    } catch (err) {
      toast.error("Failed to update product images");
    }
  };

  const makeCoverPhoto = async (indexToCover: number) => {
    if (!token || indexToCover === 0) return;
    const selected = images[indexToCover];
    const remaining = images.filter((_, i) => i !== indexToCover);
    const updatedImages = [selected, ...remaining];
    setImages(updatedImages);
    try {
      await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ images: updatedImages }),
        token,
      });
      toast.success("Set as main cover photo");
    } catch (err) {
      toast.error("Failed to re-order images");
    }
  };

  const addImageUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !newImageUrl.trim()) return;
    const url = newImageUrl.trim();
    const updatedImages = [...images, url].slice(0, 10);
    setImages(updatedImages);
    setNewImageUrl("");
    try {
      await apiFetch(`/products/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ images: updatedImages }),
        token,
      });
      toast.success("Image URL added to gallery");
    } catch (err) {
      toast.error("Failed to add image URL");
    }
  };

  return (
    <div className="max-w-4xl space-y-8 pb-16">
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/vendor/products"
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline dark:text-amber-400"
        >
          ← Back to All Products
        </Link>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/80 dark:text-amber-300">
          ID: {id}
        </span>
      </div>

      <div>
        <h1 className="font-serif text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Edit Merchandise & Options
        </h1>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Update product details, add or remove gallery photos, and attach specific images to product options.
        </p>
      </div>

      {/* Main Details Form */}
      <form onSubmit={saveProduct} className="space-y-6 rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">Product Information</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
              Title / Name
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Price (GHS)
              </label>
              <input
                required
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Stock Quantity
              </label>
              <input
                type="number"
                min="0"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
              Category Department
            </label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            >
              <option value="">Category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
              Visibility Status
            </label>
            <label className="flex items-center gap-2 mt-2 cursor-pointer text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-300 text-amber-600 focus:ring-amber-500"
              />
              <span>Active (Visible in live shop catalog)</span>
            </label>
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        {/* ── Advanced Variant Manager ── */}
        <VendorVariantManager
          variants={variants}
          onChange={setVariants}
          availableProductImages={images}
        />

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-zinc-900 px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-amber-600 transition disabled:opacity-50 dark:bg-amber-600 dark:text-zinc-950 dark:hover:bg-amber-500"
          >
            {submitting ? "Saving Changes…" : "Save Product & Variant Changes"}
          </button>
        </div>
      </form>

      {/* Main Gallery Management */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">Product Gallery Photos</h2>
          <p className="text-xs text-zinc-500">Photos uploaded here can also be attached to specific options (colors/sizes) above.</p>
        </div>

        {/* Gallery Thumbnails List */}
        <div className="mt-4 flex flex-wrap gap-3.5">
          {images.map((src, i) => (
            <div
              key={src || i}
              className="group relative h-28 w-28 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 shadow-sm transition-all hover:shadow-md dark:border-zinc-800 dark:bg-zinc-800"
            >
              <Image
                src={formatImageUrl(src)}
                alt=""
                fill
                className="object-cover transition-transform duration-200 group-hover:scale-105"
                unoptimized={productImageUnoptimized(src)}
              />

              {/* Delete Button Badge */}
              <button
                type="button"
                onClick={() => removeGalleryImage(i)}
                className="absolute top-1 right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-red-600 text-white shadow-md hover:bg-red-700 transition"
                title="Remove photo from gallery"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              {/* Number / Cover Badge */}
              <span className="absolute bottom-1 left-1 z-10 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                {i === 0 ? "★ Cover (#1)" : `#${i + 1}`}
              </span>

              {/* Hover Set Main Cover Action */}
              {i > 0 && (
                <div className="absolute inset-0 z-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => makeCoverPhoto(i)}
                    className="rounded-lg bg-amber-500 px-2 py-1 text-[10px] font-bold text-zinc-950 shadow hover:bg-amber-400"
                  >
                    ★ Make Main
                  </button>
                </div>
              )}
            </div>
          ))}
          {images.length === 0 && (
            <p className="text-xs text-zinc-500 italic py-4">No gallery images uploaded yet. Upload or paste an image URL below.</p>
          )}
        </div>

        {/* Upload File Photos Form */}
        <form onSubmit={uploadNewImages} className="mt-6 flex flex-wrap items-end gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex-1 min-w-[220px]">
            <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
              Upload Main Product Photos (Multi-select)
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              className="w-full text-xs text-zinc-500 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-100 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-200 dark:file:bg-amber-950/70 dark:file:text-amber-300"
            />
          </div>
          <button
            type="submit"
            disabled={!files.length}
            className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition disabled:opacity-50"
          >
            Upload Selected Photos
          </button>
        </form>

        {/* Add External Image URL Form */}
        <form onSubmit={addImageUrl} className="mt-4 flex flex-wrap items-end gap-3 pt-3 border-t border-zinc-100 dark:border-zinc-800">
          <div className="flex-1 min-w-[220px]">
            <label className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block mb-1">
              Add External Image URL
            </label>
            <input
              type="url"
              placeholder="https://images.unsplash.com/... or image web link"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={!newImageUrl.trim()}
            className="rounded-xl border border-zinc-300 bg-white px-4 py-1.5 text-xs font-bold text-zinc-800 hover:bg-zinc-50 transition disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            + Add Image URL
          </button>
        </form>
      </section>
    </div>
  );
}
