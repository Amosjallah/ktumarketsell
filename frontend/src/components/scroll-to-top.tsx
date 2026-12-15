"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";

export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollUp = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <button
      type="button"
      onClick={scrollUp}
      aria-label="Scroll back to top"
      className={clsx(
        // Position — fixed to bottom-right, above any chat widgets
        "fixed bottom-24 right-5 z-50",
        // Shape & size
        "flex h-11 w-11 items-center justify-center rounded-full",
        // Colors
        "bg-amber-600 text-white shadow-lg ring-2 ring-white dark:ring-zinc-900",
        // Hover / active micro-interactions
        "hover:bg-amber-500 active:scale-90 hover:scale-110",
        // Smooth show/hide transition
        "transition-all duration-300 ease-out",
        visible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-4 pointer-events-none"
      )}
    >
      {/* Up arrow icon */}
      <svg
        className="h-5 w-5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M18 15l-6-6-6 6" />
      </svg>
    </button>
  );
}
