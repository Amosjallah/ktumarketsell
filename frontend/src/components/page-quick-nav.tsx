import Link from "next/link";

const links = [
  ["/", "Home"],
  ["/about", "About"],
  ["/shops", "Shops"],
  ["/marketplace", "Marketplace"],
  ["/orders", "Orders"],
  ["/wishlist", "Wishlist"],
  ["/cart", "Cart"],
  ["/dashboard", "Dashboard"],
  ["/checkout", "Checkout"],
  ["/about#faq", "FAQ"],
  ["/contact", "Contact"],
] as const;

type PageQuickNavProps = {
  /** Tighter spacing on the marketing home so the hero stays primary. */
  dense?: boolean;
};

/** Cross-links shown at the top of every page (including home). */
export function PageQuickNav({ dense }: PageQuickNavProps) {
  return (
    <nav
      aria-label="Quick links"
      className={`flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-zinc-200 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 ${dense ? "pb-2" : "pb-3"}`}
    >
      {links.map(([href, label], i) => (
        <span key={href} className="inline-flex items-center gap-x-1">
          {i > 0 && <span className="text-zinc-300 dark:text-zinc-600" aria-hidden>/</span>}
          <Link href={href} className="rounded px-1 py-0.5 hover:bg-zinc-100 hover:text-amber-700 dark:hover:bg-zinc-800 dark:hover:text-amber-400">
            {label}
          </Link>
        </span>
      ))}
      <span className="ml-auto hidden text-zinc-400 sm:inline">KTU E-MARKET</span>
    </nav>
  );
}
