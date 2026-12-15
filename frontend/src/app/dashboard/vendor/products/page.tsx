"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiFetch, apiForm, getPublicOrigin } from "@/lib/api";
import { productImageUnoptimized } from "@/lib/image-url";
import { toast } from "sonner";
import { formatPrice } from "@/lib/currency";
import { VendorVariantManager, VariantItem } from "@/components/vendor-variant-manager";

type Product = {
  _id: string;
  title: string;
  price: number;
  stock: number;
  active: boolean;
  slug: string;
  images?: string[];
  variants?: VariantItem[];
  category?: { name?: string };
};

export default function VendorProductsPage() {
  const { token } = useAuth();
  const origin = getPublicOrigin();
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");
  const [activeFilter, setActiveFilter] = useState<string>("");
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
  
  // New Product Form State
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("10");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [variants, setVariants] = useState<VariantItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (activeFilter === "true" || activeFilter === "false") params.set("active", activeFilter);
    const qs = params.toString();
    apiFetch<{ products: Product[] }>(`/products/mine${qs ? `?${qs}` : ""}`, { token })
      .then((r) => setProducts(r.products || []))
      .catch(() => setProducts([]));
  }, [token, q, activeFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!token) return;
    apiFetch<{ _id: string; name: string }[]>("/categories", { token }).then(setCategories).catch(() => {});
  }, [token]);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (!selectedFiles.length) return;
    
    const newFiles = [...files, ...selectedFiles].slice(0, 10);
    setFiles(newFiles);

    // Build preview URLs
    const previews = newFiles.map((f) => URL.createObjectURL(f));
    setFilePreviews(previews);
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    setFilePreviews(newFiles.map((f) => URL.createObjectURL(f)));
  };

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price || !category) {
      toast.error("Please fill in title, price, and category");
      return;
    }
    setSubmitting(true);
    const form = new FormData();
    form.append("title", title.trim());
    form.append("price", price);
    form.append("category", category);
    form.append("stock", stock);
    form.append("description", description);
    form.append("variants", JSON.stringify(variants));
    
    files.forEach((f) => {
      form.append("images", f);
    });

    try {
      await apiForm("/products", form, token);
      toast.success("Product created with variants & images!");
      setTitle("");
      setPrice("");
      setDescription("");
      setStock("10");
      setFiles([]);
      setFilePreviews([]);
      setVariants([]);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this product permanently?")) return;
    try {
      await apiFetch(`/products/${id}`, { method: "DELETE", token });
      toast.success("Product deleted");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    }
  };

  return (
    <div className="space-y-8 pb-16">
      <div>
        <h1 className="font-serif text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Store Products & Inventory
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          Manage product listings, upload high-res images, and attach specific images to product options (Color, Size, Style).
        </p>
      </div>

      {/* ── Add New Product Card ── */}
      <section className="rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-100 pb-3 dark:border-zinc-800">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">Add New Merchandise</h2>
          <p className="text-xs text-zinc-500">Create a single item or a multi-option product with variant-specific images.</p>
        </div>

        <form onSubmit={addProduct} className="mt-5 space-y-5">
          {/* Main Info Row */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Product Title <span className="text-red-500">*</span>
              </label>
              <input
                required
                placeholder="e.g. Handmade Ghanaian Kente Unisex Hoodie"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Price (GHS) <span className="text-red-500">*</span>
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="e.g. 150.00"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                  Total Stock <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="10"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 py-2 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              >
                <option value="">Select Category Department</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Multi-Image File Upload */}
            <div>
              <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
                Main Product Images (Multi-select)
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilesChange}
                className="w-full text-xs text-zinc-500 file:mr-3 file:rounded-lg file:border-0 file:bg-amber-100 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-amber-800 hover:file:bg-amber-200 dark:file:bg-amber-950/70 dark:file:text-amber-300"
              />
              <p className="mt-1 text-[10px] text-zinc-400">You can upload up to 10 photos at once.</p>
            </div>
          </div>

          {/* Image Previews Strip */}
          {filePreviews.length > 0 && (
            <div>
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1.5">
                Uploaded Image Gallery Previews:
              </span>
              <div className="flex flex-wrap gap-2.5">
                {filePreviews.map((url, i) => (
                  <div
                    key={i}
                    className="group relative h-16 w-16 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800 shadow-sm"
                  >
                    <Image src={url} alt={`Upload ${i}`} fill className="object-cover" unoptimized />
                    <span className="absolute bottom-0.5 left-0.5 rounded bg-black/60 px-1 py-0.2 text-[9px] font-bold text-white">
                      #{i + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      className="absolute top-0.5 right-0.5 rounded-full bg-red-600 p-0.5 text-white opacity-90 transition hover:scale-110"
                      title="Remove image"
                    >
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">
              Description
            </label>
            <textarea
              placeholder="Describe features, material, size, care instructions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-xs sm:text-sm text-zinc-900 focus:border-amber-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>

          {/* ── Advanced Variant Manager with Image Attachments ── */}
          <VendorVariantManager
            variants={variants}
            onChange={setVariants}
            availableProductImages={filePreviews}
          />

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto rounded-xl bg-zinc-900 px-6 py-3 text-xs font-bold uppercase tracking-wider text-white shadow-md hover:bg-amber-600 transition disabled:opacity-50 dark:bg-amber-600 dark:text-zinc-950 dark:hover:bg-amber-500"
            >
              {submitting ? "Publishing Product…" : "Publish Product Listing"}
            </button>
          </div>
        </form>
      </section>

      {/* ── Existing Products Inventory Table ── */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">Active Product Inventory</h2>
            <p className="text-xs text-zinc-500">View and edit your store listings.</p>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search product title..."
              className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            />
            <select
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            >
              <option value="">All Statuses</option>
              <option value="true">Active Only</option>
              <option value="false">Inactive Only</option>
            </select>
            <button
              type="button"
              onClick={() => load()}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 transition dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
            >
              Filter
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/80 text-[11px] font-bold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-800/50">
                  <th className="px-4 py-3 w-16">Preview</th>
                  <th className="px-4 py-3">Product Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Options / Variants</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                {products.map((p) => {
                  const img = p.images?.[0];
                  const thumb = img ? (img.startsWith("http") ? img : `${origin}${img}`) : "/placeholder-product.svg";
                  const varCount = p.variants?.length || 0;
                  const varWithImages = p.variants?.filter((v) => !!v.image).length || 0;

                  return (
                    <tr key={p._id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-800/40 transition">
                      <td className="px-4 py-3">
                        <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200/80 dark:border-zinc-700">
                          <Image
                            src={thumb}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="48px"
                            unoptimized={productImageUnoptimized(thumb)}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-semibold text-zinc-900 dark:text-white">
                        {p.title}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">
                        {p.category?.name || "General"}
                      </td>
                      <td className="px-4 py-3 font-bold text-amber-700 dark:text-amber-400">
                        {formatPrice(p.price)}
                      </td>
                      <td className="px-4 py-3">
                        {varCount > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            {varCount} option{varCount > 1 ? "s" : ""} ({varWithImages} with image)
                          </span>
                        ) : (
                          <span className="text-[10px] text-zinc-400">Single item</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {p.stock > 0 ? (
                          <span className="text-emerald-700 dark:text-emerald-400">{p.stock} in stock</span>
                        ) : (
                          <span className="text-red-600 font-bold">Out of stock</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${p.active ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300" : "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400"}`}>
                          {p.active ? "Active" : "Hidden"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-3">
                          <Link
                            href={`/dashboard/vendor/products/${p._id}`}
                            className="font-bold text-amber-700 hover:underline dark:text-amber-400"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            onClick={() => remove(p._id)}
                            className="font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {products.length === 0 && (
            <p className="px-4 py-12 text-center text-xs text-zinc-500">No merchandise matching your query.</p>
          )}
        </div>
      </section>
    </div>
  );
}
