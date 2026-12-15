"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

import { useAuth } from "@/context/auth-context";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import clsx from "clsx";
import { SiteLogoFull } from "@/components/site-logo";

/* ── SVG Icons ── */

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

function HeartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function CartIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function UserIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function PackageIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="16.5" y1="9.4" x2="7.5" y2="4.21" />
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

function StoreIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 9l1-4h16l1 4" />
      <path d="M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9" />
      <path d="M9 21V13h6v8" />
    </svg>
  );
}

function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function SignOutIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function MenuIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function Navbar() {
  const { user, logout, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [q, setQ] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [notifCount, setNotifCount] = useState(0);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close menus on route change
  useEffect(() => {
    setUserMenuOpen(false);
    setMobileMenuOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  const goSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      router.push(`/marketplace?q=${encodeURIComponent(q.trim())}`);
      setMobileSearchOpen(false);
    }
  };

  const fetchCounts = () => {
    // Cart count
    apiFetch<{ items: { product?: unknown }[] }>("/cart")
      .then((c) => setCartCount(c.items?.length ?? 0))
      .catch(() => {});

    // Notifications
    const t = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (t) {
      apiFetch<{ read: boolean }[]>("/notifications", { token: t })
        .then((n) => setNotifCount(n.filter((x) => !x.read).length))
        .catch(() => {});
    } else {
      setNotifCount(0);
    }
  };

  useEffect(() => {
    fetchCounts();
    window.addEventListener("cart-updated", fetchCounts);
    return () => {
      window.removeEventListener("cart-updated", fetchCounts);
    };
  }, [user]);

  const navLinks = [
    { href: "/marketplace", label: "Shop" },
    { href: "/orders/track", label: "Track Order" },
    { href: "/about", label: "About" },
    { href: "/contact", label: "Contact" },
  ];

  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/90 bg-white/95 backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 print:hidden">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        
        {/* ── LEFT: Brand Logo & Main Nav Links ── */}
        <div className="flex items-center gap-6 lg:gap-8">
          <div className="flex items-center gap-2">
            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
            <SiteLogoFull compact />
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={clsx(
                    "rounded-xl px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 font-semibold"
                      : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* ── CENTER: Prominent E-Commerce Search Bar ── */}
        <div className="hidden md:flex flex-1 max-w-md lg:max-w-lg mx-2">
          <form onSubmit={goSearch} className="relative w-full group">
            <SearchIcon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400 group-focus-within:text-amber-600 transition-colors pointer-events-none" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products, categories, stores..."
              className="w-full rounded-xl border border-zinc-200/90 bg-zinc-50/80 py-2 pl-10 pr-16 text-xs sm:text-sm text-zinc-900 placeholder:text-zinc-400 transition-all focus:border-amber-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-zinc-700/80 dark:bg-zinc-900/90 dark:text-white dark:focus:bg-zinc-950"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-10 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 p-1"
                aria-label="Clear search"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white transition-all hover:bg-amber-600 active:scale-95 dark:bg-zinc-800 dark:hover:bg-amber-500 dark:hover:text-zinc-950"
            >
              Search
            </button>
          </form>
        </div>

        {/* ── RIGHT: Cohesive Action Cluster (Wishlist, Cart, User) ── */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Mobile search toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            aria-label="Search"
          >
            <SearchIcon className="h-4 w-4" />
          </button>

          {/* Wishlist Button */}
          <Link
            href="/wishlist"
            className="group relative flex h-10 w-10 items-center justify-center rounded-xl text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            aria-label="Wishlist"
            title="Saved Wishlist"
          >
            <HeartIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
          </Link>

          {/* Cart Button with Count Badge */}
          <Link
            href="/cart"
            className="group relative flex h-10 items-center gap-2 rounded-xl px-2.5 sm:px-3 text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
            aria-label="Shopping Cart"
            title="Shopping Cart"
          >
            <div className="relative">
              <CartIcon className="h-5 w-5 transition-transform group-hover:scale-110" />
              {mounted && cartCount > 0 && (
                <span className="absolute -right-2.5 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-zinc-950">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </div>
            <span className="hidden sm:inline-block text-xs font-semibold">Cart</span>
          </Link>

          {/* Vertical separator */}
          <div className="h-5 w-[1px] bg-zinc-200 dark:bg-zinc-800 mx-0.5" />

          {/* ── Authentication State (SSR & Hydration Safe) ── */}
          <div className="flex items-center" suppressHydrationWarning>
            {!mounted || !user ? (
              /* Default/Guest: Sign In Button */
              <Link
                href="/?auth=login"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-zinc-900 px-3.5 sm:px-4 text-xs font-semibold text-white shadow-sm transition-all hover:bg-amber-600 active:scale-[0.98] dark:bg-white dark:text-zinc-950 dark:hover:bg-amber-400"
              >
                <UserIcon className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            ) : (
              /* Logged-in User: Profile Pill with Dropdown Menu */
              <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="group flex h-10 items-center gap-2 rounded-xl border border-zinc-200/90 bg-zinc-50/80 px-2 sm:px-3 text-zinc-900 transition-all hover:border-amber-500/50 hover:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:text-white dark:hover:bg-zinc-800"
                aria-expanded={userMenuOpen}
                aria-haspopup="true"
              >
                {/* User Avatar Circle */}
                <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-amber-600 to-amber-400 text-xs font-bold text-white shadow-inner">
                  {getInitials(user.name)}
                  {notifCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-white dark:ring-zinc-950" />
                  )}
                </div>

                {/* User Info (Desktop) */}
                <div className="hidden md:flex flex-col items-start leading-tight text-left">
                  <span className="text-xs font-semibold truncate max-w-[90px] lg:max-w-[120px]">
                    {user.name.split(" ")[0]}
                  </span>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 capitalize font-medium">
                    {user.role}
                  </span>
                </div>

                <ChevronDownIcon className={clsx("h-3.5 w-3.5 text-zinc-400 transition-transform duration-200", userMenuOpen && "rotate-180")} />
              </button>

              {/* Account Dropdown Menu */}
              {userMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl border border-zinc-200 bg-white p-2 shadow-2xl transition-all dark:border-zinc-800 dark:bg-zinc-900 z-50">
                  {/* User Profile Header */}
                  <div className="border-b border-zinc-100 px-3 py-2.5 dark:border-zinc-800">
                    <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                      {user.name}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {user.email}
                    </p>
                    <span className="mt-1.5 inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 capitalize">
                      {user.role} Account
                    </span>
                  </div>

                  {/* Links */}
                  <div className="py-1.5 space-y-0.5 text-xs font-medium">
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                    >
                      <PackageIcon className="h-4 w-4 text-zinc-400" />
                      <span>Dashboard & Orders</span>
                    </Link>

                    {user.role === "vendor" && (
                      <Link
                        href="/dashboard/vendor"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-amber-700 bg-amber-50/50 hover:bg-amber-100 hover:text-amber-900 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/60 transition-colors font-semibold"
                      >
                        <StoreIcon className="h-4 w-4 text-amber-600" />
                        <span>Vendor Store Manager</span>
                      </Link>
                    )}

                    {user.role === "admin" && (
                      <Link
                        href="/dashboard/admin"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-purple-700 bg-purple-50/50 hover:bg-purple-100 hover:text-purple-900 dark:bg-purple-950/30 dark:text-purple-300 dark:hover:bg-purple-950/60 transition-colors font-semibold"
                      >
                        <ShieldCheckIcon className="h-4 w-4 text-purple-600" />
                        <span>Admin Control Center</span>
                      </Link>
                    )}

                    <Link
                      href="/wishlist"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white transition-colors"
                    >
                      <HeartIcon className="h-4 w-4 text-zinc-400" />
                      <span>Saved Wishlist</span>
                    </Link>
                  </div>

                  {/* Sign out */}
                  <div className="border-t border-zinc-100 pt-1 dark:border-zinc-800">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        toast.success("Logged out successfully");
                        router.push("/");
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 transition-colors"
                    >
                      <SignOutIcon className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>

      {/* ── Mobile Expandable Search Bar ── */}
      {mobileSearchOpen && (
        <div className="md:hidden border-t border-zinc-200/80 bg-zinc-50/90 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/90 animate-in slide-in-from-top-2 duration-150">
          <form onSubmit={goSearch} className="relative flex items-center">
            <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search products, stores..."
              className="w-full rounded-xl border border-zinc-200 bg-white py-2 pl-9 pr-14 text-xs text-zinc-900 focus:border-amber-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white"
            >
              Go
            </button>
          </form>
        </div>
      )}

      {/* ── Mobile Drawer / Menu ── */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-950 animate-in slide-in-from-top-2 duration-150">
          <nav className="flex flex-col gap-1 text-sm font-medium">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={clsx(
                    "rounded-xl px-3 py-2 transition-colors",
                    active
                      ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 font-semibold"
                      : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
