"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { getApiBase, getPublicOrigin } from "@/lib/api";
import { formatPrice } from "@/lib/currency";
import { useAuth } from "@/context/auth-context";
import { toast } from "sonner";

/* ---------- types ---------- */

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  products?: AiProduct[];
};

type AiProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  description: string;
  image: string | null;
  category: string | null;
  vendor: string | null;
  vendorSlug: string | null;
};

/* ---------- component ---------- */

export function AIChatWidget() {
  const { token } = useAuth();
  const [windowState, setWindowState] = useState<"closed" | "normal" | "maximized">("closed");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! 👋 I'm the KTU E-Market AI assistant. Ask me about any products, vendors, or how the marketplace works!",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    }, 60);
  }, []);

  const isOpen = windowState !== "closed";
  const isMaximized = windowState === "maximized";

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, scrollToBottom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendMessage = async (overrideText?: string) => {
    const text = overrideText || input.trim();
    if (!text || loading) return;
    setInput("");

    const userMsg: ChatMessage = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const api = getApiBase();
      const historyForApi = [...messages.slice(-6), userMsg].map((m) => ({
        role: m.role,
        content: m.content,
        products: m.products,
      }));

      const res = await fetch(`${api}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historyForApi }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { message?: string }).message || "AI unavailable");
      }

      const data = (await res.json()) as { reply: string; products: AiProduct[]; action?: any };
      
      if (data.action && data.action.type === "ADD_TO_CART") {
        try {
          // Dynamic import of apiFetch to avoid circular deps if any, though it's already imported at top
          const { apiFetch } = await import("@/lib/api");
          await apiFetch("/cart/items", {
            method: "POST",
            body: JSON.stringify({ productId: data.action.productId, quantity: 1 }),
            token,
          });
          window.dispatchEvent(new Event("cart-updated"));
          toast.success("Item added to cart by AI");
        } catch (err) {
          console.error("AI Cart action failed", err);
          toast.error("AI tried to add to cart but it failed.");
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          products: data.products?.length ? data.products : undefined,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Sorry, I couldn't process that right now. ${err instanceof Error ? err.message : "Please try again."}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const origin = getPublicOrigin();

  return (
    <div className="print:hidden">
      {/* ── Floating trigger button ── */}
      <button
        onClick={() => setWindowState(isOpen ? "closed" : "normal")}
        aria-label={isOpen ? "Close AI Assistant" : "Open AI Assistant"}
        className="fixed bottom-5 right-5 z-[9999] flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-300 hover:scale-110 active:scale-95 print:hidden"
        style={{
          background: "#18181b",
          boxShadow: isOpen
            ? "0 0 0 3px rgba(251,191,36,0.3), 0 4px 24px rgba(0,0,0,0.4)"
            : "0 0 20px rgba(251,191,36,0.25), 0 4px 24px rgba(0,0,0,0.3)",
          border: "1px solid rgba(251,191,36,0.4)"
        }}
      >
        {isOpen ? (
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="#fbbf24" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
            {/* Robot Base/Head */}
            <rect x="4" y="6" width="16" height="12" rx="4" fill="rgba(251,191,36,0.1)" stroke="#fbbf24" strokeWidth="1.5" />
            {/* Antenna */}
            <path d="M12 2v4" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="12" cy="2" r="1.5" fill="#fbbf24" />
            {/* Eyes */}
            <path d="M8.5 11h2" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M13.5 11h2" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
            {/* Smile */}
            <path d="M10 15c.5 1 1.5 1.5 2 1.5s1.5-.5 2-1.5" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
            {/* Ears */}
            <rect x="2" y="10" width="2" height="4" rx="1" fill="#fbbf24" />
            <rect x="20" y="10" width="2" height="4" rx="1" fill="#fbbf24" />
            {/* Sparkles */}
            <path d="M19 4l1 1 1-1-1-1-1 1z" fill="#fbbf24" />
            <path d="M4 19l1 1 1-1-1-1-1 1z" fill="#fbbf24" />
          </svg>
        )}
      </button>

      {/* ── Chat panel ── */}
      <div
        className={`fixed z-[9998] flex flex-col overflow-hidden rounded-2xl border border-zinc-700/60 shadow-2xl transition-all duration-300 ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none translate-y-4 scale-95 opacity-0"
        } ${
          isMaximized
            ? "bottom-4 right-4 left-4 top-4 sm:bottom-10 sm:right-10 sm:left-10 sm:top-10"
            : "bottom-24 right-5 w-[380px] max-w-[calc(100vw-2rem)] h-[min(520px,calc(100vh-160px))]"
        }`}
        style={{
          background: "linear-gradient(180deg, rgba(24,24,27,0.97) 0%, rgba(9,9,11,0.98) 100%)",
          backdropFilter: "blur(20px)",
        }}
      >
        {/* header */}
        <div
          className="flex items-center gap-3 px-5 py-4"
          style={{
            background: "linear-gradient(135deg, rgba(24,24,27,0.9) 0%, rgba(39,39,42,0.6) 100%)",
            borderBottom: "1px solid rgba(251,191,36,0.2)",
          }}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#18181b] border border-amber-400/40 shadow-sm">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <rect x="4" y="6" width="16" height="12" rx="4" fill="rgba(251,191,36,0.1)" stroke="#fbbf24" strokeWidth="1.5" />
              <path d="M12 2v4" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
              <circle cx="12" cy="2" r="1.5" fill="#fbbf24" />
              <path d="M8.5 11h2" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M13.5 11h2" stroke="#fbbf24" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M10 15c.5 1 1.5 1.5 2 1.5s1.5-.5 2-1.5" stroke="#fbbf24" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white">AI Shopping Assistant</p>
            <p className="text-[11px] text-amber-400/70">Powered by your product catalog</p>
          </div>
          <div className="flex items-center gap-1.5 ml-2">
            <button onClick={() => setWindowState("closed")} className="text-zinc-500 hover:text-white transition" aria-label="Minimize">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
              </svg>
            </button>
            <button onClick={() => setWindowState(isMaximized ? "normal" : "maximized")} className="text-zinc-500 hover:text-white transition" aria-label={isMaximized ? "Restore" : "Maximize"}>
              {isMaximized ? (
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="8" width="12" height="12" rx="2" ry="2" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 8V6a2 2 0 012-2h8a2 2 0 012 2v8a2 2 0 01-2 2h-2" />
                </svg>
              ) : (
                <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
                </svg>
              )}
            </button>
            <button onClick={() => setWindowState("closed")} className="text-zinc-500 hover:text-white transition ml-1" aria-label="Close">
              <svg width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scroll-smooth" style={{ scrollbarWidth: "thin" }}>
          {messages.map((msg, i) => (
            <div key={i}>
              <div className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-br-md bg-amber-600 text-white"
                      : "rounded-bl-md bg-zinc-800/80 text-zinc-200 border border-zinc-700/40"
                  }`}
                >
                  <span className="whitespace-pre-wrap">{msg.content}</span>
                </div>
              </div>

              {/* product cards */}
              {msg.products && msg.products.length > 0 && (
                <div className="mt-3 flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: "thin" }}>
                  {msg.products.map((p) => {
                    const imgSrc = p.image ? (p.image.startsWith("http") ? p.image : `${origin}${p.image}`) : null;
                    const productHref = p.vendorSlug
                      ? `/product/${p.vendorSlug}/${p.slug}`
                      : `/marketplace?q=${encodeURIComponent(p.name)}`;
                    return (
                      <Link
                        key={p.id}
                        href={productHref}
                        className="group flex-shrink-0 w-[140px] rounded-xl border border-zinc-700/50 bg-zinc-900/80 overflow-hidden transition hover:border-amber-600/60 hover:shadow-lg"
                      >
                        <div className="relative h-[90px] w-full bg-zinc-800">
                          {imgSrc ? (
                            <Image
                              src={imgSrc}
                              alt={p.name}
                              fill
                              className="object-cover transition-transform group-hover:scale-105"
                              sizes="140px"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-zinc-600">
                              <svg width="28" height="28" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="text-xs font-medium text-zinc-200 line-clamp-2 leading-tight">{p.name}</p>
                          <p className="mt-1 text-xs font-bold text-amber-400">{formatPrice(p.price)}</p>
                          {p.vendor && (
                            <p className="mt-0.5 text-[10px] text-zinc-500 truncate">{p.vendor}</p>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ))}

          {/* typing indicator */}
          {loading && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-zinc-800/80 border border-zinc-700/40 px-4 py-3">
                <span className="inline-block h-2 w-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="inline-block h-2 w-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="inline-block h-2 w-2 rounded-full bg-amber-400 animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          )}
        </div>

        {/* FAQ Quick Select */}
        {messages.length === 1 && !loading && (
          <div className="flex flex-wrap gap-2 px-4 pb-3">
            {[
              "What is the return policy?",
              "How do I become a vendor?",
              "Do you offer free shipping?",
              "How to track my order?"
            ].map((faq) => (
              <button
                key={faq}
                onClick={() => sendMessage(faq)}
                className="text-left text-xs bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 px-3 py-1.5 rounded-full border border-zinc-700/50 transition-colors"
              >
                {faq}
              </button>
            ))}
          </div>
        )}

        {/* input bar */}
        <div className="border-t border-zinc-700/50 px-4 py-3" style={{ background: "rgba(24,24,27,0.9)" }}>
          <div className="flex items-center gap-2 rounded-xl bg-zinc-800/80 border border-zinc-700/50 px-3 py-1.5">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask about products, vendors..."
              className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
              disabled={loading}
            />
            <button
              onClick={() => sendMessage()}
              disabled={loading || !input.trim()}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-600 text-white transition hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
          <p className="mt-1.5 text-center text-[10px] text-zinc-600">
            AI responses are based on current store inventory
          </p>
        </div>
      </div>
    </div>
  );
}
