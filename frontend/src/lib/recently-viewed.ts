const KEY = "ktu_em_recent_products";
const MAX = 8;

export type RecentProduct = {
  id: string;
  title: string;
  price: number;
  vendorSlug: string;
  productSlug: string;
  image?: string;
  viewedAt: number;
};

function safeParse(raw: string | null): RecentProduct[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v
      .filter(
        (x): x is RecentProduct =>
          x &&
          typeof x === "object" &&
          typeof (x as RecentProduct).id === "string" &&
          typeof (x as RecentProduct).vendorSlug === "string" &&
          typeof (x as RecentProduct).productSlug === "string"
      )
      .slice(0, MAX);
  } catch {
    return [];
  }
}

export function getRecentProducts(): RecentProduct[] {
  if (typeof window === "undefined") return [];
  return safeParse(localStorage.getItem(KEY));
}

export function recordProductView(entry: Omit<RecentProduct, "viewedAt">): void {
  if (typeof window === "undefined") return;
  const prev = safeParse(localStorage.getItem(KEY)).filter((p) => p.id !== entry.id);
  const next: RecentProduct[] = [{ ...entry, viewedAt: Date.now() }, ...prev].slice(0, MAX);
  localStorage.setItem(KEY, JSON.stringify(next));
}
