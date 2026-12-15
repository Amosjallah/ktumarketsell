import Link from "next/link";

const links: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Account" },
  { href: "/marketplace", label: "Marketplace" },
  { href: "/shops", label: "Shops" },
  { href: "/orders", label: "Orders" },
  { href: "/wishlist", label: "Wishlist" },
  { href: "/cart", label: "Cart" },
  { href: "/dashboard/messages", label: "Messages" },
  { href: "/dashboard/vendor", label: "Vendor" },
  { href: "/dashboard/admin", label: "Admin" },
  { href: "/contact", label: "Help" },
];

/** Shared strip for all `/dashboard/*` routes (customer, vendor, admin tools). */
export function DashboardHubNav() {
  return (
    <div className="border-b border-zinc-200 bg-white/95 dark:border-zinc-800 dark:bg-zinc-950/95">
      <div className="mx-auto max-w-7xl px-4 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">Dashboard</p>
        <nav aria-label="Dashboard shortcuts" className="mt-1 flex flex-wrap gap-x-1 gap-y-1">
          {links.map(({ href, label }, i) => (
            <span key={href} className="inline-flex items-center">
              {i > 0 && <span className="mx-1 text-zinc-300 dark:text-zinc-600" aria-hidden>|</span>}
              <Link
                href={href}
                className="rounded px-1.5 py-0.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-amber-800 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-amber-400"
              >
                {label}
              </Link>
            </span>
          ))}
        </nav>
      </div>
    </div>
  );
}
