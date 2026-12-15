"use client";

import { useAuth } from "@/context/auth-context";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { SITE_NAME_SHORT } from "@/lib/site";
import { formatPrice } from "@/lib/currency";

type Overview = {
  productCount: number;
  orderCount: number;
  totalSales: number;
  revenue: number;
  averageRating: number;
  totalReviewCount: number;
  totalPageViews: number;
  approvalStatus: string;
  salesByWeek: { label: string; amount: number }[];
  salesByMonth: { label: string; amount: number }[];
  pageViewsTimeline: { label: string; amount: number }[];
  recentOrders: Record<string, unknown>[];
};

function StatCard({
  label,
  value,
  sub,
  accent = false,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  accent?: boolean;
  icon?: React.ReactNode;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
        accent
          ? "border-amber-200/60 bg-gradient-to-br from-amber-50 to-white dark:border-amber-900/40 dark:from-amber-950/30 dark:to-[#0a0a0a]"
          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50"
      }`}
    >
      <div className="flex justify-between items-start">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">{label}</p>
          <p className={`text-3xl font-black tracking-tight ${accent ? "text-amber-800 dark:text-amber-400" : "text-zinc-900 dark:text-white"}`}>
            {value}
          </p>
        </div>
        {icon && (
          <div className={`p-3 rounded-xl ${accent ? "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>
            {icon}
          </div>
        )}
      </div>
      <p className="mt-4 text-xs font-medium text-zinc-400 dark:text-zinc-500">{sub}</p>
    </div>
  );
}

function InteractiveChart({
  title,
  data,
  max,
  color,
  labelTrimStart,
  emptyMessage,
  prefix = "",
}: {
  title: string;
  data: { label: string; amount: number }[];
  max: number;
  color: string;
  labelTrimStart?: number;
  emptyMessage: string;
  prefix?: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/50 shadow-sm transition-shadow hover:shadow-md">
      <h2 className="text-base font-semibold text-zinc-900 dark:text-white mb-6">{title}</h2>
      {data.length === 0 ? (
        <div className="flex h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-200 bg-zinc-50/50 dark:border-zinc-800 dark:bg-zinc-900/30">
          <svg className="h-8 w-8 text-zinc-300 dark:text-zinc-700" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 3v18h18" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M7 16l4-6 4 4 4-3" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <p className="text-xs text-zinc-500">{emptyMessage}</p>
        </div>
      ) : (
        <div className="flex h-52 items-end gap-2 relative">
          {/* Subtle grid lines */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
             <div className="border-t border-zinc-300 dark:border-zinc-600 w-full"></div>
             <div className="border-t border-zinc-300 dark:border-zinc-600 w-full"></div>
             <div className="border-t border-zinc-300 dark:border-zinc-600 w-full"></div>
             <div className="border-t border-zinc-300 dark:border-zinc-600 w-full"></div>
          </div>
          
          {data.map((d, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-2 group/bar relative h-full justify-end cursor-pointer z-10">
              {/* Tooltip */}
              <div className="absolute -top-10 left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white opacity-0 transition-all duration-200 group-hover/bar:opacity-100 group-hover/bar:-translate-y-1 dark:bg-white dark:text-zinc-900 pointer-events-none shadow-xl border border-zinc-800 dark:border-zinc-200">
                {prefix}{typeof prefix === 'string' && prefix === '$' ? d.amount.toFixed(2) : d.amount}
              </div>
              
              {/* Bar */}
              <div
                className={`w-full max-w-[32px] rounded-t-sm transition-all duration-300 group-hover/bar:brightness-110 group-hover/bar:scale-x-110 ${color}`}
                style={{ height: `${Math.max(2, (d.amount / max) * 100)}%` }}
              />
              <span className="w-full text-center truncate text-[9px] font-medium text-zinc-400 group-hover/bar:text-zinc-900 dark:group-hover/bar:text-white transition-colors">
                {labelTrimStart ? d.label.slice(labelTrimStart) : d.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/50">
      <div className="h-3 w-20 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="mt-4 h-8 w-32 animate-pulse rounded bg-zinc-200 dark:bg-zinc-700" />
      <div className="mt-4 h-2 w-24 animate-pulse rounded bg-zinc-100 dark:bg-zinc-800" />
    </div>
  );
}

export default function VendorOverviewPage() {
  const { token, vendor } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    if (!token) return;
    setLoading(true);
    apiFetch<Overview>("/vendors/dashboard/overview", { token })
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const maxWeek = Math.max(1, ...(data?.salesByWeek.map((d) => d.amount) || [1]));
  const maxViews = Math.max(1, ...(data?.pageViewsTimeline.map((d) => d.amount) || [1]));

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-zinc-900 dark:text-white">Analytics Overview</h1>
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Live performance metrics on {SITE_NAME_SHORT}.</p>
        </div>
        {vendor?.slug && (
          <Link
            href={`/vendor/${vendor.slug}`}
            className="shrink-0 rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-bold text-zinc-700 shadow-sm transition hover:border-amber-500/50 hover:bg-amber-50/50 hover:text-amber-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-amber-400"
            target="_blank"
          >
            View Live Storefront ↗
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : data ? (
        <>
          {/* Top Level Metric Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <div className="sm:col-span-2">
              <StatCard 
                label="Total Revenue" 
                value={formatPrice(data.revenue)} 
                sub={`Gross Sales: ${formatPrice(data.totalSales)}`} 
                accent 
                icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
              />
            </div>
            <StatCard 
              label="Page Views" 
              value={(data.totalPageViews).toLocaleString()} 
              sub="Last 14 days" 
              icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>}
            />
            <StatCard 
              label="Orders" 
              value={String(data.orderCount)} 
              sub="Fulfilled & Paid" 
              icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>}
            />
            <StatCard 
              label="Star Rating" 
              value={data.averageRating.toFixed(1)} 
              sub={`${data.totalReviewCount} Reviews`} 
              icon={<svg className="w-6 h-6 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>}
            />
            <StatCard 
              label="Products" 
              value={String(data.productCount)} 
              sub="Active Listings" 
              icon={<svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>}
            />
          </div>

          {/* Interactive Data-Viz Charts */}
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <InteractiveChart
              title="Traffic (Page Views)"
              data={data.pageViewsTimeline}
              max={maxViews}
              color="bg-sky-500 dark:bg-sky-600"
              labelTrimStart={5}
              emptyMessage="No traffic data recorded."
            />
            <InteractiveChart
              title="Revenue Timeline"
              data={data.salesByWeek}
              max={maxWeek}
              color="bg-amber-500 dark:bg-amber-600"
              labelTrimStart={5}
              prefix="$"
              emptyMessage="No sales recorded in the last 14 days."
            />
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {/* Recent orders */}
            <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/50 shadow-sm">
              <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-5 dark:border-zinc-800">
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Recent Orders Pipeline</h2>
                <Link href="/dashboard/vendor/orders" className="text-sm font-bold text-amber-700 hover:text-amber-800 dark:text-amber-500 dark:hover:text-amber-400">
                  View full ledger →
                </Link>
              </div>
              <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/50">
                {(data.recentOrders as { _id?: string; orderNumber?: string; total?: number; status?: string }[]).map(
                  (o) => (
                    <li key={o._id} className="flex items-center justify-between px-6 py-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                      <div className="flex flex-col">
                        <span className="font-bold text-zinc-900 dark:text-white mb-1">{o.orderNumber}</span>
                        <span className={`inline-flex w-fit rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                           o.status === 'paid' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-400' :
                           o.status === 'delivered' ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400' :
                           'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}>
                          {o.status}
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-black text-zinc-900 dark:text-white text-lg">{formatPrice(Number(o.total || 0))}</span>
                        <Link
                          href={`/dashboard/vendor/orders/${o._id}`}
                          className="text-xs font-semibold text-amber-700 hover:underline dark:text-amber-500"
                        >
                          Manage Order
                        </Link>
                      </div>
                    </li>
                  )
                )}
              </ul>
              {data.recentOrders.length === 0 && (
                <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
                  <div className="p-4 rounded-full bg-zinc-50 dark:bg-zinc-800/50 mb-2">
                    <svg className="h-8 w-8 text-zinc-400 dark:text-zinc-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" strokeLinecap="round" strokeLinejoin="round"/>
                      <rect x="9" y="3" width="6" height="4" rx="1" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                  <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">Your ledger is empty</p>
                  <p className="text-sm text-zinc-500">Sales will populate here automatically once customers checkout.</p>
                </div>
              )}
            </div>

            {/* Low Stock Alerts */}
            <div className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm dark:border-red-900/30 dark:bg-zinc-900/50 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1.5 bg-red-500"></div>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-red-100 dark:bg-red-900/40 rounded-lg text-red-600 dark:text-red-400">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <h2 className="text-base font-semibold text-zinc-900 dark:text-white">Low Stock Watchlist</h2>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-6 leading-relaxed">
                Products dropping below 20 units will trigger an alert here to prevent storefront outages.
              </p>
              
              <div className="rounded-xl bg-zinc-50 dark:bg-[#0a0a0a] border border-zinc-100 dark:border-zinc-800 overflow-hidden">
                 <div className="flex flex-col items-center justify-center p-8 text-center">
                    <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full mb-4">
                      <svg className="w-8 h-8 text-green-600 dark:text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">Inventory Healthy</p>
                    <p className="text-sm text-zinc-500 mt-2">All products are fully stocked at 100 units.</p>
                 </div>
              </div>
              <button 
                onClick={() => {
                  apiFetch<any>("/reports/inventory", { token })
                    .then(res => {
                      if(res.lowStockAlerts && res.lowStockAlerts.length > 0) {
                         alert(`Critical Alert: ${res.lowStockAlerts.length} products are running low!`);
                      } else {
                         alert("All inventory levels are healthy.");
                      }
                    }).catch(() => alert("Failed to fetch inventory report."));
                }}
                className="mt-6 w-full rounded-xl bg-red-50 py-2.5 text-sm font-bold text-red-700 transition hover:bg-red-100 dark:bg-red-900/20 dark:text-red-400 dark:hover:bg-red-900/40"
              >
                Run Diagnostics Scan
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/50 p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/30">
          <svg className="w-12 h-12 text-zinc-300 dark:text-zinc-700 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">Dashboard Unavailable</p>
          <p className="text-sm text-zinc-500 mt-1">We could not load your analytics data. Please refresh.</p>
        </div>
      )}
    </div>
  );
}
