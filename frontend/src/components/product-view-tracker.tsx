"use client";

import { useEffect } from "react";
import { recordProductView } from "@/lib/recently-viewed";

type Props = {
  id: string;
  title: string;
  price: number;
  vendorSlug: string;
  productSlug: string;
  image?: string;
};

export function ProductViewTracker({ id, title, price, vendorSlug, productSlug, image }: Props) {
  useEffect(() => {
    recordProductView({ id, title, price, vendorSlug, productSlug, image });
  }, [id, title, price, vendorSlug, productSlug, image]);

  return null;
}
