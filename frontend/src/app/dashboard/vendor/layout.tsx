"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/auth-context";
import { VendorSidebar } from "@/components/vendor-sidebar";

export default function VendorDashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace("/");
    else if (user.role !== "vendor") router.replace("/dashboard");
  }, [user, loading, router]);

  if (loading || !user || user.role !== "vendor") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-zinc-500">Loading…</div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] w-full max-w-[1400px] mx-auto">
      <VendorSidebar />
      <div className="min-w-0 flex-1 overflow-auto bg-zinc-50/80 px-4 py-8 dark:bg-zinc-950/50 md:px-8">
        <aside className="mb-8 rounded-2xl border border-amber-200/50 bg-gradient-to-br from-amber-50/90 to-white p-5 dark:border-amber-900/30 dark:from-amber-950/20 dark:to-zinc-900/80">
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-800 dark:text-amber-400">Vendor workspace</p>
          <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
            Keep listings accurate, reply in <strong className="font-semibold text-zinc-900 dark:text-white">Messages</strong>{" "}
            within a business day, and route disputes through the platform so orders stay traceable.
          </p>
          <ul className="mt-4 grid gap-2 text-sm text-zinc-600 dark:text-zinc-400 sm:grid-cols-2">
            <li>• Sync inventory after every sale batch</li>
            <li>• Use discounts for campus campaigns</li>
            <li>• Check notifications for admin notes</li>
            <li>• Link customers to on-platform checkout</li>
          </ul>
        </aside>
        {children}
      </div>
    </div>
  );
}
