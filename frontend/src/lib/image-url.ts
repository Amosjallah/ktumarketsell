import { getPublicOrigin } from "./api";

/** Use with next/image `unoptimized` for API uploads on loopback (any port) so images always load in dev. */
export function isLoopbackImageUrl(src: string): boolean {
  if (!src.startsWith("http://") && !src.startsWith("https://")) return false;
  try {
    const { hostname } = new URL(src);
    return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]";
  } catch {
    return false;
  }
}

export function productImageUnoptimized(src: string): boolean {
  return src.endsWith(".svg") || isLoopbackImageUrl(src) || src.includes("unsplash.com");
}

export function formatImageUrl(src?: string): string {
  if (!src || !src.trim()) return "/placeholder-product.svg";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) return src;
  if (src.startsWith("/uploads/")) {
    const origin = getPublicOrigin();
    return `${origin}${src}`;
  }
  if (src.startsWith("/")) return src;
  const origin = getPublicOrigin();
  return `${origin}/${src}`;
}
