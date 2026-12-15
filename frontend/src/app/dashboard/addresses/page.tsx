"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function AddressBookPage() {
  const { user, token, refresh } = useAuth();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    phone: "",
    altPhone: "",
    line1: "",
    line2: "",
    city: "Campus",
  });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.shippingName || user.name || "",
        phone: user.shippingPhone || user.phone || "",
        altPhone: user.shippingAltPhone || "",
        line1: user.shippingLine1 || "",
        line2: user.shippingLine2 || "",
        city: user.shippingCity || "Campus",
      });
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);

    try {
      await apiFetch("/auth/address", {
        method: "PUT",
        body: JSON.stringify(form),
        token,
      });
      toast.success("Default shipping address updated successfully!");
      if (refresh) refresh();
    } catch (err: any) {
      toast.error(err.message || "Failed to update address");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto py-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-zinc-900 dark:text-white">Saved Delivery Addresses</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Manage your default shipping address. This address will automatically pre-fill whenever you place an order on our platform.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 space-y-4">
        <h2 className="font-serif text-lg font-semibold text-zinc-900 dark:text-white border-b pb-3 dark:border-zinc-800">
          Default Hostel Shipping Address
        </h2>

        <div>
          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Recipient Full Name <span className="text-red-500">*</span>
          </label>
          <input
            required
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Ama Mensah"
            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Primary Mobile Phone <span className="text-red-500">*</span>
            </label>
            <input
              required
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+233 24 000 0000"
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Alternative Phone (Optional)
            </label>
            <input
              type="tel"
              value={form.altPhone}
              onChange={(e) => setForm({ ...form, altPhone: e.target.value })}
              placeholder="Backup phone number"
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Hostel Name / Campus Location <span className="text-red-500">*</span>
          </label>
          <input
            required
            type="text"
            value={form.line1}
            onChange={(e) => setForm({ ...form, line1: e.target.value })}
            placeholder="e.g. Pentagon Hostel / Unity Hall / Block C"
            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        <div>
          <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            Room / Apartment Number (Optional)
          </label>
          <input
            type="text"
            value={form.line2}
            onChange={(e) => setForm({ ...form, line2: e.target.value })}
            placeholder="e.g. Room 204, Floor 2"
            className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-amber-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-500 disabled:opacity-60 transition"
          >
            {loading ? "Saving Address..." : "Save Default Address"}
          </button>
        </div>
      </form>
    </div>
  );
}
