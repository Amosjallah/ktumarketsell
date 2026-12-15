import Image from "next/image";
import Link from "next/link";
import { SITE_NAME_SHORT } from "@/lib/site";
export { HomeHero } from "./home-hero";

export const HOME_CATEGORY_IMAGES: Record<string, string> = {
  "beauty": "/images/categories/beauty.png",
  "beauty-personal-care": "/images/categories/beauty.png",
  "beauty-health-hair": "/images/categories/beauty.png",
  "electronics": "/images/categories/electronics.png",
  "consumer-electronics": "/images/categories/electronics.png",
  "fashion": "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80",
  "womens-clothing": "/images/categories/womens.png",
  "womens-fashion": "/images/categories/womens.png",
  "mens-clothing": "/images/categories/mens.png",
  "mens-fashion": "/images/categories/mens.png",
  "home": "/images/categories/home.png",
  "home-living": "/images/categories/home.png",
  "home-pet-appliances": "/images/categories/home.png",
  "textbooks-study-materials": "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80",
  "food-snacks": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
  "campus-services": "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80",
  "sports-fitness": "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80",
  "sports": "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80",
  "stationery": "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80",
  "stationery-supplies": "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80",
  "supermarket": "/images/categories/supermarket.png",
  "phones-telecommunications": "/images/categories/phones.png",
  "phones-accessories": "/images/categories/phones.png",
  "phones": "/images/categories/phones.png",
  "furniture-dorm-essentials": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80",
  "computer-office-security": "/images/categories/computers.png",
  "computers": "/images/categories/computers.png",
  "jewelry-watches": "/images/categories/jewelry.png",
  "jewelry": "/images/categories/jewelry.png",
  "bags-shoes": "/images/categories/bags.png",
  "bags": "/images/categories/bags.png",
  default: "/images/categories/home.png",
};

export function getCategoryImage(cat?: { slug?: string; name?: string; image?: string } | string | null): string {
  if (!cat) return HOME_CATEGORY_IMAGES.default;
  
  if (typeof cat === "string") {
    const slug = cat.toLowerCase().trim();
    if (HOME_CATEGORY_IMAGES[slug]) return HOME_CATEGORY_IMAGES[slug];
    return resolveKeywordImage(slug, "");
  }

  if (cat.image && typeof cat.image === "string" && cat.image.trim().length > 0) {
    return cat.image.trim();
  }

  const slug = (cat.slug || "").toLowerCase().trim();
  const name = (cat.name || "").toLowerCase().trim();

  if (slug && HOME_CATEGORY_IMAGES[slug]) {
    return HOME_CATEGORY_IMAGES[slug];
  }

  return resolveKeywordImage(slug, name);
}

function resolveKeywordImage(slug: string, name: string): string {
  const combined = `${slug} ${name}`.toLowerCase();

  if (combined.includes("book") || combined.includes("textbook") || combined.includes("study")) {
    return "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80";
  }
  if (combined.includes("food") || combined.includes("snack") || combined.includes("meal") || combined.includes("drink") || combined.includes("grocery")) {
    return "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80";
  }
  if (combined.includes("service") || combined.includes("laundry") || combined.includes("print") || combined.includes("tutor")) {
    return "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80";
  }
  if (combined.includes("sport") || combined.includes("fitness") || combined.includes("gym") || combined.includes("workout")) {
    return "https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=800&q=80";
  }
  if (combined.includes("beauty") || combined.includes("skincare") || combined.includes("hair") || combined.includes("care")) {
    return "/images/categories/beauty.png";
  }
  if (combined.includes("stationery") || combined.includes("pen") || combined.includes("paper") || combined.includes("note")) {
    return "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80";
  }
  if (combined.includes("phone") || combined.includes("mobile") || combined.includes("cell") || combined.includes("telecom")) {
    return "/images/categories/phones.png";
  }
  if (combined.includes("computer") || combined.includes("laptop") || combined.includes("office")) {
    return "/images/categories/computers.png";
  }
  if (combined.includes("electronic") || combined.includes("gadget") || combined.includes("tech")) {
    return "/images/categories/electronics.png";
  }
  if (combined.includes("women") || combined.includes("female") || combined.includes("lady")) {
    return "/images/categories/womens.png";
  }
  if (combined.includes("men") || combined.includes("male") || combined.includes("guy")) {
    return "/images/categories/mens.png";
  }
  if (combined.includes("bag") || combined.includes("shoe") || combined.includes("footwear")) {
    return "/images/categories/bags.png";
  }
  if (combined.includes("jewelry") || combined.includes("watch") || combined.includes("accessory")) {
    return "/images/categories/jewelry.png";
  }
  if (combined.includes("fashion") || combined.includes("apparel") || combined.includes("cloth")) {
    return "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80";
  }
  if (combined.includes("supermarket") || combined.includes("pantry")) {
    return "/images/categories/supermarket.png";
  }
  if (combined.includes("dorm") || combined.includes("furniture") || combined.includes("living") || combined.includes("home")) {
    return "/images/categories/home.png";
  }

  return HOME_CATEGORY_IMAGES.default;
}

const img = {
  browse: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=900&q=85",
  vendor: "https://images.unsplash.com/photo-1556740758-90de374c12ad?auto=format&fit=crop&w=900&q=85",
  delivery: "/images/home/delivery.jpg",
  lifestyle: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=85",
  craft: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=85",
  tech: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=85",
  avatar1: "/images/avatars/avatar1.jpg",
  avatar2: "/images/avatars/avatar2.jpg",
  avatar3: "/images/avatars/avatar3.jpg",
};

function IconShield({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconTruck({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15 18h2M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17" cy="18" r="2" /><circle cx="7" cy="18" r="2" />
    </svg>
  );
}
function IconCard({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M2 10h20" />
    </svg>
  );
}
function IconChat({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconStore({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 22V12h6v10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconSparkles({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconBell({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function IconHeart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}



export function HomeStatsBanner() {
  const items = [
    { label: "Secure checkout", sub: "Stripe-ready flows" },
    { label: "Order tracking", sub: "Split orders per vendor" },
    { label: "24h support goal", sub: "Dedicated contact page" },
    { label: "Wishlist & alerts", sub: "Save for later in one tap" },
  ];
  return (
    <section className="border-b border-zinc-200 bg-zinc-900 py-10 text-white dark:border-zinc-800">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <div key={item.label} className="text-center lg:text-left">
            <p className="text-sm font-semibold text-white">{item.label}</p>
            <p className="mt-1 text-xs text-white opacity-90">{item.sub}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomeFeatures() {
  const features = [
    {
      icon: IconStore,
      title: "Multi-vendor marketplace",
      body: "Browse independent shops side by side with unified cart and checkout.",
    },
    {
      icon: IconShield,
      title: "Roles that fit your team",
      body: "Customer, vendor, and admin dashboards with clear permissions.",
    },
    {
      icon: IconCard,
      title: "Payments you can trust",
      body: "Stripe checkout with session verification and graceful demo mode.",
    },
    {
      icon: IconTruck,
      title: "Orders that make sense",
      body: "Sub-orders per vendor so fulfillment and status stay organized.",
    },
    {
      icon: IconChat,
      title: "Messaging built in",
      body: "Message vendors from your dashboard without leaving the app.",
    },
    {
      icon: IconHeart,
      title: "Wishlist & reviews",
      body: "Save favorites and leave reviews that help the community shop smarter.",
    },
    {
      icon: IconBell,
      title: "Notifications",
      body: "Stay on top of orders, approvals, and store activity.",
    },
    {
      icon: IconSparkles,
      title: "Dark mode & polish",
      body: "Theme-aware UI with typography tuned for long browsing sessions.",
    },
  ];
  return (
    <section id="features" className="scroll-mt-28 mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">Platform</p>
        <h2 className="font-serif mt-1 text-2xl font-semibold text-zinc-900 sm:text-3xl dark:text-white">
          Everything you expect from a modern marketplace
        </h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Built for shoppers who want choice and for sellers who want reach—without sacrificing clarity or security.
        </p>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {features.map((f) => (
          <div
            key={f.title}
            className="group rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-amber-500/40 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900/50 dark:hover:border-amber-500/30"
          >
            <f.icon className="h-8 w-8 text-amber-700 transition group-hover:scale-105 dark:text-amber-400" />
            <h3 className="mt-3 font-semibold text-sm text-zinc-900 dark:text-white">{f.title}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function HomeHowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Explore",
      text: "Filter the marketplace by category, vendor, and price to find your next favorite product.",
      image: img.browse,
      alt: "Person paying at a cafe counter with card terminal",
    },
    {
      n: "02",
      title: "Checkout",
      text: "One cart across vendors—payments and confirmations are handled securely.",
      image: img.vendor,
      alt: "Team collaborating over a laptop in a bright office",
    },
    {
      n: "03",
      title: "Track & enjoy",
      text: "Follow sub-orders, message sellers, and leave a review when it arrives.",
      image: img.delivery,
      alt: "Minimal product flatlay with watch and accessories",
    },
  ];
  return (
    <section id="how-it-works" className="scroll-mt-28 border-y border-zinc-200 bg-zinc-50 py-8 dark:border-zinc-800 dark:bg-zinc-900/40 sm:py-10">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">How it works</p>
            <h2 className="font-serif mt-1 text-2xl font-semibold text-zinc-900 dark:text-white sm:text-3xl">From discovery to doorstep</h2>
          </div>
          <Link href="/marketplace" className="text-xs font-semibold text-amber-800 hover:underline dark:text-amber-400">
            Browse all products →
          </Link>
        </div>
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {steps.map((s) => (
            <article key={s.n} className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
              <div className="relative aspect-[16/9]">
                <Image src={s.image} alt={s.alt} fill className="object-cover" sizes="(max-width: 1024px) 100vw, 33vw" />
              </div>
              <div className="p-5">
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400">{s.n}</span>
                <h3 className="font-serif mt-1 text-lg font-semibold text-zinc-900 dark:text-white">{s.title}</h3>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{s.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeEditorial() {
  const tiles = [
    {
      title: "Fashion & lifestyle",
      sub: "Seasonal edits from independent boutiques",
      href: "/marketplace",
      image: img.lifestyle,
      alt: "Folded sweaters in warm neutral tones",
    },
    {
      title: "Home & craft",
      sub: "Decor and handmade finds",
      href: "/marketplace",
      image: img.craft,
      alt: "Living room interior with sofa and plants",
    },
    {
      title: "Everyday carry",
      sub: "Quality accessories",
      href: "/marketplace",
      image: img.tech,
      alt: "Minimal watch on marble surface",
    },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">Collections</p>
          <h2 className="font-serif mt-1 text-2xl font-semibold text-zinc-900 sm:text-3xl dark:text-white">Shop the look</h2>
          <p className="mt-1 max-w-xl text-xs text-zinc-600 dark:text-zinc-400">
            Editorial-style highlights—tap through to the marketplace to see live inventory from our vendors.
          </p>
        </div>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Link
          href={tiles[0].href}
          className="group relative min-h-[220px] overflow-hidden rounded-2xl border border-zinc-200 lg:col-span-2 lg:min-h-[260px] dark:border-zinc-800"
        >
          <Image src={tiles[0].image} alt={tiles[0].alt} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(max-width: 1024px) 100vw, 66vw" />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-zinc-950/20 to-transparent" />
          <div className="absolute bottom-0 p-5 sm:p-6">
            <h3 className="font-serif text-xl font-semibold text-white">{tiles[0].title}</h3>
            <p className="mt-0.5 text-xs text-zinc-200">{tiles[0].sub}</p>
            <span className="mt-2 inline-block text-xs font-semibold text-amber-300 group-hover:underline">Shop category</span>
          </div>
        </Link>
        <div className="grid gap-3">
          {tiles.slice(1).map((t) => (
            <Link
              key={t.title}
              href={t.href}
              className="group relative min-h-[160px] overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800"
            >
              <Image src={t.image} alt={t.alt} fill className="object-cover transition duration-500 group-hover:scale-105" sizes="(max-width: 1024px) 100vw, 33vw" />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 to-transparent" />
              <div className="absolute bottom-0 p-4">
                <h3 className="font-serif text-base font-semibold text-white">{t.title}</h3>
                <p className="text-[11px] text-zinc-200">{t.sub}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeTestimonials() {
  const quotes = [
    {
      quote: "This marketplace has been a game changer for my boutique in Accra. I get to keep my unique brand identity, and the vendor dashboard makes inventory management a breeze. Absolutely top-tier.",
      name: "Ama Mensah",
      role: "Boutique owner",
      avatar: img.avatar1,
    },
    {
      quote: "The unified checkout is incredibly smooth, and being able to track sub-orders from different vendors directly is so convenient. I used the messaging feature to ask about sneaker sizes and got an instant reply!",
      name: "Kwame Osei",
      role: "Regular shopper",
      avatar: img.avatar2,
    },
    {
      quote: "As an operator, the analytics and approval tools are robust and intuitive. We've successfully onboarded dozens of local artisans and vendors seamlessly. The platform practically runs itself.",
      name: "Abena Appiah",
      role: "Marketplace operator",
      avatar: img.avatar3,
    },
  ];
  return (
    <section id="testimonials" className="scroll-mt-28 border-t border-zinc-200 bg-gradient-to-b from-zinc-50 to-white py-8 dark:border-zinc-800 dark:from-zinc-900/30 dark:to-zinc-950 sm:py-10">
      <div className="mx-auto max-w-7xl px-4">
        <p className="text-center text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">Voices</p>
        <h2 className="font-serif mt-1 text-center text-2xl font-semibold text-zinc-900 sm:text-3xl dark:text-white">Loved by shoppers & sellers</h2>
        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          {quotes.map((q) => (
            <blockquote
              key={q.name}
              className="flex flex-col rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <div className="mb-3 flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <svg key={star} className="h-3.5 w-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
              </div>
              <p className="flex-1 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">&ldquo;{q.quote}&rdquo;</p>
              <footer className="mt-4 flex items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <div className="relative h-10 w-10 overflow-hidden rounded-full ring-2 ring-amber-500/30">
                  <Image src={q.avatar} alt={q.name} fill className="object-cover" sizes="40px" />
                </div>
                <div>
                  <cite className="not-italic text-xs font-semibold text-zinc-900 dark:text-white">{q.name}</cite>
                  <p className="text-[11px] text-zinc-500">{q.role}</p>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeVendorCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:py-10">
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-zinc-900 dark:border-zinc-800">
        <div className="grid lg:grid-cols-2">
          <div className="relative min-h-[220px] lg:min-h-[280px]">
            <Image src={img.vendor} alt="Merchant reviewing sales on a tablet" fill className="object-cover opacity-90 lg:rounded-l-3xl" sizes="(max-width: 1024px) 100vw, 50vw" />
            <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/80 to-zinc-950/20 lg:bg-gradient-to-t lg:from-zinc-950/90 lg:to-transparent" />
          </div>
          <div className="flex flex-col justify-center px-6 py-8 lg:px-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">For vendors</p>
            <h2 className="font-serif mt-2 text-2xl font-semibold text-white sm:text-3xl">Grow your audience on {SITE_NAME_SHORT}</h2>
            <p className="mt-2 text-xs leading-relaxed text-zinc-300">
              List products with rich images, manage inventory, fulfill sub-orders, and chat with customers from one vendor
              dashboard—plus analytics when you are ready to scale.
            </p>
            <ul className="mt-4 space-y-1.5 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <span className="text-amber-400">✓</span> Multi-image product pages
              </li>
              <li className="flex items-center gap-2">
                <span className="text-amber-400">✓</span> Coupons & Stripe checkout
              </li>
              <li className="flex items-center gap-2">
                <span className="text-amber-400">✓</span> Admin approval workflow
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/?auth=register"
                className="rounded-lg bg-amber-500 px-5 py-2.5 text-xs font-semibold text-zinc-900 transition hover:bg-amber-400"
              >
                Create vendor account
              </Link>
              <Link href="/contact" className="rounded-lg border border-zinc-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800">
                Partner with us
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeNewsletter() {
  return null;
}

const EXPLORE_FALLBACK = [
  { title: "Fashion & apparel", sub: "Layers, footwear, accessories", href: "/marketplace", key: "fashion" },
  { title: "Home & living", sub: "Furniture, décor, gifts", href: "/marketplace", key: "home" },
  { title: "Active & outdoors", sub: "Training, travel, essentials", href: "/marketplace", key: "sports" },
  { title: "Beauty & care", sub: "Skincare, fragrance, tools", href: "/marketplace", key: "beauty" },
] as const;

/** Shown when the API returns no categories so the home page still has visual entry points. */
export function HomeExploreFallback() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:py-16">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">Explore</p>
        <h2 className="font-serif mt-2 text-3xl font-semibold text-zinc-900 dark:text-white">Popular departments</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Connect the API to show your real categories. Until then, here are quick ways to dive into the marketplace.
        </p>
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {EXPLORE_FALLBACK.map((t) => (
          <Link
            key={t.title}
            href={t.href}
            className="group relative min-h-[200px] overflow-hidden rounded-2xl border border-zinc-200 shadow-sm transition hover:border-amber-500/50 hover:shadow-md dark:border-zinc-800"
          >
            <Image
              src={HOME_CATEGORY_IMAGES[t.key] || HOME_CATEGORY_IMAGES.default}
              alt={t.title}
              fill
              className="object-cover transition duration-500 group-hover:scale-105"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/35 to-transparent" />
            <div className="relative flex h-full min-h-[200px] flex-col justify-end p-5">
              <p className="font-serif text-lg font-semibold text-white">{t.title}</p>
              <p className="mt-1 text-sm text-zinc-200/90">{t.sub}</p>
              <span className="mt-2 text-xs font-semibold uppercase tracking-wide text-amber-300">Shop →</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
