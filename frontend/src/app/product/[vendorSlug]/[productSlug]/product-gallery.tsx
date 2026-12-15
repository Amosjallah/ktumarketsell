"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { productImageUnoptimized, formatImageUrl } from "@/lib/image-url";

export function ProductGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const initialImage = images && images.length > 0 ? images[0] : "/placeholder-product.svg";
  
  const [currentImage, setCurrentImage] = useState(formatImageUrl(initialImage));
  const fullImages = images && images.length > 0 ? images.map(formatImageUrl) : [currentImage];

  useEffect(() => {
    const handleVariantImage = (e: Event) => {
      const customEvent = e as CustomEvent<string>;
      if (customEvent.detail) {
        setCurrentImage(formatImageUrl(customEvent.detail));
      }
    };

    window.addEventListener("variant-image", handleVariantImage);
    return () => window.removeEventListener("variant-image", handleVariantImage);
  }, []);

  return (
    <div className="flex flex-col-reverse md:flex-row gap-4">
      {/* Thumbnails */}
      {fullImages.length > 1 && (
        <div className="flex md:flex-col gap-3 overflow-x-auto md:overflow-y-auto md:w-20 shrink-0 scrollbar-none pb-2 md:pb-0">
          {fullImages.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentImage(img)}
              className={`relative aspect-square w-16 md:w-full overflow-hidden rounded-lg border-2 transition-all shrink-0 ${
                currentImage === img ? "border-amber-500 ring-2 ring-amber-500/20" : "border-transparent bg-zinc-50 dark:bg-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-600"
              }`}
            >
              <Image
                src={img}
                alt={`${title} view ${idx + 1}`}
                fill
                className="object-contain p-1"
                unoptimized={productImageUnoptimized(img)}
              />
            </button>
          ))}
        </div>
      )}
      
      {/* Main Image */}
      <div className="relative flex-1 aspect-square overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50">
        <Image
          src={currentImage}
          alt={title}
          fill
          className="object-contain p-2 sm:p-4 transition-opacity duration-300"
          unoptimized={productImageUnoptimized(currentImage)}
          priority
        />
      </div>
    </div>
  );
}
