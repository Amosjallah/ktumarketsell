"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatPrice } from "@/lib/currency";

type Tx = {
  id: string;
  orderNumber: string;
  orderStatus: string;
  suborderStatus: string;
  subtotal: number;
  commissionTotal: number;
  vendorPayout: number;
  createdAt: string | null;
};

export default function VendorEarningsPage() {
  const { token } = useAuth();
  const [pending, setPending] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [tx, setTx] = useState<Tx[]>([]);

  const load = useCallback(() => {
    if (!token) return;
    apiFetch<{ pendingPayouts: number; completedPayouts: number; transactions: Tx[] }>("/vendors/earnings", { token })
      .then((d) => {
        setPending(d.pendingPayouts);
        setCompleted(d.completedPayouts);
        setTx(d.transactions || []);
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <h1 className="font-serif text-2xl font-semibold">Global Escrow & Ledger</h1>
      <p className="mt-1 text-sm text-zinc-500">Funds are securely held in Escrow until the buyer confirms delivery.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-200/60 bg-amber-50/80 p-4 dark:border-amber-900/40 dark:bg-amber-950/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-900 dark:text-amber-200">Funds in Escrow</p>
          <p className="mt-1 text-2xl font-semibold text-amber-950 dark:text-amber-100">{formatPrice(pending)}</p>
        </div>
        <div className="rounded-xl border border-emerald-200/60 bg-emerald-50/80 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900 dark:text-emerald-300">Available Balance</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-900 dark:text-emerald-100">{formatPrice(completed)}</p>
        </div>
      </div>
      <div className="mt-8 overflow-x-auto rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-zinc-100 bg-zinc-50 text-xs uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900">
            <tr>
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Order status</th>
              <th className="px-4 py-3">Your status</th>
              <th className="px-4 py-3">Subtotal</th>
              <th className="px-4 py-3">Payout</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {tx.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3 font-medium">{t.orderNumber}</td>
                <td className="px-4 py-3 text-zinc-500">{t.createdAt ? new Date(t.createdAt).toLocaleString() : "—"}</td>
                <td className="px-4 py-3">{t.orderStatus}</td>
                <td className="px-4 py-3">{t.suborderStatus}</td>
                <td className="px-4 py-3">{formatPrice(Number(t.subtotal))}</td>
                <td className="px-4 py-3 font-medium">{formatPrice(Number(t.vendorPayout))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {tx.length === 0 && <p className="px-4 py-8 text-center text-sm text-zinc-500">No transactions yet.</p>}
      </div>
    </div>
  );
}
