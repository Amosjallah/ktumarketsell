"use client";

import { useEffect, useState } from "react";

export function FomoTimer({ compact = false }: { compact?: boolean }) {
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number } | null>(null);

  useEffect(() => {
    // Calculate time until next midnight local time
    const calculateTimeLeft = () => {
      const now = new Date();
      const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const diff = tomorrow.getTime() - now.getTime();
      
      return {
        hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((diff / 1000 / 60) % 60),
        seconds: Math.floor((diff / 1000) % 60)
      };
    };

    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  if (!timeLeft) return null; // Hydration safe

  if (compact) {
    return (
      <span className="inline-flex items-center gap-1 rounded-sm bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm animate-pulse">
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {String(timeLeft.hours).padStart(2, '0')}h {String(timeLeft.minutes).padStart(2, '0')}m left
      </span>
    );
  }

  return (
    <div className="flex items-center gap-3 rounded-lg bg-red-50 border border-red-200 px-4 py-3 dark:bg-red-950/20 dark:border-red-900/30">
      <div className="flex items-center gap-2">
        <svg className="w-6 h-6 text-red-500 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <span className="font-black text-red-700 dark:text-red-500 tracking-tight uppercase text-sm">Flash Sale Ends In:</span>
      </div>
      <div className="flex items-center gap-1.5">
        <div className="flex flex-col items-center bg-white dark:bg-[#0a0a0a] border border-red-100 dark:border-red-900/20 rounded shadow-sm px-2 py-1 min-w-[40px]">
          <span className="text-lg font-black text-red-600 dark:text-red-500 leading-none">{String(timeLeft.hours).padStart(2, '0')}</span>
          <span className="text-[9px] uppercase font-bold text-zinc-400">Hrs</span>
        </div>
        <span className="text-red-500 font-bold">:</span>
        <div className="flex flex-col items-center bg-white dark:bg-[#0a0a0a] border border-red-100 dark:border-red-900/20 rounded shadow-sm px-2 py-1 min-w-[40px]">
          <span className="text-lg font-black text-red-600 dark:text-red-500 leading-none">{String(timeLeft.minutes).padStart(2, '0')}</span>
          <span className="text-[9px] uppercase font-bold text-zinc-400">Min</span>
        </div>
        <span className="text-red-500 font-bold">:</span>
        <div className="flex flex-col items-center bg-white dark:bg-[#0a0a0a] border border-red-100 dark:border-red-900/20 rounded shadow-sm px-2 py-1 min-w-[40px]">
          <span className="text-lg font-black text-red-600 dark:text-red-500 leading-none">{String(timeLeft.seconds).padStart(2, '0')}</span>
          <span className="text-[9px] uppercase font-bold text-zinc-400">Sec</span>
        </div>
      </div>
    </div>
  );
}
