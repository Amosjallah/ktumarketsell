"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_NAME_SHORT } from "@/lib/site";

const hubLinks: { href: string; label: string; hint: string }[] = [
  { href: "/marketplace", label: "Marketplace", hint: "Browse all products" },
  { href: "/shops", label: "Shops", hint: "Discover vendors" },
  { href: "/orders", label: "Orders", hint: "Track purchases" },
  { href: "/wishlist", label: "Wishlist", hint: "Saved items" },
  { href: "/dashboard/messages", label: "Messages", hint: "Chat with sellers" },
  { href: "/dashboard", label: "Account", hint: "Profile & history" },
];

const safety = [
  {
    title: "Meet in public",
    body: "Use well-lit campus spots or staffed desks for first-time exchanges when collecting outside tracked delivery.",
  },
  {
    title: "Keep payments on-platform",
    body: "Checkout through the site protects your order record and makes support faster if something goes wrong.",
  },
  {
    title: "Verify the shop",
    body: "Check vendor profiles, reviews, and approval status before large purchases—especially for electronics or rentals.",
  },
];

export function PageCampusSections() {
  const pathname = usePathname() || "";
  const isAdminLogin = pathname === "/admin/login";
  const isVendorDash = pathname.startsWith("/dashboard/vendor");

  return (
    <section
      className={`border-t border-zinc-200 bg-zinc-100/60 dark:border-zinc-800 dark:bg-zinc-900/40 ${isAdminLogin ? "py-8" : "py-12 sm:py-14"}`}
      aria-labelledby="campus-hub-heading"
    >
      <div className="mx-auto max-w-7xl px-4">
        {!isVendorDash && (
          <>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">Campus hub</p>
                <h2 id="campus-hub-heading" className="font-serif mt-1 text-2xl font-semibold text-zinc-900 dark:text-white">
                  Shortcuts for {SITE_NAME_SHORT}
                </h2>
                <p className="mt-1 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
                  Same tools on every page—jump back to shopping, orders, or your account without hunting the menu.
                </p>
              </div>
              <Link
                href="/contact"
                className="text-sm font-semibold text-amber-800 hover:underline dark:text-amber-400"
              >
                Report an issue →
              </Link>
            </div>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {hubLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="block rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm transition hover:border-amber-500/40 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-950"
                  >
                    <p className="font-semibold text-zinc-900 dark:text-white">{item.label}</p>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{item.hint}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        {!isAdminLogin && (
          <div className={`${isVendorDash ? "mt-0" : "mt-12"}`}>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">
              Campus safety
            </p>
            <h3 className="font-serif mt-1 text-xl font-semibold text-zinc-900 dark:text-white">Trade with confidence</h3>
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {safety.map((item) => (
                <li
                  key={item.title}
                  className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-zinc-800 dark:bg-zinc-950/80"
                >
                  <p className="font-semibold text-zinc-900 dark:text-white">{item.title}</p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-10 flex flex-col gap-4 rounded-2xl border border-amber-200/60 bg-gradient-to-r from-amber-50/90 to-white px-5 py-5 sm:flex-row sm:items-center sm:justify-between dark:border-amber-900/40 dark:from-amber-950/25 dark:to-zinc-950">
          <div>
            <p className="text-sm font-semibold text-zinc-900 dark:text-white">Need help or campus policies?</p>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              FAQ, governance, and who to email—kept in one place for students and staff.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/about#faq"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-amber-100 dark:bg-amber-600 dark:text-neutral-950"
            >
              FAQ & policies
            </Link>
            <Link
              href="/about#campus-resources"
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-600"
            >
              Campus resources
            </Link>
            <Link href="/contact" className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-semibold dark:border-zinc-600">
              Contact team
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
