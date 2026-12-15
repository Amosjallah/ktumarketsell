"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiFetch } from "@/lib/api";
import { STOCK_IMAGES } from "@/lib/stock-images";
import { formatPrice } from "@/lib/currency";

type SubOrder = {
  vendor: string;
  status: string;
  vendorPayoutTotal: number;
};

type OrderRow = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
  user?: { name?: string; email?: string };
  subOrders?: SubOrder[];
};

export default function VendorOrdersPage() {
  const { token, vendor } = useAuth();
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [searchTrackingId, setSearchTrackingId] = useState("");

  const load = useCallback(() => {
    if (!token) return;
    apiFetch<OrderRow[]>("/orders/vendor", { token }).then(setOrders).catch(() => setOrders([]));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredOrders = orders.filter((o) => {
    if (!searchTrackingId.trim()) return true;
    const term = searchTrackingId.trim().toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(term) ||
      (o.user?.name || "").toLowerCase().includes(term) ||
      (o.user?.email || "").toLowerCase().includes(term)
    );
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold">Orders & Tracking</h1>
          <p className="mt-1 text-sm text-zinc-500">View orders and verify customer Tracking IDs.</p>
        </div>
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by Tracking ID..."
            value={searchTrackingId}
            onChange={(e) => setSearchTrackingId(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 shadow-sm focus:border-amber-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
          />
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-zinc-100 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            <tr>
              <th className="px-4 py-3">Tracking ID / Order</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Your Payout</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {filteredOrders.map((o) => {
              const mySub = (o.subOrders || []).find((s) => s.vendor === vendor?._id);
              return (
              <tr key={o._id}>
                <td className="px-4 py-3 font-medium">{o.orderNumber}</td>
                <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                  {o.user?.name || "—"}
                  <div className="text-xs text-zinc-400">{o.user?.email}</div>
                </td>
                <td className="px-4 py-3">{formatPrice(mySub?.vendorPayoutTotal || 0)}</td>
                <td className="px-4 py-3">{mySub?.status || "—"}</td>
                <td className="px-4 py-3 text-zinc-500">{new Date(o.createdAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/dashboard/vendor/orders/${o._id}`} className="text-amber-700 hover:underline dark:text-amber-400">
                    Details
                  </Link>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
        {orders.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-4 py-10">
            <div className="relative h-36 w-full max-w-xs overflow-hidden rounded-xl">
              <Image src={STOCK_IMAGES.vendorOrdersEmpty} alt="" fill className="object-cover" sizes="320px" />
            </div>
            <p className="text-sm text-zinc-500">No orders yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
