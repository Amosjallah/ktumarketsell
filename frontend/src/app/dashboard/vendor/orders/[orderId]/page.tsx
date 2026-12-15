"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { apiFetch, getPublicOrigin } from "@/lib/api";
import { productImageUnoptimized } from "@/lib/image-url";
import { parseShippingLine2 } from "@/lib/shipping-address";
import { toast } from "sonner";
import { formatPrice } from "@/lib/currency";

type SubOrder = {
  vendor: string;
  status: string;
  subtotal: number;
  vendorPayoutTotal: number;
  items: { title: string; quantity: number; lineTotal: number; image?: string }[];
};

type OrderDetail = {
  _id: string;
  orderNumber: string;
  status: string;
  total: number;
  createdAt: string;
  user?: { name?: string; email?: string; phone?: string };
  shippingName?: string;
  shippingLine1?: string;
  shippingLine2?: string;
  shippingCity?: string;
  shippingState?: string;
  shippingPostalCode?: string;
  shippingCountry?: string;
  shippingPhone?: string;
  deliveryNotes?: string;
  subOrders?: SubOrder[];
};

const statusOptions = [
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export default function VendorOrderDetailPage() {
  const { token, vendor } = useAuth();
  const params = useParams();
  const router = useRouter();
  const orderId = params.orderId as string;
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [mySub, setMySub] = useState<SubOrder | null>(null);
  const [status, setStatus] = useState("processing");

  const load = useCallback(() => {
    if (!token || !orderId) return;
    apiFetch<OrderDetail>(`/orders/vendor/order/${orderId}`, { token })
      .then((o) => {
        setOrder(o);
        const mine = (o.subOrders || []).find((s) => s.vendor === vendor?._id);
        setMySub(mine || null);
        if (mine && mine.status !== "pending") setStatus(mine.status);
      })
      .catch(() => setOrder(null));
  }, [token, orderId, vendor?._id]);

  useEffect(() => {
    load();
  }, [load]);

  const saveStatus = async () => {
    if (!token || !orderId) return;
    try {
      await apiFetch(`/orders/${orderId}/suborder`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
        token,
      });
      toast.success("Order status updated");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  if (!order) {
    return (
      <div>
        <p className="text-sm text-zinc-500">Loading or order not found.</p>
        <Link href="/dashboard/vendor/orders" className="mt-4 inline-block text-amber-700 dark:text-amber-400">
          ← Back to orders
        </Link>
      </div>
    );
  }

  const { apartment: shipApt, notes: notesInLine2 } = parseShippingLine2(order.shippingLine2);
  const notesText = (order.deliveryNotes || notesInLine2 || "").trim();
  const origin = getPublicOrigin();

  return (
    <div className="max-w-4xl mx-auto print:p-0 print:max-w-full">
      {/* Top Bar Navigation & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 print:hidden">
        <div>
          <button type="button" onClick={() => router.push("/dashboard/vendor/orders")} className="text-sm font-medium text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200">
            ← Back to Orders
          </button>
          <h1 className="mt-1 font-serif text-2xl font-bold text-zinc-900 dark:text-white">Order {order.orderNumber}</h1>
          <p className="text-xs text-zinc-500">
            Order Date: {new Date(order.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => window.print()}
            type="button"
            className="rounded-xl border border-zinc-300 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-800 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:hover:bg-zinc-700"
          >
            🖨️ Print Store Sales Receipt
          </button>
        </div>
      </div>

      {/* Official Store Receipt Box */}
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900 print:shadow-none print:border-zinc-300 print:rounded-none">
        
        {/* Receipt Header Banner */}
        <div className="bg-gradient-to-r from-zinc-900 via-zinc-900 to-amber-950 px-6 py-6 text-white dark:from-zinc-950 dark:to-neutral-900 print:bg-none print:text-black print:p-0 print:border-b-2 print:border-black">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-amber-400 print:text-black">{vendor?.storeName || "Store Sales Receipt"}</h2>
              <p className="text-xs text-zinc-400 print:text-zinc-600">Vendor Sales & Fulfillment Order Receipt</p>
            </div>
            <div className="text-left sm:text-right">
              <span className="inline-block rounded-full bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300 border border-amber-400/30 print:border-black print:text-black print:bg-zinc-100 uppercase">
                {mySub?.status || order.status}
              </span>
              <p className="mt-1 font-mono text-sm font-bold text-white print:text-black">
                ID: {order.orderNumber}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Customer & Shipping Information */}
          <div className="grid gap-6 text-xs sm:grid-cols-2 border-b border-zinc-200 pb-6 dark:border-zinc-800 print:border-zinc-300">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600 mb-1.5">
                Customer Details
              </p>
              <p className="font-bold text-sm text-zinc-900 dark:text-white print:text-black">
                {order.shippingName || order.user?.name || "Customer"}
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 print:text-zinc-800">
                Email: {order.user?.email || "—"}
              </p>
              <p className="text-zinc-600 dark:text-zinc-400 print:text-zinc-800 font-medium">
                Phone: {order.shippingPhone || order.user?.phone || "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600 mb-1.5">
                Hostel / Delivery Location
              </p>
              <p className="font-semibold text-zinc-900 dark:text-white print:text-black">
                {order.shippingLine1 || "Hostel Destination"}
              </p>
              {shipApt && <p className="text-zinc-600 dark:text-zinc-400 print:text-zinc-800">{shipApt}</p>}
              <p className="text-zinc-600 dark:text-zinc-400 print:text-zinc-800">
                {[order.shippingCity, order.shippingState].filter(Boolean).join(", ")}
              </p>
              {notesText && (
                <p className="mt-2 text-xs italic text-amber-800 dark:text-amber-300 print:text-black">
                  Notes: "{notesText}"
                </p>
              )}
            </div>
          </div>

          {/* Fulfillment Controls (Screen Only) */}
          {mySub && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 print:hidden">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                Fulfillment Controls
              </h3>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[180px]">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900 dark:border-amber-800 dark:bg-zinc-900 dark:text-white"
                  >
                    {mySub.status === "pending" && <option value="pending">Pending Confirmation</option>}
                    {statusOptions.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={saveStatus}
                  className="rounded-xl bg-amber-600 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-500 shadow-sm"
                >
                  Update Order Status
                </button>
              </div>
            </div>
          )}

          {/* Itemized Table for THIS Store */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 print:text-zinc-600 mb-3">
              Ordered Items ({vendor?.storeName || "Your Store"})
            </p>

            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 print:border-zinc-300">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 font-semibold text-zinc-600 dark:bg-zinc-800/70 dark:text-zinc-300 print:bg-zinc-100 print:text-black">
                  <tr>
                    <th className="px-4 py-3">Item Description</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 print:divide-zinc-300">
                  {(mySub?.items || []).map((it, i) => {
                    const src = it.image
                      ? it.image.startsWith("http")
                        ? it.image
                        : `${origin}${it.image}`
                      : "/placeholder-product.svg";
                    return (
                      <tr key={i} className="hover:bg-zinc-50/50 dark:hover:bg-zinc-800/30">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800 print:hidden">
                              <Image
                                src={src}
                                alt=""
                                fill
                                className="object-cover"
                                sizes="40px"
                                unoptimized={productImageUnoptimized(src)}
                              />
                            </div>
                            <div>
                              <p className="font-semibold text-zinc-900 dark:text-white print:text-black">{it.title}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center font-bold text-zinc-800 dark:text-zinc-200 print:text-black">
                          {it.quantity}
                        </td>
                        <td className="px-4 py-3 text-right font-bold text-zinc-900 dark:text-white print:text-black">
                          {formatPrice(it.lineTotal)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals Summary */}
          <div className="flex flex-col items-end border-t border-zinc-200 pt-4 dark:border-zinc-800 print:border-zinc-300">
            <div className="w-full sm:w-64 space-y-2 text-xs">
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400 print:text-black">
                <span>Store Subtotal:</span>
                <span className="font-semibold text-zinc-900 dark:text-white print:text-black">
                  {formatPrice(mySub?.subtotal || 0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2 text-sm font-bold text-zinc-900 dark:text-white print:border-black print:text-black">
                <span>Your Payout Share:</span>
                <span className="text-base text-amber-600 dark:text-amber-400 print:text-black">
                  {formatPrice(mySub?.vendorPayoutTotal || 0)}
                </span>
              </div>
            </div>
          </div>

          {/* Receipt Watermark Footer */}
          <div className="rounded-xl border border-dashed border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/40 text-center print:border-zinc-400 print:bg-zinc-50">
            <p className="font-mono text-xs font-semibold tracking-wider text-zinc-700 dark:text-zinc-300 print:text-black uppercase">
              ✦ OFFICIAL VENDOR SALES RECEIPT & FULFILLMENT SLIP ✦
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 print:text-zinc-700">
              Verify customer Tracking ID upon package delivery or pickup.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
