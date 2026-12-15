"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function HomeHero() {
  const [currentSlide, setCurrentSlide] = useState(0);

  const slides = [
    {
      image: "/images/hero/tech.png",
      title: "Discover Next-Gen Tech",
      desc: "Upgrade your lifestyle with the latest consumer electronics, smart gadgets, and premium audio.",
      ctaText: "Shop Tech",
      href: "/marketplace?category=consumer-electronics",
      pill: "New Arrivals",
    },
    {
      image: "/images/hero/fashion.png",
      title: "Elegant Women's Clothing",
      desc: "Explore curated collections of luxury apparel, timeless basics, and high-fashion pieces.",
      ctaText: "Shop Women's",
      href: "/marketplace?category=womens-clothing",
      pill: "Trending Collection",
    },
    {
      image: "/images/hero/beauty.png",
      title: "Radiant Beauty & Care",
      desc: "Indulge in premium skincare, luxury fragrances, and holistic wellness products.",
      ctaText: "Shop Beauty",
      href: "/marketplace?category=beauty-health-hair",
      pill: "Best Sellers",
    },
    {
      image: "/images/hero/market.png",
      title: "The Artisan Supermarket",
      desc: "Gourmet groceries, organic essentials, and premium pantry staples delivered to your door.",
      ctaText: "Shop Supermarket",
      href: "/marketplace?category=supermarket",
      pill: "Fresh & Organic",
    },
    {
      image: "/images/hero/accessories.png",
      title: "Designer Fashion",
      desc: "Complete your look with premium leather bags, luxury watches, and stunning jewelry.",
      ctaText: "Shop Fashion",
      href: "/marketplace?category=bags-shoes",
      pill: "Luxury Edit",
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000); // Responsive 5-second pacing
    return () => clearInterval(timer);
  }, [slides.length]);

  const activeSlide = slides[currentSlide];

  return (
    <section className="relative flex min-h-[420px] sm:min-h-[480px] lg:min-h-[520px] py-10 sm:py-14 items-center overflow-hidden bg-zinc-950">
      {/* Preloaded High-Speed Background Slider */}
      {slides.map((slide, index) => (
        <Image 
          key={slide.image}
          src={slide.image}
          alt={`Hero Background ${index + 1}`}
          fill
          priority
          className={`object-cover object-center transition-all duration-700 ease-out ${
            index === currentSlide ? "opacity-100 scale-100 z-0" : "opacity-0 scale-105 -z-10"
          }`}
        />
      ))}
      
      {/* Sleek Dark Gradient sweeping in from the left to ensure text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-zinc-950 via-zinc-950/80 to-transparent z-0 w-full md:w-[70%]" />
      
      {/* Optional subtle bottom gradient for mobile */}
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 to-transparent z-0 opacity-70 md:hidden" />

      {/* Content - Left Aligned */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-12 flex flex-col items-start justify-center">
        
        <div className="max-w-2xl transition-all duration-500 ease-out fill-mode-both" key={currentSlide}>
          {/* Pill */}
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/90">
              {SITE_NAME} • {activeSlide.pill}
            </p>
          </div>
          
          {/* Main Heading */}
          <h1 className="font-serif text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl leading-[1.1] drop-shadow-xl">
            {activeSlide.title}
          </h1>
          
          {/* Subheading */}
          <p className="mt-3 max-w-lg text-sm text-zinc-300 sm:text-base leading-snug font-normal drop-shadow">
            {activeSlide.desc}
          </p>
          
          {/* Buttons */}
          <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
            <Link
              href={activeSlide.href}
              className="group flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-amber-500 px-6 py-2.5 sm:px-7 sm:py-3 text-sm font-semibold text-zinc-900 shadow-[0_0_20px_rgba(245,158,11,0.25)] transition hover:bg-amber-400 hover:scale-[1.02]"
            >
              {activeSlide.ctaText}
              <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </Link>
            <Link
              href="/?auth=register"
              className="w-full sm:w-auto text-center rounded-full border border-white/20 bg-transparent px-6 py-2.5 sm:px-7 sm:py-3 text-sm font-medium text-white transition hover:bg-white/10 hover:border-white/50"
            >
              Start selling
            </Link>
          </div>
        </div>
        
        {/* Slider dots with progress indicator (Bottom Left) */}
        <div className="absolute bottom-4 sm:bottom-6 left-6 md:left-12 flex gap-2 z-20">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className="relative h-1.5 w-12 overflow-hidden rounded-full bg-white/20 transition-all hover:bg-white/40"
              aria-label={`Go to slide ${index + 1}`}
            >
              {index === currentSlide && (
                <div className="absolute inset-0 bg-amber-400 animate-in fade-in duration-300" />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
