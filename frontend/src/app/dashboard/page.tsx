"use client";

import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/auth-context";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { SITE_NAME_SHORT } from "@/lib/site";
import { STOCK_IMAGES } from "@/lib/stock-images";
import { formatPrice } from "@/lib/currency";

type Order = {
  _id: string;
  orderNumber: string;
  total: number;
  status: string;
  createdAt: string;
};

const STATUS_COLOR: Record<string, string> = {
  paid: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  delivered: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  shipped: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300",
  processing: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  cancelled: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
};

function QuickLink({ href, icon, label, description }: { href: string; icon: React.ReactNode; label: string; description: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-4 rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-amber-500/40 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-amber-500/30"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 transition group-hover:bg-amber-100 group-hover:text-amber-800 dark:bg-zinc-800 dark:text-zinc-400 dark:group-hover:bg-amber-900/30 dark:group-hover:text-amber-300">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{label}</p>
        <p className="text-xs text-zinc-500">{description}</p>
      </div>
    </Link>
  );
}

export default function CustomerDashboard() {
  const { user, token, vendor } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    apiFetch<Order[]>("/orders/my", { token })
      .then(setOrders)
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, [token]);

  if (!user) {
    return (
      <div className="px-4 py-16 text-center">
        <p className="text-zinc-600 dark:text-zinc-400">Please sign in to view your account.</p>
        <Link href="/?auth=login" className="mt-4 inline-block rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-amber-100">
          Sign in
        </Link>
      </div>
    );
  }

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <p className="text-sm font-medium uppercase tracking-widest text-amber-700 dark:text-amber-400">My account</p>
          <h1 className="font-serif mt-1 text-3xl font-semibold text-zinc-900 dark:text-white">
            Welcome back, {user.name?.split(" ")[0] || "there"}!
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {user.email} · <span className="capitalize">{user.role}</span> on {SITE_NAME_SHORT}
          </p>
        </div>
      </div>

      {/* Hero banner */}
      <div className="relative mt-6 aspect-[2/1] max-h-44 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800">
        <Image
          src={STOCK_IMAGES.accountWelcome}
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 896px) 100vw, 896px"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/70 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-center px-6">
          <p className="font-serif text-xl font-semibold text-white">Discover something new</p>
          <Link href="/marketplace" className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-1.5 text-xs font-semibold text-zinc-900 transition hover:bg-amber-400">
            Browse marketplace →
          </Link>
        </div>
      </div>

      {/* Quick links */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {user.role === "vendor" && (
          <QuickLink
            href="/dashboard/vendor"
            icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" strokeLinecap="round" strokeLinejoin="round"/><path d="M9 22V12h6v10" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            label="Vendor dashboard"
            description="Manage products, orders & analytics"
          />
        )}
        {user.role === "admin" && (
          <QuickLink
            href="/dashboard/admin"
            icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0 1 12 2.944a11.955 11.955 0 0 1-8.618 3.04A12.02 12.02 0 0 0 3 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round"/></svg>}
            label="Admin panel"
            description="Approve vendors & view platform analytics"
          />
        )}
        <QuickLink
          href="/orders"
          icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" strokeLinecap="round" strokeLinejoin="round"/><rect x="9" y="3" width="6" height="4" rx="1" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          label="My orders"
          description={orders.length ? `${orders.length} order${orders.length !== 1 ? "s" : ""} placed` : "No orders yet"}
        />
        <QuickLink
          href="/wishlist"
          icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          label="Wishlist"
          description="Items you've saved for later"
        />
        <QuickLink
          href="/dashboard/messages"
          icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          label="Messages"
          description="Chat with vendors and support"
        />
        <QuickLink
          href="/dashboard/addresses"
          icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0z" strokeLinecap="round" strokeLinejoin="round"/><path d="M15 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          label="Saved addresses"
          description="Manage default hostel & room details"
        />
        <QuickLink
          href="/orders/track"
          icon={<svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round"/></svg>}
          label="Track order"
          description="Live receipt & delivery timeline tracker"
        />
      </div>

      {/* Vendor status banner */}
      {user.role === "vendor" && vendor && (
        <div className={`mt-6 rounded-xl border px-5 py-3 text-sm ${
          vendor.approvalStatus === "approved"
            ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300"
            : vendor.approvalStatus === "pending"
            ? "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
            : "border-red-200 bg-red-50 text-red-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-300"
        }`}>
          Vendor status: <span className="font-semibold capitalize">{vendor.approvalStatus}</span>
          {vendor.approvalStatus === "pending" && " — Your application is under review."}
          {vendor.approvalStatus === "approved" && " — Your store is live on the marketplace."}
        </div>
      )}

      {/* Order history */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Recent orders</h2>
          {orders.length > 5 && (
            <Link href="/orders" className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
              View all ({orders.length}) →
            </Link>
          )}
        </div>

        {loading ? (
          <div className="mt-4 space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800" />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="mt-4 flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-200 p-8 text-center dark:border-zinc-700">
            <svg className="h-10 w-10 text-zinc-200 dark:text-zinc-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <p className="text-sm text-zinc-500">No orders yet.</p>
            <Link href="/marketplace" className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
              Start shopping →
            </Link>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">
            {recentOrders.map((o) => (
              <li key={o._id} className="flex items-center justify-between px-5 py-4 text-sm hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                <div>
                  <Link href={`/orders/${o._id}`} className="font-semibold text-zinc-900 hover:text-amber-700 dark:text-zinc-100 dark:hover:text-amber-400">
                    {o.orderNumber}
                  </Link>
                  <p className="mt-0.5 text-xs text-zinc-500">{new Date(o.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_COLOR[o.status] ?? "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"}`}>
                    {o.status}
                  </span>
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{formatPrice(o.total)}</span>
                  <Link href={`/orders/${o._id}`} className="text-xs text-amber-700 hover:underline dark:text-amber-400">
                    Details
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
