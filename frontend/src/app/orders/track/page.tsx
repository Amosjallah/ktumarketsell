"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/currency";
import Link from "next/link";
import { OrderStatusTimeline } from "@/components/order-status-timeline";

type OrderItem = {
  id: string;
  title: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  variantName?: string;
};

type Suborder = {
  id: string;
  vendorId: string;
  vendorName?: string;
  storeName?: string;
  status: string;
  subtotal: number;
  items: OrderItem[];
};

type PublicOrder = {
  id: string;
  orderNumber: string;
  status: string;
  createdAt: string;
  total: number;
  subtotal: number;
  shippingTotal: number;
  discountTotal: number;
  currency: string;
  paymentProvider?: string;
  shippingName?: string;
  shippingPhone?: string;
  shippingLine1?: string;
  shippingLine2?: string;
  guestEmail?: string;
  suborders: Suborder[];
};

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("order") || searchParams.get("id") || "";

  const [orderNumber, setOrderNumber] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<PublicOrder | null>(null);

  const handleSearch = async (queryToSearch?: string) => {
    const q = (queryToSearch || orderNumber).trim();
    if (!q) return;

    setLoading(true);
    setError(null);
    setOrder(null);

    try {
      const res = await apiFetch<{ order: PublicOrder }>(`/orders/public/${encodeURIComponent(q)}`);
      if (res?.order) {
        setOrder(res.order);
        router.replace(`/orders/track?order=${encodeURIComponent(q)}`, { scroll: false });
      } else {
        setError("Order not found. Please double check your Tracking ID.");
      }
    } catch (err: any) {
      setError(err.message || "Could not find order. Please verify your Tracking ID.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  }, [initialQuery]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      {/* Header */}
      <div className="text-center space-y-2 print:hidden">
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          🔍 Public Order Tracking Portal
        </span>
        <h1 className="font-serif text-3xl font-black text-zinc-900 dark:text-white">Track Your Delivery</h1>
        <p className="mx-auto max-w-md text-sm text-zinc-500">
          Enter your Order Receipt Tracking ID (e.g. <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">EM-XXXXX</code>) below to get live delivery updates.
        </p>
      </div>

      {/* Search Input Box */}
      <div className="mx-auto max-w-lg rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 print:hidden">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
          className="flex flex-col sm:flex-row items-center gap-2"
        >
          <div className="relative flex-1 w-full">
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="Enter Tracking ID (e.g. EM-1786055...)"
              className="w-full rounded-xl border border-zinc-300 px-4 py-3 text-sm font-mono tracking-wide text-zinc-900 placeholder:font-sans placeholder:tracking-normal focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto shrink-0 rounded-xl bg-amber-600 px-6 py-3 text-xs font-bold text-white shadow-sm hover:bg-amber-500 disabled:opacity-60 transition"
          >
            {loading ? "Searching..." : "Track Order"}
          </button>
        </form>
      </div>

      {/* Error message */}
      {error && (
        <div className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-4 text-center text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      )}

      {/* Order Details Display */}
      {order && (
        <div className="space-y-6">
          {/* Print Header Banner */}
          <div className="hidden print:block mb-6 border-b pb-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold uppercase tracking-tight text-black">KTU E-MARKET (ERICA)</h1>
                <p className="text-xs text-zinc-600">Official Customer Order Receipt • Printed on {new Date().toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold uppercase font-mono">{order.orderNumber}</p>
                <p className="text-xs text-zinc-500">Status: {order.status.toUpperCase()}</p>
              </div>
            </div>
          </div>

          {/* Top Status & Summary Header Card */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-zinc-100 pb-4 dark:border-zinc-800">
              <div>
                <span className="text-xs text-zinc-500 font-medium">Tracking Receipt ID</span>
                <h2 className="text-xl font-black font-mono text-zinc-900 dark:text-white print:text-black">
                  {order.orderNumber}
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Placed on {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 transition"
                >
                  🖨 Print Official Receipt
                </button>
              </div>
            </div>

            {/* Live Progress Bar */}
            <div className="mt-6">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">Order Delivery Timeline</p>
              <OrderStatusTimeline status={order.status} />
            </div>
          </div>

          {/* Delivery & Customer Info Grid */}
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-3">
                📍 Delivery Location
              </h3>
              <div className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <p>
                  <span className="font-semibold text-zinc-500">Recipient Name:</span>{" "}
                  <strong className="font-bold text-zinc-900 dark:text-white">{order.shippingName || "Customer"}</strong>
                </p>
                <p>
                  <span className="font-semibold text-zinc-500">Hostel Address:</span>{" "}
                  <strong className="font-bold text-zinc-900 dark:text-white">{order.shippingLine1 || "Campus Hostel"}</strong>
                </p>
                {order.shippingLine2 && (
                  <p>
                    <span className="font-semibold text-zinc-500">Room / Block:</span>{" "}
                    <strong>{order.shippingLine2}</strong>
                  </p>
                )}
                <p>
                  <span className="font-semibold text-zinc-500">Mobile Contact:</span>{" "}
                  <strong>{order.shippingPhone || "N/A"}</strong>
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 print:border-black">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 mb-3">
                💳 Payment Information
              </h3>
              <div className="space-y-1.5 text-xs text-zinc-700 dark:text-zinc-300">
                <p>
                  <span className="font-semibold text-zinc-500">Payment Gateway:</span>{" "}
                  <strong className="font-bold uppercase">{order.paymentProvider || "Pay on Delivery"}</strong>
                </p>
                <p>
                  <span className="font-semibold text-zinc-500">Payment Status:</span>{" "}
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    order.status === "paid" || order.status === "delivered"
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}>
                    {order.status === "paid" || order.status === "delivered" ? "PAID" : "PAY ON DELIVERY"}
                  </span>
                </p>
                <p>
                  <span className="font-semibold text-zinc-500">Order Total Amount:</span>{" "}
                  <strong className="font-bold text-base text-zinc-900 dark:text-white">{formatPrice(order.total)}</strong>
                </p>
              </div>
            </div>
          </div>

          {/* Suborders & Line Items */}
          <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 print:border-black space-y-6">
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white print:text-black">
              Package Items by Vendor Store
            </h3>

            {(order.suborders || (order as any).subOrders || []).map((sub: any, idx: number) => {
              const vendorStoreName = sub.storeName || sub.vendorName || (typeof sub.vendor === "object" ? sub.vendor?.storeName : null) || "Merchant Store";
              const itemsList = sub.items || [];

              return (
                <div key={sub.id || idx} className="rounded-xl border border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-800/30 print:border-zinc-300">
                  <div className="flex items-center justify-between border-b border-zinc-200 pb-2 mb-3 dark:border-zinc-700">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🏪</span>
                      <span className="font-bold text-xs text-zinc-900 dark:text-white">
                        {vendorStoreName}
                      </span>
                    </div>
                    <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-bold uppercase text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300">
                      Status: {sub.status || "Processing"}
                    </span>
                  </div>

                  <div className="divide-y divide-zinc-200 dark:divide-zinc-800 text-xs">
                    {itemsList.map((item: any, itemIdx: number) => (
                      <div key={item.id || itemIdx} className="py-2 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-white">{item.title || item.productName || "Product"}</p>
                          {item.variantName && (
                            <p className="text-[10px] text-zinc-500">Option: {item.variantName}</p>
                          )}
                          <p className="text-zinc-500">
                            {formatPrice(item.unitPrice || item.price || 0)} × {item.quantity}
                          </p>
                        </div>
                        <p className="font-bold text-zinc-900 dark:text-white">
                          {formatPrice(item.lineTotal || (item.unitPrice || item.price || 0) * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* Total Breakdown */}
            <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800 text-xs space-y-1.5 max-w-xs ml-auto">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Subtotal:</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.discountTotal > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span>-{formatPrice(order.discountTotal)}</span>
                </div>
              )}
              {order.shippingTotal > 0 && (
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Shipping:</span>
                  <span>{formatPrice(order.shippingTotal)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm text-zinc-900 dark:text-white pt-2 border-t">
                <span>Total Amount:</span>
                <span>{formatPrice(order.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GuestTrackOrderPage() {
  return (
    <Suspense fallback={<div className="flex h-48 items-center justify-center text-sm text-zinc-500">Loading Order Tracker...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
